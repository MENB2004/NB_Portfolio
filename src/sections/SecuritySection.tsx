import { useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { securityFocus, securityWorkflow } from '../data/portfolio';

const focusIcons: Record<string, typeof ShieldCheck> = {
  'password-research': KeyRound,
  'secure-api': Lock,
  'auth-access': ShieldCheck,
  'vuln-learning': ShieldAlert,
};

export default function SecuritySection() {
  const [activeStep, setActiveStep] = useState(0);
  const current = securityWorkflow[activeStep] ?? securityWorkflow[0];

  return (
    <section id="security" aria-labelledby="security-title" className="security-section section-space">
      <div className="frame">
        <div className="security-head">
          <FadeIn>
            <p className="small-label">Secure engineering & research</p>
            <h2 id="security-title" className="display-heading hero-heading">Security minded.</h2>
          </FadeIn>
          <p className="body-copy security-lead">
            Approaching software engineering with defensive thinking—from password predictability modeling and API input boundaries to role isolation and safe defaults.
          </p>
        </div>

        <div className="security-layout">
          <div className="security-cards">
            {securityFocus.map((item, i) => {
              const Icon = focusIcons[item.id] ?? ShieldCheck;
              return (
                <FadeIn key={item.id} delay={i * 0.05} y={14}>
                  <article className="security-card">
                    <span className="security-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                  </article>
                </FadeIn>
              );
            })}
          </div>

          <FadeIn delay={0.1} y={16}>
            <div className="security-workflow" aria-label="Security-focused development workflow">
              <div className="workflow-top">
                <p className="small-label">Development workflow</p>
                <span className="workflow-badge">Interactive pipeline</span>
              </div>

              <div className="workflow-steps" role="tablist" aria-label="Security workflow stages">
                {securityWorkflow.map((item, index) => (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={activeStep === index}
                    className="workflow-step-btn"
                    onClick={() => setActiveStep(index)}
                  >
                    <span className="workflow-num">{item.step}</span>
                    <span className="workflow-name">{item.stage}</span>
                    <ArrowRight size={15} aria-hidden="true" className="workflow-arrow" />
                  </button>
                ))}
              </div>

              <div className="workflow-detail" role="tabpanel">
                <p className="small-label">Stage {current.step} — {current.stage}</p>
                <p className="body-copy">{current.detail}</p>
                <div className="workflow-practice">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{current.practice}</span>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
