import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import {
  Activity,
  ArrowUpRight,
  Github,
  RefreshCw,
} from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { profile } from '../data/portfolio';

interface GitHubProfile {
  login: string;
  name: string;
  bio: string;
  avatarUrl: string;
  htmlUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  createdAt?: string;
}

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  weekday: number;
}

interface ContributionWeek {
  days: Array<ContributionDay | null>;
}

interface ContributionCalendar {
  year: string;
  label: string;
  totalContributions: number;
  availableYears: string[];
  weeks: ContributionWeek[];
  source: string;
  available: boolean;
  stale?: boolean;
  error?: string;
}

interface GitHubData {
  profile: GitHubProfile | null;
  profileError?: string;
  contributions: ContributionCalendar;
  fetchedAt: string;
  stale?: boolean;
}

const CLIENT_CACHE_PREFIX = `gh-cache-${profile.githubUsername}-v7`;
const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000;
const CLIENT_STALE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function getCacheKey(year: string) {
  return `${CLIENT_CACHE_PREFIX}:${year}`;
}

function readClientCache(year: string, allowStale = false): GitHubData | null {
  try {
    const raw = localStorage.getItem(getCacheKey(year));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: GitHubData };
    const age = Date.now() - parsed.savedAt;
    if (age <= CLIENT_CACHE_TTL_MS) return parsed.data;
    if (allowStale && age <= CLIENT_STALE_MAX_AGE_MS) {
      return { ...parsed.data, stale: true };
    }
    return null;
  } catch {
    return null;
  }
}

function writeClientCache(year: string, data: GitHubData) {
  try {
    localStorage.setItem(getCacheKey(year), JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function clearClientCache() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CLIENT_CACHE_PREFIX)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors.
  }
}

async function fetchDirectPublicGitHub(signal: AbortSignal): Promise<GitHubData> {
  const userRes = await fetch(`https://api.github.com/users/${profile.githubUsername}`, {
    signal,
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!userRes.ok) {
    const isRateLimited = userRes.status === 403 || userRes.status === 429;
    throw new Error(
      isRateLimited
        ? 'GitHub API rate limit temporarily reached. Please try again shortly.'
        : 'Unable to load public GitHub profile right now.',
    );
  }
  const user = await userRes.json();

  return {
    profile: {
      login: String(user.login ?? profile.githubUsername),
      name: String(user.name ?? user.login ?? 'NIVED B'),
      bio: String(user.bio ?? ''),
      avatarUrl: String(user.avatar_url ?? ''),
      htmlUrl: String(user.html_url ?? profile.github),
      publicRepos: Number(user.public_repos) || 0,
      followers: Number(user.followers) || 0,
      following: Number(user.following) || 0,
    },
    contributions: {
      year: 'last',
      label: '',
      totalContributions: 0,
      availableYears: ['last'],
      weeks: [],
      source: 'static-fallback',
      available: false,
      error: 'The calendar service is unavailable. You can still view activity on GitHub.',
    },
    fetchedAt: new Date().toISOString(),
  };
}

// Shared store so GitHubProfileSection and ContributionActivitySection never trigger duplicate requests.
interface FeedSnapshot {
  year: string;
  data: GitHubData | null;
  status: 'loading' | 'ready' | 'error';
  updatingCalendar: boolean;
  errorMsg: string;
  calendarError: string;
}

const initialLastCache = typeof localStorage !== 'undefined' ? readClientCache('last') : null;
let feedState: FeedSnapshot = {
  year: 'last',
  data: initialLastCache,
  status: initialLastCache ? 'ready' : 'loading',
  updatingCalendar: false,
  errorMsg: '',
  calendarError: '',
};

const listeners = new Set<() => void>();
let activeRequest: { year: string; controller: AbortController } | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
const getSnapshot = () => feedState;

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

async function fetchFeed(year: string, forceRefresh = false) {
  if (!forceRefresh && activeRequest?.year === year) return;
  activeRequest?.controller.abort();
  activeRequest = null;
  if (!forceRefresh) {
    const cached = readClientCache(year);
    if (cached) {
      feedState = {
        year,
        data: cached,
        status: 'ready',
        updatingCalendar: false,
        errorMsg: '',
        calendarError: '',
      };
      notify();
      return;
    }
  } else {
    clearClientCache();
  }

  const controller = new AbortController();
  activeRequest = { year, controller };

  const hasExistingData = Boolean(feedState.data);
  feedState = {
    ...feedState,
    year,
    status: hasExistingData ? 'ready' : 'loading',
    updatingCalendar: hasExistingData,
    errorMsg: '',
    calendarError: '',
  };
  notify();

  const staleCache = readClientCache(year, true);
  try {
    const params = new URLSearchParams({ year });
    const res = await fetch(`${profile.githubEndpoint}?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') ?? '';
    let resolved: GitHubData;

    if (res.ok && contentType.includes('application/json')) {
      resolved = (await res.json()) as GitHubData;
    } else if (res.status !== 404 && contentType.includes('application/json')) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Unable to load GitHub profile.');
    } else {
      resolved = await fetchDirectPublicGitHub(controller.signal);
    }

    if (controller.signal.aborted) return;
    if (resolved.profile && resolved.contributions.available) {
      writeClientCache(resolved.contributions.year, resolved);
    } else if (!resolved.profile && (feedState.data?.profile || staleCache?.profile)) {
      resolved = { ...resolved, profile: feedState.data?.profile ?? staleCache?.profile ?? null, profileError: undefined };
    }
    feedState = {
      year: resolved.contributions.year,
      data: resolved,
      status: 'ready',
      updatingCalendar: false,
      errorMsg: '',
      calendarError: '',
    };
    notify();
  } catch (err) {
    if (controller.signal.aborted) return;
    const msg = (err as Error).message || 'Unable to load GitHub data right now.';
    if (staleCache && (!feedState.data || forceRefresh === false)) {
      feedState = {
        year: staleCache.contributions.year,
        data: staleCache,
        status: 'ready',
        updatingCalendar: false,
        errorMsg: '',
        calendarError: '',
      };
    } else if (feedState.data) {
      feedState = {
        ...feedState,
        year: feedState.data.contributions.year || 'last',
        updatingCalendar: false,
        calendarError: `Could not load ${year === 'last' ? 'last year' : year}: ${msg}`,
      };
    } else {
      feedState = { ...feedState, status: 'error', updatingCalendar: false, errorMsg: msg, calendarError: '' };
    }
    notify();
  } finally {
    if (activeRequest?.controller === controller) activeRequest = null;
  }
}

function useGitHubFeed() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (feedState.status === 'loading' && !activeRequest) void fetchFeed(feedState.year);
  }, []);

  const selectYear = useCallback((year: string) => {
    if (year === feedState.year && !feedState.errorMsg) return;
    void fetchFeed(year);
  }, []);

  const retry = useCallback(() => {
    void fetchFeed(feedState.year, true);
  }, []);

  return { ...snapshot, selectYear, retry };
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

function formatHeatmapTooltip(day: ContributionDay) {
  const date = new Date(`${day.date}T00:00:00Z`);
  const formatted = Number.isNaN(date.getTime())
    ? day.date
    : dateFormatter.format(date);
  if (day.count === 0) return `No contributions on ${formatted}`;
  return `${day.count} contribution${day.count === 1 ? '' : 's'} on ${formatted}`;
}

function computeMonthLabels(weeks: ContributionWeek[]) {
  const labels: Array<{ weekIndex: number; label: string }> = [];
  let lastMonth = -1;
  let lastPlacedIndex = -4;

  weeks.forEach((week, idx) => {
    const firstValid = week.days.find(Boolean);
    if (!firstValid) return;
    const month = new Date(`${firstValid.date}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth) {
      lastMonth = month;
      if (idx - lastPlacedIndex >= 3) {
        labels.push({ weekIndex: idx, label: MONTH_NAMES[month] });
        lastPlacedIndex = idx;
      }
    }
  });

  return labels;
}

export function GitHubProfileSection() {
  const { data, status, errorMsg, retry } = useGitHubFeed();

  return (
    <section id="github" aria-labelledby="github-title" className="github-section section-space" data-chapter="04">
      <div className="frame github-profile-band">
        <div className="github-profile-intro">
          <FadeIn>
            <p className="chapter-eyebrow github-chapter-eyebrow">Chapter 04 · GitHub</p>
            <h2 id="github-title" className="display-heading hero-heading">Behind the Systems</h2>
          </FadeIn>
          <p className="body-copy">
            A project page shows what I built. My GitHub calendar shows the days I came back to work on it.
          </p>
          <a
            className="primary-action"
            href={`${profile.github}?tab=repositories`}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={17} aria-hidden="true" />
            View all repositories
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>

        <div className="github-profile-slot">
          {status === 'loading' && (
            <div className="github-skeleton-card github-skeleton-compact" role="status" aria-live="polite">
              <span className="sr-only">Loading GitHub profile…</span>
            </div>
          )}

          {(status === 'error' || (status === 'ready' && data && !data.profile)) && (
            <div className="github-state-box" role="alert">
              <Github size={22} aria-hidden="true" />
              <div>
                <h3>GitHub profile unavailable</h3>
                <p>{data?.profileError || errorMsg}</p>
              </div>
              <div className="github-state-actions">
                <button type="button" className="detail-link" onClick={retry}>
                  <RefreshCw size={15} aria-hidden="true" /> Retry
                </button>
                <a className="inline-link" href={profile.github} target="_blank" rel="noreferrer">
                  Open profile <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {status === 'ready' && data?.profile && (
            <aside className="github-profile-card" aria-label="GitHub profile summary">
              <div className="github-profile-top">
                {data.profile.avatarUrl ? (
                  <img
                    src={data.profile.avatarUrl}
                    alt={`${data.profile.name} GitHub avatar`}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="github-avatar"
                  />
                ) : (
                  <span className="github-avatar-fallback" aria-hidden="true">
                    <Github size={26} />
                  </span>
                )}
                <div>
                  <h3>{data.profile.name}</h3>
                  <p className="github-handle">@{data.profile.login}</p>
                </div>
              </div>

              <dl className="github-stats">
                <div>
                  <dt>Public repositories</dt>
                  <dd>{data.profile.publicRepos}</dd>
                </div>
                <div>
                  <dt>Followers</dt>
                  <dd>{data.profile.followers}</dd>
                </div>
                <div>
                  <dt>Following</dt>
                  <dd>{data.profile.following}</dd>
                </div>
              </dl>

              <a className="inline-link" href={data.profile.htmlUrl} target="_blank" rel="noreferrer">
                github.com/{data.profile.login} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}

export function ContributionActivitySection() {
  const { data, year: selectedYear, status, updatingCalendar, errorMsg, calendarError, selectYear, retry } = useGitHubFeed();
  const [activeDay, setActiveDay] = useState<{ day: ContributionDay; weekIndex: number } | null>(null);

  const weeks = useMemo(() => data?.contributions?.weeks ?? [], [data?.contributions?.weeks]);
  const monthLabels = useMemo(() => computeMonthLabels(weeks), [weeks]);
  const days = useMemo(() => weeks.flatMap(week => week.days.filter((day): day is ContributionDay => day !== null)), [weeks]);
  const [focusDate, setFocusDate] = useState('');
  const tabDate = days.some(day => day.date === focusDate) ? focusDate : days[0]?.date;

  function navigateDays(event: KeyboardEvent<HTMLDivElement>) {
    const date = (event.target as HTMLElement).dataset.date;
    if (!date) return;
    const index = days.findIndex(day => day.date === date);
    const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7, Home: -index, End: days.length - 1 - index };
    if (event.key === 'Escape') { setActiveDay(null); return; }
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const next = days[Math.max(0, Math.min(days.length - 1, index + offsets[event.key]))];
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-date="${next.date}"]`)?.focus();
  }

  const handleYearChange = (year: string) => {
    setActiveDay(null);
    setFocusDate('');
    selectYear(year);
  };

  return (
    <section id="contributions" aria-labelledby="contributions-title" className="contrib-band section-space">
      <div className="frame">
        <div className="contrib-band-head">
          <FadeIn>
            <p className="small-label">
              <Activity size={13} aria-hidden="true" /> Contribution activity
            </p>
            <h2 id="contributions-title" className="display-heading contrib-section-title">
              Contribution Activity
            </h2>
          </FadeIn>
          <a className="inline-link" href={profile.github} target="_blank" rel="noreferrer">
            @{profile.githubUsername} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>

        {status === 'loading' && (
          <div className="github-skeleton-item contrib-skeleton" role="status" aria-live="polite">
            <span className="sr-only">Loading GitHub contribution heatmap…</span>
          </div>
        )}

        {status === 'error' && (
          <div className="github-state-box" role="alert">
            <div>
              <h3>Contribution activity unavailable</h3>
              <p>{errorMsg}</p>
            </div>
            <div className="github-state-actions">
              <button type="button" className="detail-link" onClick={retry}>
                <RefreshCw size={15} aria-hidden="true" /> Retry
              </button>
            </div>
          </div>
        )}

        {status === 'ready' && data && (
          <div className="github-activity-panel" aria-busy={updatingCalendar}>
            <div className="contrib-section">
              <div className="contrib-head">
                <h3 className="contrib-title">
                  {data.contributions.available
                    ? data.contributions.label
                    : 'Contribution calendar unavailable'}
                </h3>

                {data.contributions.availableYears.length > 1 && (
                  <div className="contrib-year-tabs" role="group" aria-label="Select contribution year">
                    {data.contributions.availableYears.map(yr => (
                      <button
                        key={yr}
                        type="button"
                        className="contrib-year-btn"
                        aria-pressed={selectedYear === yr}
                        onClick={() => handleYearChange(yr)}
                      >
                        {yr === 'last' ? 'Last year' : yr}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {updatingCalendar && <p className="contrib-error-note" role="status">Loading activity for {selectedYear === 'last' ? 'the last year' : selectedYear}…</p>}
              {calendarError && (
                <p className="contrib-error-note" role="status">{calendarError}</p>
              )}
              {!calendarError && !updatingCalendar && (data.stale || data.contributions.stale) && data.contributions.available && (
                <p className="contrib-stale-note" role="status">
                  Showing cached GitHub snapshot
                  {data.fetchedAt && !Number.isNaN(new Date(data.fetchedAt).getTime())
                    ? ` from ${dateFormatter.format(new Date(data.fetchedAt))}`
                    : ''}
                  .{' '}
                  <button type="button" className="contrib-refresh-link" onClick={retry}>Refresh</button>
                </p>
              )}

              {!data.contributions.available ? (
                <div className="github-empty-state">
                  <p>{data.contributions.error || 'Contribution history is currently unavailable.'}</p>
                  <button className="detail-link" type="button" onClick={retry}><RefreshCw size={15} aria-hidden="true" /> Retry</button>
                  <a className="inline-link" href={data.profile?.htmlUrl || profile.github} target="_blank" rel="noreferrer">
                    View contributions on GitHub <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div className="contrib-board">
                  <div className="contrib-scroll">
                    <div
                      className="contrib-calendar"
                      style={{ '--weeks-count': weeks.length } as React.CSSProperties}
                    >
                      <div className="contrib-months" aria-hidden="true">
                        <span />
                        <div className="contrib-month-track">
                          {monthLabels.map(m => (
                            <span
                              key={`${m.label}-${m.weekIndex}`}
                              style={{ gridColumnStart: m.weekIndex + 1 }}
                            >
                              {m.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="contrib-body">
                        <div className="contrib-weekdays" aria-hidden="true">
                          {WEEKDAY_LABELS.map((day, idx) => (
                            <span key={idx}>{day}</span>
                          ))}
                        </div>

                        <div
                          className="contrib-weeks"
                          role="group"
                          onKeyDown={navigateDays}
                          aria-label={data.contributions.label}
                          onMouseLeave={() => setActiveDay(null)}
                        >
                          {weeks.map((week, weekIdx) => (
                            <div key={weekIdx} className="contrib-week-col">
                              {week.days.map((day, dayIdx) =>
                                day ? (
                                  <div key={day.date} className="contrib-cell-wrap">
                                    <button
                                      type="button"
                                      className={`contrib-cell contrib-level-${day.level}`}
                                      aria-label={formatHeatmapTooltip(day)}
                                      data-date={day.date}
                                      tabIndex={day.date === tabDate ? 0 : -1}
                                      data-active={activeDay?.day.date === day.date || undefined}
                                      onMouseEnter={() => setActiveDay({ day, weekIndex: weekIdx })}
                                      onFocus={() => { setFocusDate(day.date); setActiveDay({ day, weekIndex: weekIdx }); }}
                                      onBlur={() => setActiveDay(prev => (prev?.day.date === day.date ? null : prev))}
                                      onClick={() => setActiveDay({ day, weekIndex: weekIdx })}
                                    />
                                    {activeDay?.day.date === day.date && (
                                      <span
                                        className="contrib-popover"
                                        role="tooltip"
                                        data-edge={
                                          weekIdx < 7 ? 'start' : weekIdx > weeks.length - 8 ? 'end' : 'mid'
                                        }
                                      >
                                        {formatHeatmapTooltip(day)}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span key={`pad-${weekIdx}-${dayIdx}`} className="contrib-cell-empty" aria-hidden="true" />
                                ),
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="contrib-footer">
                    <p className="contrib-tooltip-readout" aria-live="polite">
                      {activeDay
                        ? formatHeatmapTooltip(activeDay.day)
                        : 'Select a day to see its contributions. Use arrow keys to explore the calendar.'}
                    </p>

                    <div className="contrib-legend" aria-hidden="true">
                      <span>Less</span>
                      <span className="contrib-cell contrib-level-0" />
                      <span className="contrib-cell contrib-level-1" />
                      <span className="contrib-cell contrib-level-2" />
                      <span className="contrib-cell contrib-level-3" />
                      <span className="contrib-cell contrib-level-4" />
                      <span>More</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
