import type { Project } from '../data/portfolio';
import type { ExplanationLevel, SectionNarrationConfig } from './types';

function timeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const NB_WELCOME_DIALOGUE =
  "Hey there! I'm NB. Welcome to my portfolio! I'm Nived, and this is where I share my projects, my experiences, the things I've learned and a little about myself. Before we get started, what should I call you?";

export const NB_PERSONAL_GREETING = (name: string) =>
  `${timeGreeting()}, ${name}! So glad you stopped by. Scroll around freely and I'll walk you through each part — or tap one of the quick buttons below and I'll take you right there! Oh, and try dragging my face when you're at the top.`;

export const NB_SKIP_NAME_GREETING =
  `${timeGreeting()}! Glad you're here. Scroll around at your own pace and I'll share the story behind each part — or tap a quick prompt anytime.`;

/** Centralized 3-level adaptive narrations (friendly, conversational, verified facts only). */
export const SECTION_NARRATIONS: SectionNarrationConfig[] = [
  {
    id: 'home',
    label: 'Hero · Introduction',
    shortLabel: 'Intro',
    levels: {
      simple: () =>
        "Alright, here's the starting line. I'm Nived — I like building useful software and figuring out how to keep it safe. Oh, and go ahead and drag my face if you want to test it out!",
      technical: () =>
        "The hero portrait runs on a real-time WebGL elastic mesh with shader-driven eye tracking, warm skin-matched blinking, and mouth lip-sync tied to my voice engine.",
      deep: () =>
        "Instead of shipping heavy 3D runtime assets, I kept the portrait on a single 72 by 72 damped-wave WebGL sheet with a fixed 1/240s step and an anti-fold untangle pass so it stays smooth on laptops and phones.",
    },
    returnVisit: name =>
      `Back at the top${name ? `, ${name}` : ''}! No rush — jump anywhere you want.`,
  },
  {
    id: 'about',
    label: 'About Me',
    shortLabel: 'About',
    levels: {
      simple: () =>
        "Here's a little more about me. I learn best when I actually build something and put it in someone's hands — whether it's a web app, a Malayalam interface, or a security experiment.",
      technical: () =>
        "I work across the full lifecycle — React and TypeScript on the frontend, FastAPI or Node on the backend, and security research around password predictability and safe API boundaries.",
      deep: () =>
        "My story lenses below trace three habits across my builds: writing interfaces in both English and Malayalam, designing separate views for real user roles, and validating trust before data ever reaches core logic.",
    },
    returnVisit: () =>
      'Hey, back on About Me! Feel free to tap the story lenses to see how those ideas show up in real code.',
  },
  {
    id: 'skills',
    label: 'Skills & Stack',
    shortLabel: 'Skills',
    levels: {
      simple: () =>
        "Okay, let's talk about the tools I actually use. Instead of a boring wall of buzzwords, click any skill pill here and it lights up the real projects where I used it.",
      technical: () =>
        "My stack groups into six areas: programming languages like Python, TypeScript, and C; React and Next.js frontends; FastAPI, Node, and Postgres backends; AI/vision; cybersecurity; and spatial tooling.",
      deep: () =>
        "Every pill runs a live reverse-lookup against the verified project metadata array — keeping the skill map honest by tying each capability straight back to source-backed builds instead of made-up percentage bars.",
    },
    returnVisit: () =>
      "Back at the stack grid! Click any skill if you missed which projects connect to it.",
  },
  {
    id: 'experience',
    label: 'Experience & Training',
    shortLabel: 'Experience',
    levels: {
      simple: () =>
        "Here's where a lot of my hands-on learning happened — cybersecurity training with Techbyheart and Corizo, presenting a paper at ICST 2025, and workshops around Kerala.",
      technical: () =>
        "The Techbyheart internship focused on network fundamentals and vulnerability scanning, Corizo covered threat analysis and secure coding, and ICST 2025 featured my Video Transcript Summarizer web app.",
      deep: () =>
        "You can filter the timeline by internships, achievements, or certifications. Every entry, date, and organization comes straight from my verified resume — nothing padded or invented.",
    },
    returnVisit: () =>
      'Back on my timeline — feel free to switch between internships, achievements, and certifications.',
  },
  {
    id: 'education',
    label: 'Education',
    shortLabel: 'Education',
    levels: {
      simple: () =>
        "This is the academic side of the journey — I finished my Computer Science degree at Sree Buddha College of Engineering, and I'm now doing my M.Tech in Cybersecurity at Digital University Kerala.",
      technical: () =>
        "My B.Tech covered data structures, databases, networks, and software engineering, while my M.Tech dives deeper into application security, entropy research, and secure systems.",
      deep: () =>
        "Paired with NPTEL coursework in C programming, the academic track reinforces the practical software builds you'll see right below.",
    },
    returnVisit: () =>
      'Back at my education cards — take a look at the coursework whenever you like.',
  },
  {
    id: 'beyond-code',
    label: 'Beyond Code',
    shortLabel: 'Beyond',
    levels: {
      simple: () =>
        "Not everything happens inside an editor! When I step away from coding, I'm usually gaming, watching anime, exploring new tech, or tinkering with creative 3D ideas.",
      technical: () =>
        "Funny enough, those hobbies feed straight back into my builds — gaming pushes real-time responsiveness, anime influences pacing and motion, and 3D tinkering inspired the interactive portrait and arcade.",
      deep: () =>
        "Keeping a habit of small hands-on prototypes lets me test unfamiliar ideas low-stakes before ever folding them into full-stack or security projects.",
    },
    returnVisit: () =>
      'Back off the keyboard — feel free to jump straight down to the arcade from the Gaming card.',
  },
  {
    id: 'projects',
    label: 'Projects',
    shortLabel: 'Projects',
    levels: {
      simple: name =>
        `Alright, this is one of my favourite parts${name ? `, ${name}` : ''}! Every project here started with a real problem or a fun idea. Open any card and I'll walk you through it.`,
      technical: () =>
        "The spotlight carousel covers full-stack web apps, React Native mobile apps, computer vision accessibility tools, and Python security research — each backed by real GitHub source code.",
      deep: () =>
        "Every case study separates problem, idea, approach, lessons learned, and actual status so both recruiters and engineers can inspect real trade-offs instead of vague marketing slogans.",
    },
    returnVisit: () =>
      "You're back at my projects! Click any card or case study and I'll explain how it works.",
  },
  {
    id: 'github',
    label: 'GitHub Activity',
    shortLabel: 'GitHub',
    levels: {
      simple: () =>
        "Here's my live GitHub profile. Just below, the green squares show how consistently I've been shipping and committing code across the year.",
      technical: () =>
        "This fetches real public repository and contribution calendar data through a cached serverless endpoint so no GitHub token is ever exposed to the browser.",
      deep: () =>
        "Responses carry CDN cache headers plus a seven-day local stale snapshot fallback so the heatmap stays readable even if GitHub temporarily rate-limits anonymous traffic.",
    },
    returnVisit: () =>
      'Back at GitHub — scroll slightly lower if you want to flip between years on the heatmap.',
  },
  {
    id: 'security',
    label: 'Security Minded',
    shortLabel: 'Security',
    levels: {
      simple: () =>
        "Here's the security side of what I do. Try typing a password in the sandbox — I'll show you why some passwords that look strong are actually pretty predictable, and nothing leaves your browser.",
      technical: () =>
        "The live sandbox compares naive Shannon bit estimates against pattern-adjusted predictability inspired by my Password Mutation Analyzer research, alongside a four-gate defense blueprint.",
      deep: () =>
        "Those four gates map directly to real files in this repository — payload size limits, rate throttling, safe response headers, and server-side token isolation.",
    },
    returnVisit: () =>
      'Back in Security Minded! Test another password pattern or check the defense blueprint.',
  },
  {
    id: 'games',
    label: 'Terminal & Arcade',
    shortLabel: 'Arcade',
    levels: {
      simple: () =>
        "Okay, enough serious coding for a minute! Try running a command in the terminal or launch any of the twenty retro arcade games. I'll stay quiet while you're actually playing.",
      technical: () =>
        "The terminal runs strictly read-only portfolio commands with autocomplete, and the arcade uses pure TypeScript game engines, Web Audio chiptune synthesis, and localStorage progress.",
      deep: () =>
        "The entire 20-game player is lazy-loaded so it adds zero bloat to initial load, supports endless escalating difficulty on newer cabinets, and tracks XP ranks locally without touching a server.",
    },
    returnVisit: () =>
      'Back at the arcade! Try beating your personal best or climbing to the next rank.',
  },
  {
    id: 'contact',
    label: 'Contact',
    shortLabel: 'Contact',
    levels: {
      simple: name =>
        `And that brings us to the end${name ? `, ${name}` : ''}! If you want to chat, collaborate on an idea, or grab my résumé, everything you need is right here.`,
      technical: () =>
        "The contact form submits to a rate-limited serverless endpoint with schema validation, payload bounds, and server-only email delivery credentials.",
      deep: () =>
        "Both client and server enforce explicit field limits, returning safe non-leaking errors when delivery environment keys aren't configured.",
    },
    returnVisit: () =>
      'Still hanging out here? Feel free to copy my email or drop a quick message!',
  },
];

const SIMPLE_PROJECT_INTROS: Record<string, string> = {
  brnweb:
    "Imagine having a rough day and wanting a laugh in English or Malayalam. BRNWEB gives you a playful roast or shareable card — and checks for real distress first so it can point people to support instead.",
  vaakyasign:
    "VaakyaSign is all about bridging sign language and written Malayalam. You can explore a phrase through a signing 3D avatar, or send a sign video to translate the other way.",
  password:
    "Most password meters just count length and symbols. Password Mutation Analyzer looks closer at human habits — comparing simple rules with how predictable a password really is.",
  'bus-management':
    "School transport involves a lot of moving parts. This mobile app puts routes, attendance, and records in one place, showing different screens to school staff, drivers, and parents.",
  naam:
    "Imagine someone notices garbage dumped near a canal. NAAM lets residents report the problem in Malayalam, attach its exact map location, and track follow-up with local officers.",
  'smart-resume':
    "Instead of rewriting your résumé from scratch for every job, Smart Resume AI keeps one profile, compares your wording against a job description, and exports a clean PDF.",
  pitchpulse:
    "PitchPulse is a football dashboard where fans can browse fixtures, compare squad stats, and experiment with tactical formations in one place.",
  'department-library':
    "Knowing a book exists doesn't tell you if it's on the shelf. This portal puts the department catalogue and borrowing history together for both students and staff.",
  'malayalam-qa':
    "Reading through long scanned Malayalam PDFs takes forever. This tool lets you ask a question and inspect the exact passage, extracted answer, and a small knowledge graph side by side.",
};

/** Builds 3-level progressive explanations strictly from verified Project metadata. */
export function buildProjectNarration(
  project: Project,
  level: ExplanationLevel,
  visitorName: string | null,
): string {
  const title = project.displayTitle ?? project.name;
  const stackLine = project.stack.slice(0, 4).join(', ');
  const who = visitorName ? `, ${visitorName}` : '';

  if (level === 'simple') {
    const story = SIMPLE_PROJECT_INTROS[project.id] ?? project.description;
    return `Oh, you opened ${title}! ${story} Want the technical breakdown too?`;
  }

  if (level === 'technical') {
    return `${title} combines ${stackLine}. ${project.caseStudy.approach} Right now its status is ${project.status}.`;
  }

  return `Here's what actually stood out while building ${title}${who}: ${project.caseStudy.problem} ${project.caseStudy.learned} ${project.caseStudy.result}`;
}

export function buildSkillNarration(skillName: string, matchCount: number): string {
  if (matchCount === 0) {
    return `${skillName} is part of my toolkit — no matching public case study is filtered right now.`;
  }
  const noun = matchCount === 1 ? 'project' : 'projects';
  return `Good eye! I've filtered the grid to ${skillName} — you can see ${matchCount} verified ${noun} below where I actually used it.`;
}

export function getSectionConfig(sectionId: string): SectionNarrationConfig {
  return SECTION_NARRATIONS.find(s => s.id === sectionId) ?? SECTION_NARRATIONS[0];
}
