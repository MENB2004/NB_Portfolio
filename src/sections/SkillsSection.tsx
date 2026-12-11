import { useState } from 'react';
import { Braces, Code2, ShieldCheck, Database, BrainCircuit, Compass, Sparkles } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { skillGroups } from '../data/portfolio';

const categoryIcons: Record<string, typeof Braces> = {
  programming: Braces,
  'software-development': Code2,
  cybersecurity: ShieldCheck,
  'database-tools': Database,
  'ai-ml': BrainCircuit,
  'engineering-tech': Compass,
};

export default function SkillsSection() {
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const visibleGroups = activeGroup === 'all' ? skillGroups : skillGroups.filter(g => g.id === activeGroup);

  return (
    <section id="skills" aria-labelledby="skills-title" className="skills-section section-space">
      <div className="frame skills-layout">
        <div className="skills-sidebar">
          <FadeIn>
            <h2 id="skills-title" className="display-heading">Skills</h2>
            <p className="skills-lead">
              Technologies across software development, cybersecurity research, databases, applied AI, and 3D engineering.
            </p>
          </FadeIn>
          <div className="skills-filter" role="group" aria-label="Filter skill categories">
            <button
              type="button"
              className="skill-filter-btn"
              aria-pressed={activeGroup === 'all'}
              onClick={() => setActiveGroup('all')}
            >
              All ({skillGroups.length})
            </button>
            {skillGroups.map(group => (
              <button
                key={group.id}
                type="button"
                className="skill-filter-btn"
                aria-pressed={activeGroup === group.id}
                onClick={() => setActiveGroup(group.id)}
              >
                {group.name}
              </button>
            ))}
          </div>
        </div>

        <div className="skills-grid" data-single={visibleGroups.length === 1}>
          {visibleGroups.map((group, index) => {
            const Icon = categoryIcons[group.id] ?? Braces;
            return (
              <FadeIn key={group.id} delay={index * 0.04} y={16}>
                <article className="skill-card">
                  <div className="skill-card-head">
                    <span className="skill-card-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{group.name}</h3>
                    <span className="skill-card-count">{group.skills.length}</span>
                  </div>
                  <p className="skill-card-summary">{group.summary}</p>
                  <ul className="skill-chips" aria-label={group.name + ' technologies'}>
                    {group.skills.map(skill => (
                      <li key={skill.name}>
                        <Sparkles size={12} aria-hidden="true" className="chip-icon" />
                        <span>{skill.name}</span>
                        {skill.proficiency && <small>{skill.proficiency}</small>}
                      </li>
                    ))}
                  </ul>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
