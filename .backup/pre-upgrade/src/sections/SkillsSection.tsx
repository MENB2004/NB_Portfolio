import { Braces, Layout, Server, Database, BrainCircuit, ShieldCheck, Box, Plus } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { skillGroups } from '../data/portfolio';
const icons = [Braces, Layout, Server, Database, BrainCircuit, ShieldCheck, Box];

export default function SkillsSection() {
  return <section id="skills" aria-labelledby="skills-title" className="skills-section section-space">
    <div className="frame skills-layout">
      <FadeIn><h2 id="skills-title" className="display-heading">Skills</h2></FadeIn>
      <div className="skill-list">{skillGroups.map(({ name, skills }, index) => {
        const Icon = icons[index] ?? Braces;
        return <details key={name} className="skill-group" open={index === 0}>
          <summary><Icon size={22} aria-hidden="true" /><h3>{name}</h3><Plus className="skill-plus" size={19} aria-hidden="true" /></summary>
          <ul className="skill-chips">{skills.map(skill => <li key={skill.name}>{skill.name}{skill.proficiency && <small>{skill.proficiency}</small>}</li>)}</ul>
        </details>;
      })}</div>
    </div>
  </section>;
}
