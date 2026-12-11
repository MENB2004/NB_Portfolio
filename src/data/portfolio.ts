export const navigation = ['About', 'Skills', 'Projects', 'Experience', 'Games', 'Contact'] as const;

export const profile = {
  name: 'Nived B.',
  initials: 'NB',
  subtitle: 'Cybersecurity & Software Developer',
  tagline: 'Securing ideas. Building software. Solving problems.',
  heroDescription:
    'Building secure digital experiences and exploring technology through software development, cybersecurity and intelligent systems.',
  introduction:
    "I'm Nived, a technology enthusiast and developer passionate about software engineering, cybersecurity and intelligent digital solutions. I enjoy building practical applications, exploring security concepts and experimenting with emerging technologies.",
  about: [
    "Hello! I'm Nived, a technology enthusiast interested in building meaningful digital solutions.",
    'My interests span software development, cybersecurity, artificial intelligence and emerging technologies.',
    'I enjoy working across the development lifecycle, from designing application interfaces and developing backend systems to exploring security, automation and intelligent solutions.',
    'I believe in learning by building, experimenting with new technologies and solving real-world problems.',
  ],
  email: 'nb2004416@gmail.com',
  github: 'https://github.com/MENB2004',
  githubUsername: 'MENB2004',
  githubEndpoint: '/api/github',
  featuredRepos: ['Naam', 'Password_mutation', 'Vaakyasign', 'Smart-Resume-AI', 'Malayalam_Q-A-', 'PitchPulse_AI'],
  linkedin: 'https://www.linkedin.com/in/nived-b-9bb47b27b',
  instagram: 'https://www.instagram.com/__mr__nb__2k4__',
  resumePdf: '/resume/Nived_B_Resume.pdf',
  contactEndpoint: '/api/contact',
  siteUrl: '',
};

export const aboutPillars = [
  {
    label: 'Personal introduction',
    title: 'Builder & Technologist',
    description: 'M.Tech Cybersecurity candidate and computer science graduate crafting practical software systems.',
  },
  {
    label: 'Technical interests',
    title: 'Security, Software & AI',
    description: 'Full-stack web development, password security research, computer vision, and emerging tech.',
  },
  {
    label: 'Development philosophy',
    title: 'End-to-End Engineering',
    description: 'Designing accessible UIs, resilient APIs, and security-conscious behavior across the stack.',
  },
  {
    label: 'Current focus',
    title: 'Learning by Building',
    description: 'Shipping real-world applications, researching password predictability, and sharpening security depth.',
  },
];

export interface Skill {
  name: string;
  proficiency?: string;
}

export interface SkillGroup {
  id: string;
  name: string;
  summary: string;
  skills: Skill[];
}

// Add a `proficiency` value to any individual skill when you want to display an indicator.
const inventory = (...names: string[]): Skill[] => names.map(name => ({ name }));
export const skillGroups: SkillGroup[] = [
  {
    id: 'programming',
    name: 'Programming',
    summary: 'Core languages for algorithms, systems, and full-stack logic.',
    skills: inventory('Python', 'Java', 'C', 'JavaScript', 'TypeScript'),
  },
  {
    id: 'software-development',
    name: 'Software Development',
    summary: 'Frontend interfaces, backend services, and RESTful API design.',
    skills: inventory('React', 'Next.js', 'HTML', 'CSS', 'Tailwind CSS', 'FastAPI', 'Node.js', 'REST APIs'),
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    summary: 'Password security research, entropy analysis, and security fundamentals.',
    skills: inventory(
      'Password Security',
      'Entropy Analysis',
      'Mutation Vulnerability Assessment',
      'Security Concepts',
      'Vulnerability Assessment',
    ),
  },
  {
    id: 'database-tools',
    name: 'Database & Tools',
    summary: 'Relational & spatial storage, ORM tooling, containers, and version control.',
    skills: inventory('PostgreSQL', 'PostGIS', 'SQLAlchemy', 'Docker', 'Git', 'GitHub'),
  },
  {
    id: 'ai-ml',
    name: 'AI & Machine Learning',
    summary: 'Computer vision, sequence modeling, and 3D spatial reconstruction.',
    skills: inventory('Computer Vision', 'CNN / LSTM', 'Deep Learning', 'Machine Learning', 'Photogrammetry'),
  },
  {
    id: 'engineering-tech',
    name: 'Engineering Technology',
    summary: '3D reality capture, architectural modelling, and visualization.',
    skills: inventory('AutoCAD', 'BIM', 'COLMAP', 'Reality Capture'),
  },
];

export interface Project {
  id: string;
  name: string;
  category: string;
  filterGroup: 'full-stack' | 'cybersecurity' | 'ai-3d';
  description: string;
  problemStatement: string;
  solution: string;
  contribution: string;
  status: string;
  stack: string[];
  details: string[];
  image?: { src: string; width: number; height: number; alt: string; caption: string };
  repository?: string;
  demo?: string;
}

export const projects: Project[] = [
  {
    id: 'naam',
    name: 'NAAM',
    category: 'Community technology / Environmental monitoring',
    filterGroup: 'full-stack',
    description:
      'A Malayalam-first, location-aware community platform connecting local residents with Kerala authorities to report waste and water pollution.',
    problemStatement:
      'Local waste management and water pollution issues often lack structured, geotagged reporting workflows between residents and local self-government departments.',
    solution:
      'Built a bilingual Malayalam and English reporting platform routing geotagged citizen reports across community, authority, field-officer, and admin portals using FastAPI and PostgreSQL/PostGIS.',
    contribution:
      'Worked on the full-stack architecture spanning the bilingual React/Tailwind citizen interface, FastAPI backend services, and PostGIS spatial data layer.',
    status: 'Public demo',
    stack: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'PostGIS'],
    details: [
      'Residents submit reports with location coordinates and photographic evidence through the Malayalam-first interface.',
      'Dedicated portals for citizens (/community), LSGD & department authorities (/authority), and field officers (/officer) track issues from reporting through resolution.',
    ],
    image: {
      src: '/projects/naam.webp',
      width: 1440,
      height: 940,
      alt: 'The Malayalam landing page and environmental dashboard preview in NAAM',
      caption: 'Public reporting portal',
    },
    repository: 'https://github.com/MENB2004/Naam',
    demo: 'https://naam-duk.vercel.app',
  },
  {
    id: 'vaakyasign',
    name: 'VaakyaSign',
    category: 'AI / Accessibility',
    filterGroup: 'ai-3d',
    description:
      'A bidirectional Malayalam Sign Language translation and visualization platform exploring video-to-text recognition and a 3D signing avatar.',
    problemStatement:
      'Everyday communication between Malayalam Sign Language users and non-signers lacks accessible tooling bridging visual sign gestures and written text in both directions.',
    solution:
      'Combined a React 3D Avatar Viewer frontend (msl-app/) with a Python backend for word-level sign video recognition and gloss-based avatar animation playback.',
    contribution:
      'Structured the bidirectional workflow separating the Three.js/React avatar viewer from the backend video processing and gloss translation pipeline.',
    status: 'Research prototype',
    stack: ['React', 'Three.js', 'Python', 'FastAPI', 'Deep Learning'],
    details: [
      'The video-to-text path processes sign videos through a word-level recognition model and maps predicted glosses to text.',
      'The reverse path maps text to known glosses and animation clips for the 3D avatar viewer; open-ended text-to-sign translation remains an ongoing research goal.',
    ],
    repository: 'https://github.com/MENB2004/Vaakyasign',
  },
  {
    id: 'password',
    name: 'Password Mutation Analyzer',
    category: 'Cybersecurity / Password research',
    filterGroup: 'cybersecurity',
    description:
      'A Python cybersecurity research system evaluating predictable password mutations alongside Shannon entropy and Dropbox zxcvbn.',
    problemStatement:
      'Conventional entropy formulas overestimate security when users modify dictionary roots with predictable capitalization, leetspeak substitutions, and numeric or symbol suffixes.',
    solution:
      'Developed the Mutation Vulnerability Score (MVS), Laplace-smoothed empirical surprisal, and penalized Password Security Index (PSI) in Python with a Streamlit analysis interface and CLI.',
    contribution:
      'Implemented the five-vector mutation detectors, MVS and PSI mathematical models, baseline comparator against Dropbox zxcvbn, and interactive Streamlit workflows.',
    status: 'Research implementation',
    stack: ['Python', 'Streamlit'],
    details: [
      'Evaluates five predictable mutation vectors—dictionary base, character substitution, numeric suffix, capitalization, and symbol suffix—with strict zero-penalty handling for random passwords.',
      'Provides interactive model comparisons, empirical probability breakdowns, and benchmark evaluation figures comparing PSI against conventional entropy and zxcvbn.',
    ],
    image: {
      src: '/projects/password-analysis.webp',
      width: 1280,
      height: 960,
      alt: 'Project benchmark figure comparing entropy and the Password Security Index',
      caption: 'Published benchmark figure',
    },
    repository: 'https://github.com/MENB2004/Password_mutation',
  },
  {
    id: 'realitybim',
    name: 'RealityBIM',
    category: 'Engineering technology / 3D reconstruction',
    filterGroup: 'ai-3d',
    description:
      'A Scan-to-BIM study exploring how smartphone photographs can support 3D point-cloud reconstruction and building information modelling.',
    problemStatement:
      'Capturing as-built geometry for building models often depends on specialized laser scanners that limit accessible, lightweight field workflows.',
    solution:
      'Explored a photogrammetry pipeline reconstructing camera positions and point clouds from overlapping smartphone photos in COLMAP as spatial references for AutoCAD and BIM.',
    contribution:
      'Investigated the smartphone-to-COLMAP reconstruction pipeline and built the pavilion reference viewer contrasting point-cloud geometry with solid-model views.',
    status: 'Prototype',
    stack: ['COLMAP', 'Photogrammetry', 'AutoCAD', 'BIM'],
    details: [
      'Starts with overlapping smartphone captures to recover camera poses and dense/sparse point clouds before referencing geometry inside modelling tools.',
      'The reference viewer demonstrates how captured point-cloud structures transition into structured solid building models.',
    ],
    image: {
      src: '/projects/realitybim.webp',
      width: 1440,
      height: 900,
      alt: 'RealityBIM workspace sign-in screen showing the pavilion point-cloud reference viewer',
      caption: 'Pavilion reference viewer',
    },
  },
  {
    id: 'aquaguard',
    name: 'AquaGuard',
    category: 'Environmental technology / Community',
    filterGroup: 'full-stack',
    description:
      'A community-oriented environmental initiative focused on polluted water affecting local families and practical pathways to clean water access.',
    problemStatement:
      'Local households impacted by contaminated neighborhood water sources face health and daily living challenges without clear community-focused action framing.',
    solution:
      'Scoped a community-centered initiative documenting local water pollution impacts and practical access priorities grounded directly in affected families’ needs.',
    contribution:
      'Led problem scoping, local water-contamination impact analysis, and community initiative framing without overclaiming hardware or sensor deployment.',
    status: 'Community initiative',
    stack: [],
    details: [
      'Focuses on people affected by local water contamination and the practical challenge of securing safe, clean water access.',
      'Kept strictly aligned with the real community initiative scope.',
    ],
  },
];

export interface Experience {
  title: string;
  kind: string;
  organization?: string;
  date?: string;
  description?: string;
}

export const experience: Experience[] = [
  {
    kind: 'Internship',
    title: 'Full-stack development internship',
    description: 'Applied frontend and backend web development practices to build structured application features.',
  },
  {
    kind: 'Development program',
    title: 'Student Development Program in Full Stack Web Development with AI Tools',
    description: 'Explored end-to-end web development workflows paired with modern AI-assisted developer tooling.',
  },
  {
    kind: 'Certification',
    title: 'Problem Solving through Programming in C',
    organization: 'NPTEL',
    description: 'Completed foundational algorithmic problem solving and structured programming coursework in C.',
  },
];

export interface Education {
  qualification: string;
  institution: string;
  course: string;
  department?: string;
  startYear?: string;
  graduationYear: string;
  expectedGraduation?: boolean;
  relevantCoursework?: string[];
  certifications?: string[];
}

export const education: Education[] = [
  {
    qualification: 'M.Tech',
    institution: 'Digital University Kerala',
    course: 'Cybersecurity',
    department: 'School of Computer Science & Engineering',
    startYear: '2026',
    graduationYear: '2028',
    expectedGraduation: true,
    relevantCoursework: ['Application Security', 'Password & Entropy Research', 'Secure Systems Engineering'],
    certifications: [],
  },
  {
    qualification: 'B.Tech',
    institution: 'Sree Buddha College of Engineering',
    course: 'Computer Science',
    department: 'Department of Computer Science & Engineering',
    startYear: '2022',
    graduationYear: '2026',
    relevantCoursework: ['Data Structures & Algorithms', 'Database Management Systems', 'Computer Networks', 'Software Engineering'],
    certifications: ['NPTEL: Problem Solving through Programming in C'],
  },
];

export interface SecurityFocusItem {
  id: string;
  title: string;
  summary: string;
}

export const securityFocus: SecurityFocusItem[] = [
  {
    id: 'password-research',
    title: 'Password Security & Entropy Analysis',
    summary:
      'Studying why conventional Shannon entropy overrates human-mutated passwords, modeled through MVS and Password Security Index (PSI) in Password Mutation Analyzer.',
  },
  {
    id: 'secure-api',
    title: 'Secure Application & API Design',
    summary:
      'Structuring explicit input validation, payload bounds, safe error messages, rate limiting, and server-side token isolation so secrets never reach the browser.',
  },
  {
    id: 'auth-access',
    title: 'Authentication & Access Boundaries',
    summary:
      'Separating role-based workflows across citizen, authority, and field-officer portals while verifying authorization checks at every backend boundary.',
  },
  {
    id: 'vuln-learning',
    title: 'Vulnerability Assessment Concepts',
    summary:
      'Practicing defensive review habits, predictable-pattern modeling, and structured application security learning across academic projects.',
  },
];

export const securityWorkflow = [
  {
    step: '01',
    stage: 'Threat & Input Boundary',
    detail: 'Validate schemas, enforce strict lengths and content types, and reject malformed payloads before business logic runs.',
    practice: 'Server-side schema validation & payload caps',
  },
  {
    step: '02',
    stage: 'Auth & Role Isolation',
    detail: 'Separate public, staff, and administrative privileges with explicit session checks and zero client-exposed secrets.',
    practice: 'Role-scoped portals & server-only API keys',
  },
  {
    step: '03',
    stage: 'Entropy & Abuse Testing',
    detail: 'Evaluate credential predictability, mutation patterns, rate limits, and edge-case failure modes during development.',
    practice: 'MVS/PSI password modeling & request throttling',
  },
  {
    step: '04',
    stage: 'Hardened Delivery',
    detail: 'Ship with safe HTTP headers (nosniff, cache controls), resilient fallback states, and minimal attack surface.',
    practice: 'Safe headers, path confinement & graceful errors',
  },
];

export const interests = [
  { name: 'Technology exploration', description: 'Exploring emerging software architectures, security tooling, and developer ecosystems.' },
  { name: 'Gaming', description: 'Analyzing game worlds, interactive mechanics, and the real-time systems behind them.' },
  { name: 'Anime', description: 'Appreciating visual storytelling, character craft, cinematography, and motion.' },
  { name: 'Creative experimentation', description: 'Experimenting with 3D shape, light, spatial geometry, and interactive web canvases.' },
  { name: 'Learning new technologies', description: 'Picking up new frameworks, languages, and concepts through hands-on prototypes.' },
];
