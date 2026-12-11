import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Code2, FolderGit2, GitFork, Github, RefreshCw, Star } from 'lucide-react';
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
}

interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  fork: boolean;
  updatedAt: string;
}

interface GitHubEventItem {
  id: string;
  type: string;
  repoName: string;
  repoUrl: string;
  createdAt: string;
  summary: string;
}

interface GitHubData {
  profile: GitHubProfile;
  repos: GitHubRepo[];
  activity: GitHubEventItem[];
  fetchedAt: string;
  stale?: boolean;
}

const CLIENT_CACHE_KEY = `gh-cache-${profile.githubUsername}-v1`;
const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000;

function readClientCache(): GitHubData | null {
  try {
    const raw = sessionStorage.getItem(CLIENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: GitHubData };
    if (Date.now() - parsed.savedAt > CLIENT_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeClientCache(data: GitHubData) {
  try {
    sessionStorage.setItem(CLIENT_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

async function fetchDirectPublicGitHub(signal: AbortSignal): Promise<GitHubData> {
  const base = `https://api.github.com/users/${profile.githubUsername}`;
  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetch(base, { signal, headers: { Accept: 'application/vnd.github+json' } }),
    fetch(`${base}/repos?per_page=100&sort=updated`, { signal, headers: { Accept: 'application/vnd.github+json' } }),
    fetch(`${base}/events/public?per_page=12`, { signal, headers: { Accept: 'application/vnd.github+json' } }).catch(() => null),
  ]);
  if (!userRes.ok || !reposRes.ok) {
    const status = userRes.status === 403 || userRes.status === 429 || reposRes.status === 403 || reposRes.status === 429 ? 429 : 503;
    throw new Error(
      status === 429
        ? 'GitHub API rate limit temporarily reached. Please try again shortly.'
        : 'Unable to load public GitHub repositories right now.',
    );
  }
  const user = await userRes.json();
  const rawRepos = await reposRes.json();
  const rawEvents = eventsRes && eventsRes.ok ? await eventsRes.json() : [];

  const repos: GitHubRepo[] = Array.isArray(rawRepos)
    ? rawRepos
        .filter((r: Record<string, unknown>) => r && !r.private)
        .map((r: Record<string, unknown>) => ({
          id: Number(r.id),
          name: String(r.name ?? ''),
          fullName: String(r.full_name ?? ''),
          description: String(r.description ?? ''),
          htmlUrl: String(r.html_url ?? ''),
          homepage: String(r.homepage ?? ''),
          language: typeof r.language === 'string' ? r.language : null,
          stargazersCount: Number(r.stargazers_count) || 0,
          forksCount: Number(r.forks_count) || 0,
          fork: Boolean(r.fork),
          updatedAt: String(r.pushed_at ?? r.updated_at ?? ''),
        }))
    : [];

  const activity: GitHubEventItem[] = Array.isArray(rawEvents)
    ? rawEvents
        .filter((ev: Record<string, unknown>) =>
          ev && ['PushEvent', 'CreateEvent', 'PullRequestEvent', 'ReleaseEvent'].includes(String(ev.type)),
        )
        .slice(0, 5)
        .map((ev: Record<string, unknown>) => {
          const repoObj = ev.repo as { name?: string } | undefined;
          const repoName = repoObj?.name ?? '';
          const shortName = repoName.includes('/') ? repoName.split('/')[1] : repoName;
          return {
            id: String(ev.id),
            type: String(ev.type),
            repoName: shortName || repoName,
            repoUrl: repoName ? `https://github.com/${repoName}` : profile.github,
            createdAt: String(ev.created_at ?? ''),
            summary: ev.type === 'PushEvent' ? 'Pushed updates' : ev.type === 'CreateEvent' ? 'Created repository' : 'Public activity',
          };
        })
    : [];

  return {
    profile: {
      login: String(user.login ?? profile.githubUsername),
      name: String(user.name ?? user.login ?? profile.name),
      bio: String(user.bio ?? ''),
      avatarUrl: String(user.avatar_url ?? ''),
      htmlUrl: String(user.html_url ?? profile.github),
      publicRepos: Number(user.public_repos) || repos.length,
      followers: Number(user.followers) || 0,
      following: Number(user.following) || 0,
    },
    repos,
    activity,
    fetchedAt: new Date().toISOString(),
  };
}

function formatDate(iso: string) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function GitHubSection() {
  const [data, setData] = useState<GitHubData | null>(() => readClientCache());
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(() => (readClientCache() ? 'ready' : 'loading'));
  const [errorMsg, setErrorMsg] = useState('');
  const [languageFilter, setLanguageFilter] = useState<string>('Featured');
  const [reloadTick, setReloadTick] = useState(0);

  const load = useCallback(async (signal: AbortSignal, bypassCache: boolean) => {
    if (!bypassCache) {
      const cached = readClientCache();
      if (cached) {
        setData(cached);
        setStatus('ready');
        return;
      }
    }
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch(profile.githubEndpoint, {
        signal,
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (res.ok && contentType.includes('application/json')) {
        const json = (await res.json()) as GitHubData;
        writeClientCache(json);
        setData(json);
        setStatus('ready');
        return;
      }
      if (res.status !== 404 && contentType.includes('application/json')) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Unable to load GitHub repositories.');
      }
      const fallbackData = await fetchDirectPublicGitHub(signal);
      writeClientCache(fallbackData);
      setData(fallbackData);
      setStatus('ready');
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setErrorMsg((err as Error).message || 'Unable to load GitHub repositories right now.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, reloadTick > 0);
    return () => controller.abort();
  }, [load, reloadTick]);

  const nonForkRepos = useMemo(() => (data?.repos ?? []).filter(r => !r.fork), [data]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of nonForkRepos) {
      if (r.language) set.add(r.language);
    }
    return ['Featured', 'All', ...Array.from(set).sort()];
  }, [nonForkRepos]);

  const displayedRepos = useMemo(() => {
    if (languageFilter === 'Featured') {
      const rank = new Map(profile.featuredRepos.map((name, idx) => [name.toLowerCase(), idx]));
      const sorted = [...nonForkRepos].sort((a, b) => {
        const ra = rank.get(a.name.toLowerCase()) ?? 999;
        const rb = rank.get(b.name.toLowerCase()) ?? 999;
        if (ra !== rb) return ra - rb;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
      return sorted.slice(0, 6);
    }
    if (languageFilter === 'All') {
      return nonForkRepos.slice(0, 9);
    }
    return nonForkRepos.filter(r => r.language === languageFilter).slice(0, 6);
  }, [nonForkRepos, languageFilter]);

  return (
    <section id="github" aria-labelledby="github-title" className="github-section section-space">
      <div className="frame">
        <div className="github-head">
          <FadeIn>
            <p className="small-label">Open source & repositories</p>
            <h2 id="github-title" className="display-heading hero-heading">GitHub</h2>
          </FadeIn>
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

        {status === 'loading' && (
          <div className="github-loading" role="status" aria-live="polite">
            <div className="github-skeleton-card" />
            <div className="github-skeleton-grid">
              <div className="github-skeleton-item" />
              <div className="github-skeleton-item" />
              <div className="github-skeleton-item" />
            </div>
            <span className="sr-only">Loading public GitHub profile and repositories…</span>
          </div>
        )}

        {status === 'error' && (
          <div className="github-state-box" role="alert">
            <Github size={24} aria-hidden="true" />
            <div>
              <h3>Live GitHub feed unavailable</h3>
              <p>{errorMsg}</p>
            </div>
            <div className="github-state-actions">
              <button type="button" className="detail-link" onClick={() => setReloadTick(t => t + 1)}>
                <RefreshCw size={15} aria-hidden="true" /> Retry
              </button>
              <a className="inline-link" href={profile.github} target="_blank" rel="noreferrer">
                Open GitHub profile <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {status === 'ready' && data && (
          <div className="github-grid">
            <aside className="github-profile-card">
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

              {data.profile.bio && <p className="body-copy">{data.profile.bio}</p>}

              <dl className="github-stats">
                <div>
                  <dt>Public repos</dt>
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

              {data.activity.length > 0 && (
                <div className="github-activity">
                  <p className="small-label"><Activity size={13} aria-hidden="true" /> Recent public activity</p>
                  <ul>
                    {data.activity.map(item => (
                      <li key={item.id}>
                        <a href={item.repoUrl} target="_blank" rel="noreferrer">
                          <span>{item.repoName}</span>
                          <small>{item.summary} · {formatDate(item.createdAt)}</small>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <a className="inline-link" href={data.profile.htmlUrl} target="_blank" rel="noreferrer">
                github.com/{data.profile.login} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </aside>

            <div className="github-repos-wrap">
              <div className="github-filter" role="group" aria-label="Filter repositories">
                {languages.map(lang => (
                  <button
                    key={lang}
                    type="button"
                    className="projects-filter-btn"
                    aria-pressed={languageFilter === lang}
                    onClick={() => setLanguageFilter(lang)}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              {displayedRepos.length === 0 ? (
                <div className="github-state-box">
                  <FolderGit2 size={22} aria-hidden="true" />
                  <p>No public repositories match the selected filter.</p>
                </div>
              ) : (
                <div className="github-repo-grid">
                  {displayedRepos.map(repo => (
                    <article key={repo.id} className="github-repo-card">
                      <div className="github-repo-top">
                        <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="github-repo-name">
                          <FolderGit2 size={17} aria-hidden="true" />
                          <span>{repo.name}</span>
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                        {repo.language && (
                          <span className="github-lang">
                            <Code2 size={13} aria-hidden="true" />
                            {repo.language}
                          </span>
                        )}
                      </div>
                      <p className="github-repo-desc">
                        {repo.description || 'Public repository under @' + data.profile.login + '.'}
                      </p>
                      <div className="github-repo-meta">
                        <span aria-label={`${repo.stargazersCount} stars`}>
                          <Star size={14} aria-hidden="true" /> {repo.stargazersCount}
                        </span>
                        <span aria-label={`${repo.forksCount} forks`}>
                          <GitFork size={14} aria-hidden="true" /> {repo.forksCount}
                        </span>
                        {repo.updatedAt && <span className="github-updated">Updated {formatDate(repo.updatedAt)}</span>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
