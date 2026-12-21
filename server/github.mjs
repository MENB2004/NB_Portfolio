const GITHUB_USER = 'MENB2004';
const CACHE_TTL_MS = 20 * 60 * 1000;
const STALE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_HISTORY_YEARS = 6;

const CONTRIBUTION_LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

let cachedBase = null;
let cachedBaseAt = 0;
let baseInflight = null;

const contribCache = new Map();
const contribInflight = new Map();

function reply(response, status, data, extraHeaders = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  response.end(JSON.stringify(data));
}

function buildCacheControl(baseStale, contribAvailable, contribStale) {
  if (!contribAvailable) return 'no-store';
  if (baseStale || contribStale) {
    return 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600';
  }
  return 'public, max-age=300, s-maxage=1200, stale-while-revalidate=86400';
}

function clampInt(raw, min, max, fallback) {
  const num = Number.parseInt(String(raw ?? ''), 10);
  if (Number.isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function hasToken() {
  return Boolean(process.env.GITHUB_TOKEN?.trim());
}

function buildApiHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nived-portfolio-app',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...buildApiHeaders(),
      ...options.headers,
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    const err = new Error(`GitHub API returned ${res.status}`);
    err.status = res.status;
    err.rateLimited = res.status === 403 || res.status === 429;
    throw err;
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'User-Agent': 'nived-portfolio-app',
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    const err = new Error(`GitHub returned ${res.status}`);
    err.status = res.status;
    err.rateLimited = res.status === 403 || res.status === 429;
    throw err;
  }
  return res.text();
}

function buildAvailableYears(createdAt) {
  const currentYear = new Date().getUTCFullYear();
  const parsedCreated = createdAt ? new Date(createdAt).getUTCFullYear() : currentYear;
  const startYear = Number.isFinite(parsedCreated)
    ? Math.max(parsedCreated, currentYear - MAX_HISTORY_YEARS + 1)
    : currentYear;
  const years = ['last'];
  for (let y = currentYear; y >= startYear; y -= 1) {
    years.push(String(y));
  }
  return years;
}

function emptyWeekDays() {
  return Array.from({ length: 7 }, () => null);
}

function buildWeeksFromDays(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  let currentWeek = emptyWeekDays();

  for (const day of sorted) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 && currentWeek.some(Boolean)) {
      weeks.push({ days: currentWeek });
      currentWeek = emptyWeekDays();
    }
    currentWeek[weekday] = {
      date: day.date,
      count: day.count,
      level: day.level,
      weekday,
    };
    if (weekday === 6) {
      weeks.push({ days: currentWeek });
      currentWeek = emptyWeekDays();
    }
  }

  if (currentWeek.some(Boolean)) {
    weeks.push({ days: currentWeek });
  }
  return weeks;
}

function parseTooltipCount(text) {
  const clean = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^no contributions?\b/i.test(clean)) return 0;
  const match = clean.match(/([\d,]+)\s+contribution/i);
  return match ? Number.parseInt(match[1].replace(/,/g, ''), 10) : undefined;
}

function parseGitHubContributionHtml(html, year) {
  const tooltipCounts = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    tooltipCounts.set(m[1], parseTooltipCount(m[2]));
  }

  const days = [];
  for (const m of html.matchAll(/<td\b([^>]+)>/g)) {
    const attrs = m[1];
    const dateMatch = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    if (!dateMatch) continue;
    const idMatch = attrs.match(/\bid="([^"]+)"/);
    const levelMatch = attrs.match(/\bdata-level="([0-4])"/);
    const level = levelMatch ? Number(levelMatch[1]) : 0;
    const id = idMatch ? idMatch[1] : '';
    const count = tooltipCounts.get(id);
    if (count === undefined) throw new Error('Daily contribution counts are unavailable from GitHub.');
    days.push({
      date: dateMatch[1],
      count,
      level: Math.min(4, Math.max(0, level)),
    });
  }

  if (days.length === 0) {
    throw new Error('Contribution calendar markup did not contain day cells');
  }

  const totalFromDays = days.reduce((sum, d) => sum + d.count, 0);
  const headingMatch = html.match(/<h2[^>]*id="js-contribution-activity-description"[^>]*>([\s\S]*?)<\/h2>/);
  const headingText = headingMatch
    ? headingMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    : `${totalFromDays.toLocaleString('en-US')} contribution${totalFromDays === 1 ? '' : 's'} in ${year === 'last' ? 'the last year' : year}`;

  return {
    year,
    label: headingText,
    totalContributions: totalFromDays,
    weeks: buildWeeksFromDays(days),
    source: 'github-calendar',
    available: true,
  };
}

async function fetchContributionsGraphQL(year) {
  const isLastYear = year === 'last';
  const variables = isLastYear
    ? { login: GITHUB_USER }
    : {
        login: GITHUB_USER,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      };

  const query = `
    query($login: String!, $from: DateTime, $to: DateTime) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionYears
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
                weekday
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetchJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  if (Array.isArray(res.errors) && res.errors.length > 0) {
    throw new Error(res.errors[0]?.message || 'GitHub GraphQL error');
  }

  const collection = res?.data?.user?.contributionsCollection;
  const calendar = collection?.contributionCalendar;
  if (!calendar || !Array.isArray(calendar.weeks)) {
    throw new Error('GitHub GraphQL response missing contribution calendar');
  }

  const weeks = calendar.weeks.map(w => {
    const slots = emptyWeekDays();
    for (const day of w.contributionDays || []) {
      const idx = clampInt(day.weekday, 0, 6, 0);
      slots[idx] = {
        date: day.date,
        count: Number(day.contributionCount) || 0,
        level: CONTRIBUTION_LEVEL_MAP[day.contributionLevel] ?? 0,
        weekday: idx,
      };
    }
    return { days: slots };
  });

  const total = Number(calendar.totalContributions) || 0;
  const suffix = isLastYear ? 'the last year' : year;
  const years = Array.isArray(collection.contributionYears)
    ? ['last', ...collection.contributionYears.map(String).slice(0, MAX_HISTORY_YEARS)]
    : undefined;

  return {
    year,
    label: `${total.toLocaleString('en-US')} contribution${total === 1 ? '' : 's'} in ${suffix}`,
    totalContributions: total,
    weeks,
    availableYears: years,
    source: 'graphql',
    available: true,
  };
}

async function getContributions(year, availableYears) {
  const safeYear = availableYears.includes(year) ? year : 'last';
  const now = Date.now();
  const cached = contribCache.get(safeYear);
  if (cached && now - cached.at < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    if (!contribInflight.has(safeYear)) {
      const promise = (async () => {
        if (hasToken()) {
          try {
            return await fetchContributionsGraphQL(safeYear);
          } catch {
            // Fall through to GitHub's public calendar page if GraphQL rejects or limits.
          }
        }
        const url =
          safeYear === 'last'
            ? `https://github.com/users/${GITHUB_USER}/contributions`
            : `https://github.com/users/${GITHUB_USER}/contributions?from=${encodeURIComponent(safeYear)}-01-01&to=${encodeURIComponent(safeYear)}-12-31`;
        const html = await fetchText(url);
        return parseGitHubContributionHtml(html, safeYear);
      })().finally(() => {
        contribInflight.delete(safeYear);
      });
      contribInflight.set(safeYear, promise);
    }

    const fresh = await contribInflight.get(safeYear);
    const enriched = {
      ...fresh,
      availableYears: fresh.availableYears || availableYears,
    };
    contribCache.set(safeYear, { data: enriched, at: Date.now() });
    return enriched;
  } catch (err) {
    if (cached && now - cached.at < STALE_TTL_MS) {
      return { ...cached.data, stale: true };
    }
    return {
      year: safeYear,
      label: '',
      totalContributions: 0,
      weeks: [],
      availableYears,
      source: 'unavailable',
      available: false,
      error: err?.message || 'Unable to load contribution graph right now.',
    };
  }
}

async function getBaseProfile() {
  const now = Date.now();
  if (cachedBase && now - cachedBaseAt < CACHE_TTL_MS) {
    return { ...cachedBase, stale: false };
  }

  try {
    if (!baseInflight) {
      baseInflight = (async () => {
        const user = await fetchJson(`https://api.github.com/users/${GITHUB_USER}`);

        return {
          profile: {
            login: user.login,
            name: user.name || user.login,
            bio: user.bio || '',
            avatarUrl: user.avatar_url,
            htmlUrl: user.html_url,
            publicRepos: Number(user.public_repos) || 0,
            followers: Number(user.followers) || 0,
            following: Number(user.following) || 0,
            createdAt: user.created_at || '',
          },
          availableYears: buildAvailableYears(user.created_at),
          fetchedAt: new Date().toISOString(),
          source: 'github-api',
        };
      })().finally(() => {
        baseInflight = null;
      });
    }

    const fresh = await baseInflight;
    cachedBase = fresh;
    cachedBaseAt = Date.now();
    return { ...fresh, stale: false };
  } catch (err) {
    if (cachedBase && now - cachedBaseAt < STALE_TTL_MS) {
      return { ...cachedBase, stale: true };
    }
    throw err;
  }
}

function buildFallbackYears() {
  const currentYear = new Date().getUTCFullYear();
  return ['last', String(currentYear), String(currentYear - 1), String(currentYear - 2)];
}

export async function githubMiddleware(request, response, next) {
  const parsedUrl = new URL(request.url || '/', 'http://localhost');
  if (parsedUrl.pathname !== '/api/github') return next();
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    return reply(response, 405, { error: 'Use GET.' });
  }

  if (request.method === 'HEAD') {
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1200',
    }).end();
    return;
  }

  const rawYear = (parsedUrl.searchParams.get('year') || 'last').trim();
  const initialYears = cachedBase?.availableYears || buildFallbackYears();

  const [baseResult, earlyContribResult] = await Promise.allSettled([
    getBaseProfile(),
    getContributions(rawYear, initialYears),
  ]);

  if (baseResult.status === 'fulfilled') {
    const base = baseResult.value;
    const expectedYear = base.availableYears.includes(rawYear) ? rawYear : 'last';
    const contributions =
      earlyContribResult.status === 'fulfilled' && earlyContribResult.value.year === expectedYear
        ? { ...earlyContribResult.value, availableYears: base.availableYears }
        : await getContributions(rawYear, base.availableYears);

    return reply(
      response,
      200,
      {
        profile: base.profile,
        contributions,
        fetchedAt: base.fetchedAt,
        source: base.source,
        stale: base.stale,
      },
      {
        'Cache-Control': buildCacheControl(base.stale, contributions.available, contributions.stale),
      },
    );
  }

  const error = baseResult.reason;
  const profileError = error?.rateLimited
    ? 'GitHub API rate limit temporarily reached for profile stats. Please try again shortly.'
    : 'Unable to reach GitHub profile API right now.';

  if (earlyContribResult.status === 'fulfilled' && earlyContribResult.value.available) {
    return reply(
      response,
      200,
      {
        profile: null,
        profileError,
        contributions: earlyContribResult.value,
        fetchedAt: new Date().toISOString(),
        source: earlyContribResult.value.source,
      },
      { 'Cache-Control': 'public, max-age=120, s-maxage=300, stale-while-revalidate=3600' },
    );
  }

  const status = error?.rateLimited ? 429 : 503;
  return reply(
    response,
    status,
    {
      error: profileError,
    },
    { 'Cache-Control': 'no-store' },
  );
}
