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
  featuredRepos: [
    'Vishadam_Web',
    'Vaakyasign',
    'Password_mutation',
    'SchoolBus-Management-System',
    'Naam',
    'Smart-Resume-AI',
    'PitchPulse_AI',
    'Department_Library',
    'Malayalam_Q-A-',
  ],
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
  displayTitle?: string;
  context?: string;
  category: string;
  filterGroup: 'web' | 'cybersecurity' | 'ai-mobile';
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
    id: 'brnweb',
    name: 'BRNWEB',
    displayTitle: 'BURN — കത്തൽ',
    context: 'Built for JustBuild',
    category: 'Creative web / Bilingual interactive platform',
    filterGroup: 'web',
    description:
      'A fun, satirical bilingual (English & Malayalam) web experience built for JustBuild that classifies mood input to generate custom roasts, voice-overs, and shareable Victim Cards with crisis safety filtering.',
    problemStatement:
      'Satirical humor applications need to handle mixed English and Malayalam text fluidly while preventing harmful or insensitive responses to genuine crisis input.',
    solution:
      'Built a React and TypeScript web platform featuring language/keyword detection across 11 mood buckets, a crisis-first safety filter routing sensitive prompts to helpline resources, canvas-rendered PNG share cards, Web Speech/TTS voice playback, and Supabase Edge Functions.',
    contribution:
      'Designed and implemented the interactive React frontend, bilingual bucket-classification engine, safety guardrails, Victim Card canvas generator, and Supabase backend workflows for JustBuild.',
    status: 'Live on Vercel',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase'],
    details: [
      'Runs crisis keyword screening before any roast generation so self-harm or distress messages receive support and Indian helpline numbers instead of satire.',
      'Includes shareable /roast/:id links with Open Graph previews, live community feed, leaderboard, roast battle mode, and Google voice-over playback for English and Malayalam.',
    ],
    repository: 'https://github.com/MENB2004/Vishadam_Web',
    demo: 'https://brnweb.vercel.app/',
  },
  {
    id: 'vaakyasign',
    name: 'VaakyaSign',
    category: 'AI / Accessibility',
    filterGroup: 'ai-mobile',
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
    id: 'bus-management',
    name: 'Bus Management System',
    category: 'Mobile & web platform / School transport',
    filterGroup: 'ai-mobile',
    description:
      'A multi-role school transport management application built with React Native, Expo Router, and Supabase across dedicated Admin, Driver, and Parent workflows.',
    problemStatement:
      'Coordinating school bus fleets, route assignments, daily student attendance, and parent fee tracking across administrators, drivers, and families requires reliable role-scoped access.',
    solution:
      'Built a cross-platform Expo Router application with role-based route protection, Supabase database schemas and onboarding edge functions, driver attendance logging, parent portals, analytics charts, PDF reports, and EAS build profiles.',
    contribution:
      'Implemented the Expo Router multi-role navigation and RouteGuard access controls, Admin/Driver/Parent dashboards, Supabase SQL schema migrations, PDF report utilities, and EAS deployment configuration.',
    status: 'Verified repository',
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'EAS'],
    details: [
      'Separates protected route groups for (admin), (driver), (parent), and (auth) with forced first-login password updates and school registration workflows.',
      'Supports bus, driver, route, student, and parent management, analytics charts, audit logs, notification panels, and printable PDF reports.',
    ],
    repository: 'https://github.com/MENB2004/SchoolBus-Management-System',
  },
  {
    id: 'naam',
    name: 'NAAM',
    category: 'Community technology / Environmental monitoring',
    filterGroup: 'web',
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
    id: 'smart-resume',
    name: 'Smart Resume AI',
    category: 'Mobile app / AI career tools',
    filterGroup: 'ai-mobile',
    description:
      'A cross-platform React Native & Expo resume builder powered by Google Gemini AI for real-time ATS scoring, keyword gap detection, job description matching, and formatted PDF export.',
    problemStatement:
      'Job seekers often struggle to structure ATS-compliant resumes cleanly and measure how closely their profile aligns with a specific job description.',
    solution:
      'Built an Expo mobile app with Fresher and Experienced workflows, React Hook Form + Zod validation, Supabase authentication, Gemini AI ATS analysis, and expo-print PDF export.',
    contribution:
      'Implemented the light and OLED-black Expo UI, form schema validation, Gemini AI ATS scoring & job-matcher workflow, and printable serif PDF export pipeline.',
    status: 'Verified repository',
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'Gemini AI'],
    details: [
      'Switches between tailored Fresher (Education & Projects) and Experienced (Work History) layouts with React Hook Form and Zod validation.',
      'Integrates Google Gemini API for ATS compatibility scores, missing keyword feedback, and job-description matching alongside Supabase persistence.',
    ],
    repository: 'https://github.com/MENB2004/Smart-Resume-AI',
  },
  {
    id: 'pitchpulse',
    name: 'PitchPulse AI',
    category: 'Web analytics / AI tactical forecaster',
    filterGroup: 'ai-mobile',
    description:
      'A real-time FIFA World Cup analytics dashboard featuring 48-hour fixture tracking, match telemetry (xG, possession, shots), Recharts squad visualizations, and tactical forecasting.',
    problemStatement:
      'Following live fixtures, comparing team performance statistics, and exploring pre-match tactical scenarios usually requires piecing together disconnected feeds.',
    solution:
      'Built a React + Vite interactive analytics platform powered by Supabase, Recharts telemetry charts, Framer Motion transitions, and a tactical forecast module.',
    contribution:
      'Created the live schedule & match telemetry tracker, interactive Recharts visualization panels, Supabase backend integration, and responsive dark dashboard layout.',
    status: 'Live on Vercel',
    stack: ['React', 'Vite', 'Supabase', 'Recharts', 'Framer Motion'],
    details: [
      'Tracks rolling 48-hour ongoing, completed, and upcoming fixtures with expected goals (xG), possession, shots, and pass accuracy views.',
      'Combines Supabase data storage with Recharts visualizations and smooth Framer Motion transitions.',
    ],
    repository: 'https://github.com/MENB2004/PitchPulse_AI',
    demo: 'https://pitch-pulse-ai-rho.vercel.app',
  },
  {
    id: 'department-library',
    name: 'Department Library',
    category: 'Full-stack web / Academic management',
    filterGroup: 'web',
    description:
      'A full-stack MERN management platform built for the Computer Science department to catalog academic books, track borrowing circulations, and maintain circulation history.',
    problemStatement:
      'Departmental libraries relying on manual registers lack searchable catalogs, real-time issue/return visibility, and authenticated circulation records.',
    solution:
      'Developed a separated React + Bootstrap frontend and Express + MongoDB REST API backend using JWT authentication and bcrypt credential hashing.',
    contribution:
      'Implemented the Express/Mongoose REST API, JWT role-based routes, book inventory & circulation tracking, and responsive React portal.',
    status: 'Live on Vercel',
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT'],
    details: [
      'Provides separated backend (Express + Mongoose + JWT + bcryptjs) and frontend (React + React Router + Bootstrap) services.',
      'Manages Computer Science department book inventories, student circulations, and historical borrowing logs.',
    ],
    repository: 'https://github.com/MENB2004/Department_Library',
    demo: 'https://department-library.vercel.app',
  },
  {
    id: 'malayalam-qa',
    name: 'Malayalam Q&A',
    category: 'NLP / Knowledge graph QA',
    filterGroup: 'ai-mobile',
    description:
      'A Malayalam-language question answering system combining PDF and image OCR ingestion, NetworkX knowledge graphs, FAISS dense retrieval, and XLM-RoBERTa span extraction.',
    problemStatement:
      'Extracting accurate answers from unstructured Malayalam documents and scanned PDFs requires native-script OCR alongside multilingual semantic retrieval.',
    solution:
      'Built a Python/Flask application pairing Tesseract OCR and PyPDF2 extraction with multilingual-e5-base FAISS indexing, NetworkX knowledge graphs, and xlm-roberta-base-squad2 QA.',
    contribution:
      'Developed the Flask QA pipeline, Tesseract/PyPDF2 document processor, NetworkX entity-relation graph workflow, and dual-model inference comparison.',
    status: 'Verified repository',
    stack: ['Python', 'Flask', 'PyTorch', 'Transformers', 'FAISS'],
    details: [
      'Ingests uploaded documents and scanned PDFs via PyPDF2, pdf2image, OpenCV, and pytesseract before building NetworkX knowledge graphs.',
      'Compares semantic retrieval outputs from multilingual-e5-base indexed in FAISS and extractive QA from xlm-roberta-base-squad2.',
    ],
    repository: 'https://github.com/MENB2004/Malayalam_Q-A-',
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
