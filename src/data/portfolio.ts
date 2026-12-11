export const navigation = ['About', 'Skills', 'Projects', 'Experience', 'Contact'] as const;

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
    "Hello! I'm Nived, a technology enthusiast and developer interested in building meaningful digital solutions.",
    'I enjoy exploring software development, cybersecurity, artificial intelligence and emerging technologies.',
    'From developing full-stack applications to experimenting with computer vision, machine learning and engineering technologies, I enjoy turning ideas into functional solutions.',
    'I believe in continuous learning, practical experimentation and building technology that makes a difference.',
  ],
  email: 'nb2004416@gmail.com',
  github: 'https://github.com/MENB2004',
  linkedin: 'https://www.linkedin.com/in/nived-b-9bb47b27b',
  instagram: 'https://www.instagram.com/__mr__nb__2k4__',
  resumePdf: '/resume/Nived_B_Resume.pdf',
  contactEndpoint: '/api/contact',
  siteUrl: '',
};

export interface Skill {
  name: string;
  proficiency?: string;
}

interface SkillGroup {
  name: string;
  skills: Skill[];
}

// Add a proficiency to any individual item when a label is useful.
const inventory = (...names: string[]): Skill[] => names.map(name => ({ name }));
export const skillGroups: SkillGroup[] = [
  { name: 'Programming', skills: inventory('Python', 'Java', 'C', 'JavaScript', 'TypeScript') },
  { name: 'Frontend Development', skills: inventory('React', 'Next.js', 'HTML', 'CSS', 'Tailwind CSS') },
  { name: 'Backend Development', skills: inventory('FastAPI', 'Node.js', 'REST APIs', 'SQLAlchemy') },
  { name: 'Database & Infrastructure', skills: inventory('PostgreSQL', 'PostGIS', 'Docker', 'Git', 'GitHub') },
  { name: 'AI & Machine Learning', skills: inventory('Computer Vision', 'CNN / LSTM', 'Deep Learning', 'Machine Learning', 'Photogrammetry') },
  { name: 'Cybersecurity', skills: inventory('Password Security', 'Entropy Analysis', 'Vulnerability Assessment', 'Security Concepts') },
  { name: 'Engineering & Visualization', skills: inventory('AutoCAD', 'BIM', 'Reality Capture', 'COLMAP') },
];

export interface Project {
  id: string;
  name: string;
  category: string;
  description: string;
  status: string;
  stack: string[];
  details: string[];
  image?: { src: string; width: number; height: number; alt: string; caption: string };
  repository?: string;
  demo?: string;
}

export const projects: Project[] = [
  {
    id: 'naam', name: 'NAAM', category: 'Community technology / Environmental monitoring',
    description: 'A Malayalam-first platform connecting local residents with authorities to report waste and water pollution.',
    status: 'Public demo', stack: ['React', 'FastAPI', 'PostgreSQL', 'PostGIS'],
    details: [
      'Residents can submit a report with its location and photographic evidence. The bilingual interface supports Malayalam and English.',
      'Citizen, authority and field-officer portals follow an issue from reporting through assignment and resolution. PostGIS stores the geographic points behind the reports.',
    ],
    image: { src: '/projects/naam.webp', width: 1440, height: 940, alt: 'The Malayalam landing page and environmental dashboard preview in NAAM', caption: 'Public reporting portal' },
    repository: 'https://github.com/MENB2004/Naam', demo: 'https://naam-duk.vercel.app',
  },
  {
    id: 'vaakyasign', name: 'VaakyaSign', category: 'AI / Accessibility',
    description: 'A bidirectional Malayalam Sign Language project exploring how video, text and a signing avatar can support conversation.',
    status: 'Research prototype', stack: ['React', 'Three.js', 'Python', 'FastAPI', 'Deep Learning'],
    details: [
      'The video-to-text path processes sign videos through a word-level recognition model and maps predicted glosses to text. Recognition depends on the available model and vocabulary.',
      'The reverse path maps text to known glosses and animation clips for the avatar viewer. Open-ended text-to-sign translation is a research goal.',
    ],
    repository: 'https://github.com/MENB2004/Vaakyasign',
  },
  {
    id: 'password', name: 'Password Mutation Analyzer', category: 'Cybersecurity / Password research',
    description: 'A Python research tool for comparing password entropy with the predictability of common password changes.',
    status: 'Research implementation', stack: ['Python', 'Streamlit'],
    details: [
      'The Streamlit application presents entropy estimates alongside the Mutation Vulnerability Score (MVS).',
      'The predictability-adjusted score is called the Password Security Index (PSI) in the implementation. The published benchmark figures compare PSI with conventional estimates.',
    ],
    image: { src: '/projects/password-analysis.webp', width: 1280, height: 960, alt: 'Project benchmark figure comparing entropy and the Password Security Index', caption: 'Published benchmark figure' },
    repository: 'https://github.com/MENB2004/Password_mutation',
  },
  {
    id: 'realitybim', name: 'RealityBIM', category: 'Engineering technology / 3D reconstruction',
    description: 'A Scan-to-BIM study exploring how smartphone photographs can support reconstruction and building information modelling.',
    status: 'Prototype', stack: ['COLMAP', 'Photogrammetry', 'AutoCAD', 'BIM'],
    details: [
      'The workflow under study starts with overlapping photographs, reconstructs camera positions and a point cloud, then uses that geometry as a reference for modelling.',
      'The current interface includes a workspace and a pavilion reference viewer with point-cloud and solid-model views. The viewer illustrates the transition from captured geometry to a model.',
    ],
    image: { src: '/projects/realitybim.webp', width: 1440, height: 900, alt: 'RealityBIM workspace sign-in screen showing the pavilion point-cloud reference viewer', caption: 'Pavilion reference viewer' },
  },
  {
    id: 'aquaguard', name: 'AquaGuard', category: 'Environmental technology / Community',
    description: 'A community-oriented initiative addressing polluted water affecting local families.',
    status: 'Community initiative', stack: [],
    details: ['The project focuses on the people affected by local water pollution and the practical problem of access to clean water. Its scope is grounded in that community need.'],
  },
];

interface Experience {
  title: string;
  kind: string;
  organization?: string;
  date?: string;
}

export const experience: Experience[] = [
  { kind: 'Internship', title: 'Full-stack development internship' },
  { kind: 'Development program', title: 'Student Development Program in Full Stack Web Development with AI Tools' },
  { kind: 'Certification', title: 'Problem Solving through Programming in C', organization: 'NPTEL' },
];

export interface Education {
  qualification: string;
  institution: string;
  course: string;
  startYear?: string;
  graduationYear: string;
  expectedGraduation?: boolean;
}

export const education: Education[] = [
  {
    qualification: 'M.Tech',
    institution: 'Digital University Kerala',
    course: 'Cybersecurity',
    startYear: '2026',
    graduationYear: '2028',
    expectedGraduation: true,
  },
  {
    qualification: 'B.Tech',
    institution: 'Sree Buddha College of Engineering',
    course: 'Computer Science',
    startYear: '2022',
    graduationYear: '2026',
  },
];

export const interests = [
  { name: 'Gaming', description: 'Game worlds, mechanics and the systems behind them.' },
  { name: 'Anime', description: 'Visual storytelling, character design and motion.' },
  { name: '3D experimentation', description: 'Exploring shape, light and space through digital models.' },
  { name: 'Technology exploration', description: 'Learning new tools by building small experiments.' },
];
