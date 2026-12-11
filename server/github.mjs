const GITHUB_USER = 'MENB2004';
const CACHE_TTL_MS = 20 * 60 * 1000;
const STALE_TTL_MS = 24 * 60 * 60 * 1000;

let cachedPayload = null;
let cachedAt = 0;
let inflight = null;

function reply(response, status, data, extraHeaders = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  response.end(JSON.stringify(data));
}

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nived-portfolio-app',
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: buildHeaders(),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const err = new Error(`GitHub API returned ${res.status}`);
    err.status = res.status;
    err.rateLimited = res.status === 403 || res.status === 429;
    throw err;
  }
  return res.json();
}

function sanitizeEvent(ev) {
  const repoName = ev?.repo?.name ?? '';
  const shortName = repoName.includes('/') ? repoName.split('/')[1] : repoName;
  let action = 'Public activity';
  if (ev.type === 'PushEvent') {
    const commits = ev.payload?.size;
    action = typeof commits === 'number' && commits > 0 ? `Pushed ${commits} commit${commits === 1 ? '' : 's'}` : 'Pushed updates';
  } else if (ev.type === 'CreateEvent') {
    action = `Created ${ev.payload?.ref_type || 'repository'}`;
  } else if (ev.type === 'PullRequestEvent') {
    action = `Pull request ${ev.payload?.action || 'updated'}`;
  } else if (ev.type === 'ReleaseEvent') {
    action = `Published release`;
  }
  return {
    id: String(ev.id),
    type: ev.type,
    repoName: shortName || repoName,
    repoUrl: repoName ? `https://github.com/${repoName}` : `https://github.com/${GITHUB_USER}`,
    createdAt: ev.created_at,
    summary: action,
  };
}

async function loadFromGitHub() {
  const base = `https://api.github.com/users/${GITHUB_USER}`;
  const [user, rawRepos, rawEvents] = await Promise.all([
    fetchJson(base),
    fetchJson(`${base}/repos?per_page=100&sort=updated`),
    fetchJson(`${base}/events/public?per_page=12`).catch(() => []),
  ]);

  const repos = Array.isArray(rawRepos)
    ? rawRepos
        .filter(r => r && !r.private)
        .map(r => ({
          id: r.id,
          name: r.name,
          fullName: r.full_name,
          description: r.description || '',
          htmlUrl: r.html_url,
          homepage: r.homepage || '',
          language: r.language || null,
          stargazersCount: Number(r.stargazers_count) || 0,
          forksCount: Number(r.forks_count) || 0,
          fork: Boolean(r.fork),
          updatedAt: r.pushed_at || r.updated_at,
        }))
    : [];

  const activity = Array.isArray(rawEvents)
    ? rawEvents
        .filter(ev => ev && ['PushEvent', 'CreateEvent', 'PullRequestEvent', 'ReleaseEvent'].includes(ev.type))
        .slice(0, 5)
        .map(sanitizeEvent)
    : [];

  return {
    profile: {
      login: user.login,
      name: user.name || user.login,
      bio: user.bio || '',
      avatarUrl: user.avatar_url,
      htmlUrl: user.html_url,
      publicRepos: Number(user.public_repos) || repos.length,
      followers: Number(user.followers) || 0,
      following: Number(user.following) || 0,
    },
    repos,
    activity,
    fetchedAt: new Date().toISOString(),
    source: 'github-api',
  };
}

export async function githubMiddleware(request, response, next) {
  const path = request.url?.split('?')[0];
  if (path !== '/api/github') return next();
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    return reply(response, 405, { error: 'Use GET.' });
  }

  const now = Date.now();
  if (cachedPayload && now - cachedAt < CACHE_TTL_MS) {
    if (request.method === 'HEAD') {
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' }).end();
      return;
    }
    return reply(response, 200, cachedPayload, { 'Cache-Control': 'public, max-age=300' });
  }

  try {
    if (!inflight) {
      inflight = loadFromGitHub().finally(() => {
        inflight = null;
      });
    }
    const fresh = await inflight;
    cachedPayload = fresh;
    cachedAt = Date.now();
    if (request.method === 'HEAD') {
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' }).end();
      return;
    }
    return reply(response, 200, fresh, { 'Cache-Control': 'public, max-age=300' });
  } catch (error) {
    if (cachedPayload && now - cachedAt < STALE_TTL_MS) {
      return reply(response, 200, { ...cachedPayload, stale: true }, { 'Cache-Control': 'public, max-age=60' });
    }
    const status = error?.rateLimited ? 429 : 503;
    return reply(
      response,
      status,
      {
        error: error?.rateLimited
          ? 'GitHub API rate limit temporarily reached. Please try again shortly.'
          : 'Unable to reach GitHub right now.',
      },
      { 'Cache-Control': 'no-store' },
    );
  }
}
