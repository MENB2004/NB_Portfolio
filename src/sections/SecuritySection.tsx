import { useMemo, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Github,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { securityFocus } from '../data/portfolio';

const focusIcons: Record<string, typeof ShieldCheck> = {
  'password-research': KeyRound,
  'secure-api': Lock,
  'auth-access': ShieldCheck,
  'vuln-learning': ShieldAlert,
};

const PRESETS = [
  { label: 'P@ssw0rd2024!', note: 'Mutated word' },
  { label: 'qwerty12345', note: 'Keyboard walk' },
  { label: 'Nived#2004', note: 'Name + year' },
  { label: 'correct-horse-battery-staple', note: 'Passphrase' },
  { label: 'vK9!mP2#qR7$xL4', note: 'Random mix' },
] as const;

const COMMON_BASES = [
  'password', 'passw0rd', 'qwerty', 'admin', 'welcome', 'letmein',
  'dragon', 'monkey', 'football', 'iloveyou', 'sunshine', 'login',
  'master', 'secret', 'access', 'nived', 'india', 'kerala',
];

const KEYBOARD_WALKS = ['qwerty', 'asdf', 'zxcv', '1234', '2345', '3456', '4567', '5678', '6789', '0987', '9876', 'abcd', 'bcde'];

const LEET_MAP: Record<string, string> = {
  '@': 'a', '4': 'a', '0': 'o', '1': 'i', '!': 'i', '3': 'e', '$': 's', '5': 's', '7': 't',
};

interface AnalysisResult {
  length: number;
  poolSize: number;
  naiveBits: number;
  adjustedScore: number; // 0..100
  naiveScore: number;    // 0..100
  verdict: string;
  tone: 'weak' | 'caution' | 'strong';
  penalties: Array<{ label: string; detail: string; cost: number }>;
  positives: string[];
}

function analyzeSamplePassword(input: string): AnalysisResult {
  const len = input.length;
  if (len === 0) {
    return {
      length: 0,
      poolSize: 0,
      naiveBits: 0,
      naiveScore: 0,
      adjustedScore: 0,
      verdict: 'Enter a sample',
      tone: 'caution',
      penalties: [],
      positives: [],
    };
  }

  let pool = 0;
  const hasLower = /[a-z]/.test(input);
  const hasUpper = /[A-Z]/.test(input);
  const hasDigit = /\d/.test(input);
  const hasSymbol = /[^a-zA-Z0-9]/.test(input);
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasSymbol) pool += 32;

  const naiveBits = len * Math.log2(Math.max(1, pool));
  const naiveScore = Math.min(100, Math.round((naiveBits / 92) * 100));

  const lower = input.toLowerCase();
  const deLeet = [...lower].map(ch => LEET_MAP[ch] ?? ch).join('');
  const alphaOnly = deLeet.replace(/[^a-z]/g, '');

  const penalties: Array<{ label: string; detail: string; cost: number }> = [];
  const positives: string[] = [];

  const matchedBase = COMMON_BASES.find(word => lower.includes(word) || deLeet.includes(word) || (word.length >= 5 && alphaOnly.includes(word)));
  if (matchedBase) {
    const usedLeet = !lower.includes(matchedBase) && (deLeet.includes(matchedBase) || alphaOnly.includes(matchedBase));
    penalties.push({
      label: usedLeet ? 'Leetspeak mutation' : 'Predictable word',
      detail: usedLeet
        ? `Normalizes to common base "${matchedBase}" despite symbol/digit swaps.`
        : `Contains common dictionary or personal word "${matchedBase}".`,
      cost: usedLeet ? 36 : 32,
    });
  }

  if (/(19\d\d|20\d\d)/.test(input)) {
    penalties.push({
      label: 'Year pattern',
      detail: '4-digit years are among the first suffixes appended in targeted guessing.',
      cost: 22,
    });
  } else if (/\d{2,}$/.test(input)) {
    penalties.push({
      label: 'Trailing digits',
      detail: 'Ending with predictable digit runs adds minimal real strength.',
      cost: 16,
    });
  }

  if (KEYBOARD_WALKS.some(walk => lower.includes(walk))) {
    penalties.push({
      label: 'Keyboard / sequence walk',
      detail: 'Adjacent keys or ordered sequences collapse effective entropy.',
      cost: 26,
    });
  }

  if (/^[A-Z][a-z]+/.test(input) && len < 16) {
    penalties.push({
      label: 'Capitalized lead',
      detail: 'Single uppercase first letter follows standard human habit.',
      cost: 8,
    });
  }

  if (/[!?.#*@]+$/.test(input)) {
    penalties.push({
      label: 'Trailing symbol habit',
      detail: 'Appending punctuation at the very end is heavily modeled by rule sets.',
      cost: 10,
    });
  }

  if (/(.)\1{2,}/.test(input)) {
    penalties.push({
      label: 'Repeated character run',
      detail: 'Three or more identical characters in a row reduce unpredictability.',
      cost: 14,
    });
  }

  if (len < 10) {
    penalties.push({
      label: 'Short length',
      detail: `Only ${len} characters — short strings remain fast to exhaust offline.`,
      cost: Math.max(12, (10 - len) * 6),
    });
  }

  const separatorCount = (input.match(/[-_\s]/g) ?? []).length;
  if (len >= 16) {
    positives.push(`Strong length (${len} chars) dramatically increases search space.`);
  }
  if (separatorCount >= 2 && len >= 18) {
    positives.push('Multi-word passphrase structure resists common single-word rules.');
  }
  if (pool >= 80 && penalties.length === 0) {
    positives.push('High character diversity with no obvious mutation habit detected.');
  }

  const totalPenalty = penalties.reduce((sum, item) => sum + item.cost, 0);
  const bonus = len >= 20 ? 18 : len >= 14 ? 8 : 0;
  const adjustedScore = Math.max(4, Math.min(100, naiveScore - totalPenalty + bonus));

  const tone: AnalysisResult['tone'] =
    adjustedScore < 38 ? 'weak' : adjustedScore < 72 ? 'caution' : 'strong';
  const verdict =
    tone === 'weak' ? 'Predictable pattern' : tone === 'caution' ? 'Moderate — improvable' : 'Resilient structure';

  return {
    length: len,
    poolSize: pool,
    naiveBits: Math.round(naiveBits * 10) / 10,
    naiveScore,
    adjustedScore,
    verdict,
    tone,
    penalties,
    positives,
  };
}

const DEFENSE_BLUEPRINT = [
  {
    step: '01',
    gate: 'Input Boundary',
    file: 'server/contact.mjs',
    threat: 'Oversized payloads, malformed JSON, spoofed content types',
    control: 'Strict `application/json` checks, 24 KB body cap, field trimming, length bounds, and RFC-style email checks before any delivery runs.',
    snippet: 'if (size > LIMIT_BYTES) return reply(413, { error: "Message too large." });',
  },
  {
    step: '02',
    gate: 'Secret Isolation',
    file: 'api/github.js · api/contact.js',
    threat: 'API token leakage inside client-side bundles',
    control: 'All provider credentials (`GITHUB_TOKEN`, `RESEND_API_KEY`, `WEB3FORMS_ACCESS_KEY`) stay strictly inside server-side handlers — never shipped to `dist/`.',
    snippet: 'const apiKey = process.env.RESEND_API_KEY?.trim(); // server-only',
  },
  {
    step: '03',
    gate: 'Abuse & Rate Control',
    file: 'server/contact.mjs · server/github.mjs',
    threat: 'Form flooding and upstream GitHub quota exhaustion',
    control: '8 messages per 10 minutes per `x-forwarded-for` client key with `Retry-After`, plus Edge CDN `s-maxage=1200` and stale snapshot fallbacks.',
    snippet: "Cache-Control: public, max-age=300, s-maxage=1200, stale-while-revalidate=86400",
  },
  {
    step: '04',
    gate: 'Hardened Delivery',
    file: 'server/start.mjs',
    threat: 'Path traversal, MIME sniffing, brittle failure states',
    control: 'Canonical `resolve()` confinement under `dist/`, null-byte blocking, `X-Content-Type-Options: nosniff`, and safe user-facing errors without stack traces.',
    snippet: "if (!file.startsWith(root + sep) || path.includes('\\0')) return 404;",
  },
] as const;

function handleSpotlight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

export default function SecuritySection() {
  const [sample, setSample] = useState<string>(PRESETS[0].label);
  const [masked, setMasked] = useState(false);
  const [activeGate, setActiveGate] = useState(0);
  const reduced = useReducedMotion();

  const analysis = useMemo(() => analyzeSamplePassword(sample), [sample]);
  const gate = DEFENSE_BLUEPRINT[activeGate] ?? DEFENSE_BLUEPRINT[0];
  const gap = Math.max(0, analysis.naiveScore - analysis.adjustedScore);

  return (
    <section id="security" aria-labelledby="security-title" className="security-section section-space">
      <div className="frame">
        <div className="security-head">
          <FadeIn>
            <p className="chapter-eyebrow sec-eyebrow">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Secure engineering &amp; research</span>
            </p>
            <h2 id="security-title" className="display-heading hero-heading">Security minded.</h2>
          </FadeIn>
          <p className="body-copy security-lead">
            Don&apos;t take security claims on faith — test a sample password against predictable mutation rules below, then inspect the real defenses running inside this portfolio.
          </p>
        </div>

        <div className="sec-interactive-grid">
          {/* Left: Live Password Mutation Sandbox */}
          <FadeIn y={14} className="sec-panel-wrap">
            <article className="sec-sandbox" onPointerMove={handleSpotlight}>
              <div className="sec-panel-top">
                <div>
                  <p className="small-label">
                    <Sparkles size={12} aria-hidden="true" /> Live sandbox · Client-side only
                  </p>
                  <h3>Password Mutation Tester</h3>
                </div>
                <span className="sec-badge">Local demo</span>
              </div>

              <p className="sec-disclaimer">
                Runs 100% in your browser — nothing is sent or stored. Try a sample phrase, never your real password.
              </p>

              <div className="sec-input-row">
                <label htmlFor="pw-sandbox-input" className="sr-only">Sample password to analyze</label>
                <input
                  id="pw-sandbox-input"
                  type={masked ? 'password' : 'text'}
                  value={sample}
                  onChange={e => setSample(e.target.value)}
                  placeholder="Type a sample password…"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={64}
                />
                <button
                  type="button"
                  className="sec-eye-btn"
                  aria-label={masked ? 'Show sample text' : 'Hide sample text'}
                  onClick={() => setMasked(prev => !prev)}
                >
                  {masked ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
                </button>
              </div>

              <div className="sec-presets" role="group" aria-label="Sample password presets">
                {PRESETS.map(item => (
                  <button
                    key={item.label}
                    type="button"
                    className="sec-preset-btn"
                    aria-pressed={sample === item.label}
                    onClick={() => setSample(item.label)}
                  >
                    <span>{item.note}</span>
                  </button>
                ))}
              </div>

              <div className="sec-meters" aria-live="polite">
                <div className="sec-meter">
                  <div className="sec-meter-head">
                    <span>Naive Shannon Estimate</span>
                    <strong>{analysis.naiveBits} bits ({analysis.naiveScore}/100)</strong>
                  </div>
                  <div className="sec-bar-track">
                    <span className="sec-bar-fill is-naive" style={{ width: `${analysis.naiveScore}%` }} />
                  </div>
                </div>

                <div className="sec-meter">
                  <div className="sec-meter-head">
                    <span>Pattern-Adjusted Score</span>
                    <strong className={`tone-${analysis.tone}`}>
                      {analysis.adjustedScore}/100 · {analysis.verdict}
                    </strong>
                  </div>
                  <div className="sec-bar-track">
                    <span className={`sec-bar-fill is-${analysis.tone}`} style={{ width: `${analysis.adjustedScore}%` }} />
                  </div>
                </div>

                {gap >= 20 && (
                  <p className="sec-gap-note">
                    <AlertTriangle size={14} aria-hidden="true" />
                    Overestimated by <strong>{gap} points</strong> — this gap is why conventional entropy alone misleads users.
                  </p>
                )}
              </div>

              <div className="sec-findings">
                {analysis.penalties.length > 0 ? (
                  <ul className="sec-flag-list" aria-label="Detected predictable patterns">
                    {analysis.penalties.map(item => (
                      <li key={item.label} className="sec-flag-item is-warn">
                        <div>
                          <strong>{item.label}</strong>
                          <p>{item.detail}</p>
                        </div>
                        <span>-{item.cost}</span>
                      </li>
                    ))}
                  </ul>
                ) : analysis.length > 0 ? (
                  <ul className="sec-flag-list" aria-label="Positive structural signals">
                    {(analysis.positives.length > 0
                      ? analysis.positives
                      : ['No common mutation pattern matched in this simplified demo.']
                    ).map(line => (
                      <li key={line} className="sec-flag-item is-ok">
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <p>{line}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="sec-sandbox-foot">
                <a href="#project-password" className="detail-link" data-cursor="Study">
                  Read Password Mutation case study <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/MENB2004/Password_mutation"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-link"
                >
                  <Github size={15} aria-hidden="true" /> Research code
                </a>
              </div>
            </article>
          </FadeIn>

          {/* Right: Real Portfolio Defense-in-Depth Blueprint */}
          <FadeIn delay={0.08} y={14} className="sec-panel-wrap">
            <article className="sec-blueprint" onPointerMove={handleSpotlight}>
              <div className="sec-panel-top">
                <div>
                  <p className="small-label">Verified in this codebase</p>
                  <h3>Defense-in-Depth Blueprint</h3>
                </div>
                <span className="sec-badge is-green">4 active gates</span>
              </div>

              <div className="blueprint-tabs" role="tablist" aria-label="Defense blueprint gates">
                {DEFENSE_BLUEPRINT.map((item, idx) => (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={activeGate === idx}
                    className="blueprint-tab"
                    onClick={() => setActiveGate(idx)}
                  >
                    <span className="blueprint-num">{item.step}</span>
                    <span className="blueprint-name">{item.gate}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={gate.step}
                  className="blueprint-detail"
                  role="tabpanel"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: reduced ? 0 : 0.2, ease: 'easeOut' }}
                >
                  <div className="blueprint-detail-top">
                    <span className="small-label">Gate {gate.step} · {gate.gate}</span>
                    <code className="blueprint-file">{gate.file}</code>
                  </div>

                  <div className="blueprint-row">
                    <span className="blueprint-label">Threat mitigated</span>
                    <p>{gate.threat}</p>
                  </div>

                  <div className="blueprint-row">
                    <span className="blueprint-label">Control implemented</span>
                    <p>{gate.control}</p>
                  </div>

                  <pre className="blueprint-code" aria-label="Illustrative implementation rule">
                    <code>{gate.snippet}</code>
                  </pre>
                </motion.div>
              </AnimatePresence>
            </article>
          </FadeIn>
        </div>

        {/* Supporting 4-pillar strip */}
        <div className="sec-focus-strip">
          {securityFocus.map((item, i) => {
            const Icon = focusIcons[item.id] ?? ShieldCheck;
            return (
              <FadeIn key={item.id} delay={i * 0.04} y={12}>
                <article className="security-card" onPointerMove={handleSpotlight}>
                  <span className="security-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
