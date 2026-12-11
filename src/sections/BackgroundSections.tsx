import { ArrowUpRight, Gamepad2, Film, Box, Cpu, GraduationCap } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { education, experience, interests, profile } from '../data/portfolio';

export function ExperienceSection() {
  return <section id="experience" aria-labelledby="experience-title" className="background-section section-space">
    <div className="frame experience-layout">
      <FadeIn><h2 id="experience-title" className="display-heading hero-heading">Experience</h2></FadeIn>
      <div>
        <ol className="timeline">{experience.map(item => <li key={item.title}>
          <FadeIn y={15}><p className="small-label">{[item.kind, item.organization, item.date].filter(Boolean).join(' · ')}</p><h3>{item.title}</h3></FadeIn>
        </li>)}</ol>
        {profile.resumePdf && <a className="inline-link mt-5" href={profile.resumePdf} target="_blank" rel="noreferrer">
          View résumé <ArrowUpRight size={16} aria-hidden="true" />
        </a>}
      </div>
    </div>
  </section>;
}

export function EducationSection() {
  return <section id="education" aria-labelledby="education-title" className="frame education-layout">
    <h2 id="education-title" className="secondary-heading"><GraduationCap aria-hidden="true" /> Education</h2>
    <div>
      <ul className="education-list">
        {education.map(item => <li className="education-entry" key={item.qualification + item.institution}>
          <h3>{[item.qualification, item.course].filter(Boolean).join(' in ')}</h3>
          <p>{item.institution}</p>
          <p className="education-dates">
            {[item.startYear, item.graduationYear].filter(Boolean).join('–')}{item.expectedGraduation && ' (expected)'}
          </p>
        </li>)}
      </ul>
      {profile.linkedin && <a className="inline-link" href={profile.linkedin} target="_blank" rel="noreferrer">
        Education on LinkedIn <ArrowUpRight size={16} aria-hidden="true" />
      </a>}
    </div>
  </section>;
}

const icons = [Gamepad2, Film, Box, Cpu];
export function BeyondSection() {
  return <section id="beyond-code" aria-labelledby="beyond-title" className="frame beyond-section section-space">
    <FadeIn><h2 id="beyond-title" className="secondary-heading">Beyond code</h2></FadeIn>
    <div className="interests">{interests.map((item, i) => {
      const Icon = icons[i] ?? Cpu;
      return <FadeIn key={item.name} delay={i * 0.04} y={12}><article><Icon size={24} aria-hidden="true" /><h3>{item.name}</h3><p>{item.description}</p></article></FadeIn>;
    })}</div>
  </section>;
}
