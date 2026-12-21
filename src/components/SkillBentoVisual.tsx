import type { SkillGroup } from '../data/portfolio';

export default function SkillBentoVisual({ id }: { id: SkillGroup['id'] }) {
  switch (id) {
    case 'programming':
      return (
        <div className="bv-frame bv-code" aria-hidden="true">
          <div className="bv-code-dots">
            <span />
            <span />
            <span />
            <em>logic.py</em>
          </div>
          <pre>
            <code>
              <span className="tok-k">def</span> <span className="tok-f">verify</span>(raw):{'\n'}
              {'  '}clean = raw.strip(){'\n'}
              {'  '}<span className="tok-k">return</span> score(clean)<span className="bv-caret" />
            </code>
          </pre>
        </div>
      );

    case 'frontend':
      return (
        <div className="bv-frame bv-ui" aria-hidden="true">
          <div className="bv-ui-bar">
            <span className="bv-ui-pill">EN</span>
            <span className="bv-ui-pill bv-ui-ml">മലയാളം</span>
            <span className="bv-ui-line" />
          </div>
          <div className="bv-ui-grid">
            <div className="bv-ui-hero" />
            <div className="bv-ui-side">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      );

    case 'backend':
      return (
        <div className="bv-frame bv-pipe" aria-hidden="true">
          <div className="bv-pipe-node">CLIENT</div>
          <div className="bv-pipe-track"><i /></div>
          <div className="bv-pipe-node bv-pipe-mid">API</div>
          <div className="bv-pipe-track"><i className="bv-delay" /></div>
          <div className="bv-pipe-node">POSTGIS</div>
        </div>
      );

    case 'ai-ml':
      return (
        <div className="bv-frame bv-net" aria-hidden="true">
          <svg viewBox="0 0 220 76" className="bv-net-svg">
            <g className="bv-net-edges">
              <path d="M28 18 L110 14 M28 18 L110 38 M28 38 L110 14 M28 38 L110 38 M28 38 L110 62 M28 58 L110 38 M28 58 L110 62" />
              <path d="M110 14 L192 26 M110 38 L192 26 M110 38 L192 50 M110 62 L192 50" />
            </g>
            <g className="bv-net-nodes">
              <circle cx="28" cy="18" r="5" />
              <circle cx="28" cy="38" r="5" className="bv-pulse-a" />
              <circle cx="28" cy="58" r="5" />
              <circle cx="110" cy="14" r="5.5" />
              <circle cx="110" cy="38" r="6.5" className="bv-pulse-b" />
              <circle cx="110" cy="62" r="5.5" />
              <circle cx="192" cy="26" r="5.5" className="bv-pulse-c" />
              <circle cx="192" cy="50" r="5.5" />
            </g>
          </svg>
        </div>
      );

    case 'cybersecurity':
      return (
        <div className="bv-frame bv-sec" aria-hidden="true">
          <div className="bv-sec-meta">
            <span>ENTROPY</span>
            <strong>MVS · PSI</strong>
          </div>
          <div className="bv-bars">
            {[36, 52, 42, 74, 62, 88, 70, 96, 80, 64, 92, 56].map((h, i) => (
              <span
                key={i}
                style={{ '--bar-h': `${h}%`, '--bar-d': `${i * 0.08}s` } as React.CSSProperties}
              />
            ))}
          </div>
        </div>
      );

    case 'tools':
    default:
      return (
        <div className="bv-frame bv-git" aria-hidden="true">
          <svg viewBox="0 0 240 70" className="bv-git-svg">
            <path className="bv-git-main" d="M22 46 L218 46" />
            <path className="bv-git-branch" d="M66 46 C 90 46, 92 20, 118 20 L 164 20 C 188 20, 190 46, 206 46" />
            <circle cx="28" cy="46" r="5" />
            <circle cx="66" cy="46" r="5" />
            <circle cx="118" cy="20" r="5" className="bv-git-feat" />
            <circle cx="164" cy="20" r="5" className="bv-git-feat" />
            <circle cx="206" cy="46" r="6" className="bv-git-head" />
          </svg>
          <div className="bv-git-labels">
            <span>main</span>
            <span className="bv-git-tag">feat/build</span>
            <span>ship</span>
          </div>
        </div>
      );
  }
}
