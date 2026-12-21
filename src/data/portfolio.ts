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
  siteUrl: 'https://its-me-nb.vercel.app',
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
  stage: string;
  name: string;
  role: string;
  summary: string;
  curiosityNote: string;
  skills: Skill[];
  connectsTo: string[];
  appliedProjects: string[];
  pos: { x: number; y: number };
}

// Add a `proficiency` value to any individual skill when you want to display an indicator.
const inventory = (...names: string[]): Skill[] => names.map(name => ({ name }));
export const skillGroups: SkillGroup[] = [
  {
    id: 'programming',
    stage: '01',
    name: 'Programming Languages',
    role: 'Foundation & Logic',
    summary: 'Core languages for algorithms, low-level problem solving, and strongly typed software.',
    curiosityNote: 'A small C exercise first got me asking what a program does with its input. I still ask that question when I switch languages.',
    skills: inventory('Python', 'TypeScript', 'JavaScript', 'Java', 'C'),
    connectsTo: ['frontend', 'backend', 'ai-ml', 'cybersecurity'],
    appliedProjects: ['password', 'vaakyasign', 'brnweb'],
    pos: { x: 24, y: 21 },
  },
  {
    id: 'frontend',
    stage: '02',
    name: 'Frontend Development',
    role: 'Interactive Interfaces',
    summary: 'Component architecture, accessible interfaces, motion systems, and bilingual web apps.',
    curiosityNote: 'A prompt has to make sense in English and Malayalam before I can think about how it looks.',
    skills: inventory('React', 'Next.js', 'React Native', 'Expo', 'Tailwind CSS', 'HTML', 'CSS'),
    connectsTo: ['programming', 'backend', 'tools'],
    appliedProjects: ['brnweb', 'naam', 'bus-management', 'smart-resume'],
    pos: { x: 76, y: 21 },
  },
  {
    id: 'backend',
    stage: '03',
    name: 'Backend Development',
    role: 'APIs & Data Integrity',
    summary: 'RESTful services, geospatial schemas, role-scoped workflows, and server middleware.',
    curiosityNote: 'A report in NAAM travels from a resident to an officer. What data needs to stay with it?',
    skills: inventory('FastAPI', 'Node.js', 'Express', 'REST APIs', 'PostgreSQL', 'PostGIS', 'SQLAlchemy', 'MongoDB'),
    connectsTo: ['programming', 'frontend', 'cybersecurity', 'tools'],
    appliedProjects: ['naam', 'department-library', 'vaakyasign', 'bus-management'],
    pos: { x: 22, y: 51 },
  },
  {
    id: 'ai-ml',
    stage: '04',
    name: 'AI & Machine Learning',
    role: 'Intelligent Systems',
    summary: 'Computer vision, sign-language modeling, multilingual NLP pipelines, and 3D reconstruction.',
    curiosityNote: 'In VaakyaSign, a recognized word is only half the journey. The other half is showing someone the sign.',
    skills: inventory('Computer Vision', 'Deep Learning', 'CNN / LSTM', 'Machine Learning', 'Transformers', 'Photogrammetry'),
    connectsTo: ['programming', 'backend', 'tools'],
    appliedProjects: ['vaakyasign', 'malayalam-qa', 'smart-resume', 'pitchpulse'],
    pos: { x: 78, y: 51 },
  },
  {
    id: 'cybersecurity',
    stage: '05',
    name: 'Cybersecurity',
    role: 'Defensive Mindset',
    summary: 'Password predictability modeling, entropy math, input validation, and vulnerability concepts.',
    curiosityNote: 'What does a strength meter actually measure when two different passwords earn the same score?',
    skills: inventory(
      'Password Security',
      'Entropy Analysis',
      'Mutation Vulnerability Assessment',
      'Vulnerability Assessment',
      'Security Concepts',
    ),
    connectsTo: ['programming', 'backend'],
    appliedProjects: ['password', 'department-library', 'bus-management'],
    pos: { x: 26, y: 81 },
  },
  {
    id: 'tools',
    stage: '06',
    name: 'Tools & Technologies',
    role: 'Workflow & Spatial Craft',
    summary: 'Containerization, backend-as-a-service platforms, version control, and 3D reality capture tools.',
    curiosityNote: 'How can I make the path from a local experiment to a working demo easier to repeat?',
    skills: inventory('Docker', 'Git', 'GitHub', 'Supabase', 'Vite', 'AutoCAD', 'BIM', 'COLMAP', 'Reality Capture'),
    connectsTo: ['frontend', 'backend', 'ai-ml'],
    appliedProjects: ['brnweb', 'bus-management', 'pitchpulse'],
    pos: { x: 74, y: 81 },
  },
];

export interface ProjectCaseStudy {
  problem: string;
  idea: string;
  approach: string;
  learned: string;
  result: string;
}

export interface Project {
  id: string;
  name: string;
  displayTitle?: string;
  context?: string;
  category: string;
  filterGroup: 'web' | 'cybersecurity' | 'ai-mobile';
  description: string;
  caseStudy: ProjectCaseStudy;
  status: string;
  stack: string[];
  detailImage: { src: string; alt: string; width: number; height: number };
  sourcePreview?: { file: string; url: string; excerpt: string };
  image: { src: string; width: number; height: number; alt: string; caption: string };
  repository: string;
  demo?: string;
}

export const projects: Project[] = [
  {
    id: 'brnweb',
    name: 'BRNWEB',
    context: 'BURN · കത്തൽ',
    category: 'Creative web · English & Malayalam',
    filterGroup: 'web',
    description: 'Turn a bad day into a bilingual roast, read it aloud, or save it as an illustrated card.',
    caseStudy: {
      problem: 'A joke can land very differently when someone writes about genuine distress. Mixed English and Malayalam adds another challenge.',
      idea: 'Give visitors a playful reply in their language and route crisis-related inputs to support resources.',
      approach: 'The app screens the input first, then chooses a response from eleven mood categories. A canvas draws the share card. An optional Supabase function can generate a new line.',
      learned: 'The order of two small decisions matters here. The support check belongs before the app picks a joke, including when the optional service is offline.',
      result: 'The public BURN site and its source are available. Visitors can try the mood prompt and export a card.',
    },
    status: 'Public demo',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase'],
    detailImage: {
      src: '/projects/brnweb-detail.webp', width: 1120, height: 700,
      alt: 'A second view of the BURN bilingual web interface',
    },
    image: {
      src: '/projects/brnweb.webp', width: 1280, height: 800,
      alt: 'The English and Malayalam mood prompt on the BURN homepage',
      caption: 'BURN homepage from the public demo',
    },
    repository: 'https://github.com/MENB2004/Vishadam_Web',
    demo: 'https://brnweb.vercel.app/',
  },
  {
    id: 'vaakyasign',
    name: 'VaakyaSign',
    category: 'Accessibility · Malayalam Sign Language',
    filterGroup: 'ai-mobile',
    description: 'Explore a Malayalam phrase through a signing avatar, or send a sign video through a recognition workflow.',
    caseStudy: {
      problem: 'Written Malayalam and recorded signs call for different ways to enter and present a phrase.',
      idea: 'Give each direction its own interface, with shared vocabulary between the browser viewer and the recognition service.',
      approach: 'The React app separates text-to-animation and video-to-text routes. Three.js renders the viewer, while a Python service handles sign video and model inference.',
      learned: 'A signing viewer needs an explicit link between a recognized word and an available animation clip. The two sides can then be developed independently.',
      result: 'The public prototype includes the browser app, avatar viewer and Python backend. Its supported vocabulary depends on the available clips and model.',
    },
    status: 'Research prototype',
    stack: ['React', 'Three.js', 'FastAPI', 'PyTorch'],
    detailImage: {
      src: '/projects/vaakyasign-detail.webp', width: 1120, height: 700,
      alt: 'The video-to-text page from the VaakyaSign browser build',
    },
    image: {
      src: '/projects/vaakyasign.webp', width: 1280, height: 800,
      alt: 'VaakyaSign home screen with links to its two translation modes',
      caption: 'Home screen rendered from the repository’s browser build',
    },
    repository: 'https://github.com/MENB2004/Vaakyasign',
  },
  {
    id: 'password',
    name: 'Password Mutation Analyzer',
    category: 'Security research · Password strength',
    filterGroup: 'cybersecurity',
    description: 'A group research project comparing how three scoring methods interpret human-chosen passwords.',
    caseStudy: {
      problem: 'A password can satisfy length and character rules while retaining a familiar pattern.',
      idea: 'Compare conventional entropy estimates with a pattern-aware score and the zxcvbn estimator on the same examples.',
      approach: 'The Python analysis records the scores side by side and plots their differences. A Streamlit interface makes the comparisons easier to explore.',
      learned: 'Keeping the individual scores visible makes it possible to explain a disagreement that a single strength label would hide.',
      result: 'The public research repository includes the implementation, comparison figures and a discussion of the limits of its metrics.',
    },
    status: 'Published research code',
    stack: ['Python', 'Streamlit', 'pandas', 'zxcvbn'],
    detailImage: {
      src: '/projects/password-detail.webp', width: 1120, height: 700,
      alt: 'Held-out comparison figure from the Password Mutation research repository',
    },
    image: {
      src: '/projects/password-analysis.webp', width: 1280, height: 960,
      alt: 'Research figure comparing entropy and the Password Security Index',
      caption: 'Benchmark figure published with the research code',
    },
    repository: 'https://github.com/MENB2004/Password_mutation',
  },
  {
    id: 'bus-management',
    name: 'SchoolBus Management System',
    category: 'Mobile · School transport',
    filterGroup: 'ai-mobile',
    description: 'Routes, attendance and bus records in one app, with separate views for school staff, drivers and parents.',
    caseStudy: {
      problem: 'A driver taking attendance and a parent checking a child’s trip need different pieces of the same school transport record.',
      idea: 'Make the signed-in role determine which routes and records a person sees.',
      approach: 'Expo Router groups the admin, driver and parent screens. Supabase stores school data, and the admin layout reads the current user’s school before loading its details.',
      learned: 'A role determines the navigation, but the school identifier also matters when deciding which records a screen should request.',
      result: 'The public repository contains the Expo app and database schema. The preview pairs its official app icon with the admin layout source.',
    },
    status: 'Public source',
    stack: ['React Native', 'Expo Router', 'TypeScript', 'Supabase'],
    detailImage: {
      src: '/projects/schoolbus-detail.webp', width: 1120, height: 700,
      alt: 'The driver attendance screen source in the SchoolBus repository',
    },
    image: {
      src: '/projects/schoolbus-icon.webp', width: 160, height: 160,
      alt: 'SchoolBus app icon',
      caption: 'Official app artwork and an excerpt from the admin layout',
    },
    sourcePreview: {
      file: 'app/(admin)/_layout.tsx',
      url: 'https://github.com/MENB2004/SchoolBus-Management-System/blob/cd455e2fcfa65f19037c2b4564f0b1fd77c7742a/app/(admin)/_layout.tsx#L14-L17',
      excerpt: 'export default function AdminLayout() {\n  const { user, signOut, setOnboardingComplete } = useAuth();\n  const router = useRouter();\n  const segments = useSegments();',
    },
    repository: 'https://github.com/MENB2004/SchoolBus-Management-System',
  },
  {
    id: 'naam',
    name: 'NAAM',
    category: 'Civic technology · Kerala',
    filterGroup: 'web',
    description: 'A Malayalam-first reporting portal for neighbourhood waste and water issues, with location and follow-up in the same report.',
    caseStudy: {
      problem: 'A written complaint can describe an environmental issue while leaving its exact location unclear.',
      idea: 'Attach the place and the reporting workflow to the same record, in language residents can use.',
      approach: 'The React map captures a location. FastAPI and PostGIS support the citizen, authority and field-officer views over those reports.',
      learned: 'The map and the form need to agree on a location. Keeping that data attached to the report makes it intelligible as responsibility changes hands.',
      result: 'The bilingual interface is available as a public demo. The repository documents the portals, backend and spatial database.',
    },
    status: 'Public demo',
    stack: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'PostGIS'],
    detailImage: {
      src: '/projects/naam-detail.webp', width: 1120, height: 700,
      alt: 'The community portal entry screen in NAAM',
    },
    image: {
      src: '/projects/naam.webp', width: 1440, height: 940,
      alt: 'The Malayalam landing page of the NAAM reporting portal',
      caption: 'NAAM public reporting portal',
    },
    repository: 'https://github.com/MENB2004/Naam',
    demo: 'https://naam-duk.vercel.app',
  },
  {
    id: 'smart-resume',
    name: 'Smart Resume AI',
    category: 'Mobile · Career tools',
    filterGroup: 'ai-mobile',
    description: 'Build a résumé, compare its wording with a job description and export a PDF from a shared profile.',
    caseStudy: {
      problem: 'Tailoring a résumé often means re-entering the same education and work history in a new format.',
      idea: 'Keep the applicant’s information structured so the builder, feedback view and PDF can reuse it.',
      approach: 'React Native forms collect the profile. Supabase stores it, Gemini supplies feedback, and Expo Print renders the résumé for export.',
      learned: 'Separating the résumé data from the print layout lets a profile feed both the editing screen and the exported document.',
      result: 'The source includes the builder, job-description matching and PDF export. The preview shows the navigation shared by its web and mobile interfaces.',
    },
    status: 'Public source',
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'Gemini'],
    detailImage: {
      src: '/projects/resume-detail.webp', width: 1120, height: 700,
      alt: 'The résumé builder screen source in the Smart Resume AI repository',
    },
    image: {
      src: '/projects/resume-icon.webp', width: 160, height: 160,
      alt: 'Smart Resume AI app icon',
      caption: 'Official app artwork and an excerpt from the résumé builder route',
    },
    sourcePreview: {
      file: 'src/navigation/AppNavigator.tsx',
      url: 'https://github.com/MENB2004/Smart-Resume-AI/blob/c7011aadd53c032c0a38331b5f4ef9956274a62e/src/navigation/AppNavigator.tsx#L70-L73',
      excerpt: '<Stack.Screen\n  name="ResumeBuilder"\n  component={useSidebar ? WebResumeBuilder : ResumeBuilder}\n/>',
    },
    repository: 'https://github.com/MENB2004/Smart-Resume-AI',
  },
  {
    id: 'pitchpulse',
    name: 'PitchPulse AI',
    category: 'Sports analytics · Football',
    filterGroup: 'ai-mobile',
    description: 'A football dashboard for fixtures, squad charts and experiments with tactical formations.',
    caseStudy: {
      problem: 'A fixture list shows who plays next but gives little context about the teams or their tactics.',
      idea: 'Bring the schedule, team comparisons and a configurable forecast into a single match view.',
      approach: 'The React frontend uses Recharts for squad comparisons. The repository separates its match API and example data from the forecasting service.',
      learned: 'Showing the upcoming fixture and the inputs to a simulation separately makes it easier to tell which numbers describe a match and which describe a scenario.',
      result: 'The public dashboard and source are available, including example match data and the forecast interface.',
    },
    status: 'Public demo',
    stack: ['React', 'Vite', 'Recharts', 'Express'],
    detailImage: {
      src: '/projects/pitchpulse-detail.webp', width: 1120, height: 700,
      alt: 'A second view of the PitchPulse football dashboard',
    },
    image: {
      src: '/projects/pitchpulse.webp', width: 1280, height: 800,
      alt: 'PitchPulse football dashboard from the public demo',
      caption: 'PitchPulse public dashboard',
    },
    repository: 'https://github.com/MENB2004/PitchPulse_AI',
    demo: 'https://pitch-pulse-ai-rho.vercel.app',
  },
  {
    id: 'department-library',
    name: 'Department Library',
    category: 'Full stack · Library circulation',
    filterGroup: 'web',
    description: 'A Computer Science department library portal for finding books and tracking loans, returns and fines.',
    caseStudy: {
      problem: 'A book appearing in a catalogue does not tell a student whether a copy is currently on loan.',
      idea: 'Keep the catalogue and the lending history together, with different actions for students and staff.',
      approach: 'A React client talks to an Express API backed by MongoDB. The project uses role-specific access and records borrowing and return dates for circulation.',
      learned: 'Availability changes with each loan. The catalogue and the circulation record need to describe the same copy consistently.',
      result: 'The public demo opens at the library portal. The repository includes the client, API and documented borrowing policy.',
    },
    status: 'Public demo',
    stack: ['React', 'Bootstrap', 'Express', 'MongoDB'],
    detailImage: {
      src: '/projects/department-library-detail.webp', width: 600, height: 740,
      alt: 'The Department Library portal at a narrower screen width',
    },
    image: {
      src: '/projects/department-library.webp', width: 1280, height: 800,
      alt: 'Entry screen of the Department Library portal',
      caption: 'Department Library public portal',
    },
    repository: 'https://github.com/MENB2004/Department_Library',
    demo: 'https://department-library.vercel.app',
  },
  {
    id: 'malayalam-qa',
    name: 'Malayalam Q&A',
    category: 'Language tools · Document search',
    filterGroup: 'ai-mobile',
    description: 'Ask questions about Malayalam documents and inspect retrieved text, extracted answers and a knowledge graph.',
    caseStudy: {
      problem: 'Finding the passage behind an answer is difficult in a long PDF, especially when the pages are scans.',
      idea: 'Put document retrieval and extractive answers side by side, with a graph for exploring the context.',
      approach: 'The Flask project combines text extraction and OCR with embeddings, FAISS search and a transformer model. Its browser template exposes separate answer panels.',
      learned: 'A retrieved passage and a short extracted answer help answer different questions about the same document. Showing both leaves the context available for inspection.',
      result: 'The source includes the Python pipeline and the browser template shown in this preview.',
    },
    status: 'Research prototype',
    stack: ['Python', 'Flask', 'Transformers', 'FAISS', 'NetworkX'],
    detailImage: {
      src: '/projects/malayalam-qa-detail.webp', width: 960, height: 600,
      alt: 'Graph and follow-up controls from the Malayalam Q&A browser template',
    },
    image: {
      src: '/projects/malayalam-qa.webp', width: 1100, height: 650,
      alt: 'Document upload and graph controls in the Malayalam Q&A web interface',
      caption: 'Web interface rendered from the repository’s Flask template',
    },
    repository: 'https://github.com/MENB2004/Malayalam_Q-A-',
  },
];

export interface Experience {
  title: string;
  kind: string;
  category: 'experience' | 'achievement' | 'certification';
  organization?: string;
  date?: string;
  description?: string;
  highlights?: string[];
}

export const experience: Experience[] = [
  {
    kind: 'Achievement',
    category: 'achievement',
    title: 'Presented Video Transcript Summarizer at ICST 2025',
    organization: 'International Conference on Science and Technology',
    date: '2025',
    description:
      'Presented a web application built to extract and summarize transcripts from YouTube and uploaded videos.',
    highlights: ['Conference Presentation', 'Video Summarization', 'Web Application'],
  },
  {
    kind: 'Training',
    category: 'experience',
    title: 'Training in Cyber Security',
    organization: 'Corizo',
    date: 'Aug 2024 – Sep 2024',
    description: 'Gained hands-on knowledge of threat analysis and secure coding practices.',
    highlights: ['Threat Analysis', 'Secure Coding'],
  },
  {
    kind: 'Internship',
    category: 'experience',
    title: 'Cyber Security & Ethical Hacking Internship',
    organization: 'Techbyheart',
    date: 'June 2024',
    description:
      'Learned penetration testing, network security fundamentals, and applied tools for vulnerability scanning.',
    highlights: ['Penetration Testing', 'Network Security', 'Vulnerability Scanning'],
  },
  {
    kind: 'Internship',
    category: 'experience',
    title: 'Full-stack development internship',
    description: 'Applied frontend and backend web development practices to build structured application features.',
    highlights: ['Frontend', 'Backend', 'Web Engineering'],
  },
  {
    kind: 'Development program',
    category: 'experience',
    title: 'Student Development Program in Full Stack Web Development with AI Tools',
    description: 'Explored end-to-end web development workflows paired with modern AI-assisted developer tooling.',
    highlights: ['Full-Stack Web', 'AI Developer Tools'],
  },
  {
    kind: 'Certification',
    category: 'certification',
    title: 'Problem Solving through Programming in C',
    organization: 'NPTEL',
    description: 'Completed foundational algorithmic problem solving and structured programming coursework in C.',
    highlights: ['C Programming', 'Algorithms'],
  },
];

export interface Workshop {
  title: string;
  organization: string;
  date: string;
}

export const workshops: Workshop[] = [
  {
    title: 'Introduction to Retrieval-Augmented Generation',
    organization: 'IEEE SB SBCE',
    date: 'January 2025',
  },
  {
    title: 'Fly High Workshop',
    organization: 'TKM College of Engineering',
    date: 'April 2023',
  },
  {
    title: 'Flutter App Development Workshop',
    organization: 'NIT Calicut',
    date: 'March 2023',
  },
  {
    title: 'Python Programming Workshop',
    organization: 'NIT Calicut',
    date: 'March 2023',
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
    course: 'Computer Science and Engineering',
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
