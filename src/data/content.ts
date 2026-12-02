/**
 * Everything editable lives here: words, links, numbers.
 * Media is in /public/assets. Generated data (GitHub history, the exported
 * authorship model, the LoreMind corpus) is in ./generated.
 */

/** Prefix public assets with the deploy base (GitHub Pages serves under /portfolio/). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const identity = {
  first: 'Suhas',
  rest: 'Srivathsasa Y',
  /** What the Y stands for; it is printed in full on the certificates. */
  surname: 'Yaddanapudi',
  role: 'AI engineering student',
  statement: 'I build machine-learning systems, then measure them honestly.',
  focus: ['Retrieval', 'Simulators', 'Evaluation'],
  school: 'Manipal Institute of Technology, Bengaluru',
  degree: 'B.Tech, Computer Science (Artificial Intelligence)',
  coords: '12.97° N  77.59° E',
  city: 'Bengaluru, India',
  portrait: asset('assets/portrait.jpg'),
};

/** The three numbers on the title plate. Each one links to where it comes from. */
export const proof = [
  { value: '$550K', label: 'AI licence savings surfaced', source: 'Persistent Systems', to: '#/experience' },
  { value: '96.9%', label: 'of phishing settled without an LLM', source: 'PhishSentinel · F1 0.983', to: '#/projects/phishsentinel' },
  { value: '76%', label: 'code authorship from style alone', source: 'CodePattern · chance 20%', to: '#/projects/codepattern' },
];

export const about = {
  lead: 'AI engineering student working on retrieval systems, simulation and rigorous evaluation.',
  paragraphs: [
    'I choose projects slightly beyond my current ability, measure them carefully, and publish the result even when the baseline wins.',
    'Summer 2026: AI cost governance at Persistent Systems. Summer 2025: enterprise networking at Tyax, Colombo.',
    'Outside engineering, I draw: portraits and illustration.',
  ],
  photo: asset('assets/about.jpg'),
  photoCaption: 'New York, winter',
  rabbitHoles: ['Retrieval-augmented generation', 'Multi-agent systems', 'Honest evaluation', 'AI cost governance', 'Simulators'],
};

export const education = [
  {
    school: 'Manipal Institute of Technology',
    place: 'Bengaluru',
    what: 'B.Tech, Computer Science (Artificial Intelligence)',
    when: 'Jul 2023 — present',
  },
  {
    school: 'Delhi Public School Bangalore East',
    place: 'Bengaluru',
    what: 'Grade XII, CBSE',
    when: 'Jun 2021 — Mar 2023',
  },
  {
    school: 'Ryan International School',
    place: 'Bengaluru',
    what: 'Grade X, ICSE',
    when: 'Sep 2018 — Feb 2021',
  },
];

export interface Job {
  id: string;
  company: string;
  role: string;
  team?: string;
  period: string;
  location: string;
  logo: string;
  website: string;
  figures: { value: string; label: string }[];
  bullets: string[];
  stack: string[];
}

export const experience: Job[] = [
  {
    id: 'persistent',
    company: 'Persistent Systems',
    role: 'Intern, AI Cost Governance',
    team: 'CIO Organization',
    period: 'Jun 2026 — Sep 2026',
    location: 'Bengaluru, India',
    logo: asset('assets/logos/persistent.png'),
    website: 'https://www.persistent.com',
    figures: [
      { value: '$1.8M+', label: 'of AI spend made visible' },
      { value: '$550K', label: 'in savings surfaced' },
      { value: '18+', label: 'AI tools tracked' },
      { value: '78,547', label: 'finance rows reconciled' },
    ],
    bullets: [
      'Built the AI Cost Governance Dashboard in Power BI: Copilot Studio, GitHub Copilot, Claude, OpenAI and more.',
      'Surfaced $550K of unallocated licence cost through OU, BU and DU drill-downs.',
      'Replaced an inconsistent Excel report with a PostgreSQL star schema and an idempotent pandas loader.',
    ],
    stack: ['Power BI', 'Power Query', 'PostgreSQL', 'Python', 'pandas'],
  },
  {
    id: 'tyax',
    company: 'Tyax (Pvt) Ltd',
    role: 'Intern, Computer Networking & AI-Based Surveillance',
    period: 'Jun 2025 — Jul 2025',
    location: 'Colombo, Sri Lanka',
    logo: asset('assets/logos/tyax.png'),
    website: 'https://www.tyaxinc.com',
    figures: [
      { value: '1 month', label: 'on site in Colombo' },
      { value: 'IP · Wi-Fi', label: 'and structured cabling' },
    ],
    bullets: [
      'Configured and monitored enterprise networks: VLANs, security protocols, live dashboards.',
      'Tested AI surveillance and analytics deployments; documented findings for senior engineers.',
    ],
    stack: ['VLANs', 'Network security', 'Monitoring', 'Computer vision'],
  },
];

/* ------------------------------------------------------------------ */
/*  Skills. `used` points at project ids, job ids or certificate ids,  */
/*  so every skill on the page can show its receipts.                  */
/* ------------------------------------------------------------------ */

export interface Skill {
  name: string;
  used: string[];
  note?: string;
}

export const skills: { group: string; items: Skill[] }[] = [
  {
    group: 'Languages',
    items: [
      { name: 'Python', used: ['loremind', 'phishsentinel', 'apex', 'codepattern', 'dna', 'coldchain', 'persistent'] },
      { name: 'Java', used: [], note: 'Certified: Java & OOP, University of Pennsylvania' },
      { name: 'C', used: [], note: 'Coursework' },
      { name: 'JavaScript', used: ['loremind', 'codepattern', 'gauri'] },
      { name: 'TypeScript', used: ['blroad'], note: 'Also this site' },
      { name: 'HTML', used: ['loremind', 'codepattern', 'gauri'] },
      { name: 'CSS', used: ['loremind', 'codepattern', 'gauri', 'blroad'] },
    ],
  },
  {
    group: 'ML & retrieval',
    items: [
      { name: 'Scikit-learn', used: ['codepattern', 'phishsentinel', 'dna'] },
      { name: 'PyTorch', used: ['apex', 'phishsentinel'] },
      { name: 'Reinforcement learning', used: ['apex'], note: 'PPO, behaviour cloning, MCTS, exact DP' },
      { name: 'NumPy', used: ['apex', 'codepattern', 'dna'] },
      { name: 'Pandas', used: ['persistent', 'dna'] },
      { name: 'Sentence Transformers', used: ['loremind', 'phishsentinel'] },
      { name: 'BM25', used: ['loremind'] },
      { name: 'CrossEncoder', used: ['loremind'] },
      { name: 'LangGraph', used: ['phishsentinel'] },
      { name: 'Claude API', used: ['blroad'], note: 'Structured outputs, prompt caching, multi-agent' },
      { name: 'MCP', used: ['phishsentinel'] },
    ],
  },
  {
    group: 'Backend & data',
    items: [
      { name: 'FastAPI', used: ['loremind', 'codepattern'] },
      { name: 'REST APIs', used: ['loremind', 'codepattern', 'blroad'] },
      { name: 'Qdrant', used: ['loremind'] },
      { name: 'PostgreSQL', used: ['persistent'] },
      { name: 'MySQL', used: [], note: 'Satellite-collision prediction project' },
      { name: 'RDF · SPARQL', used: ['coldchain'] },
    ],
  },
  {
    group: 'Tools & platforms',
    items: [
      { name: 'Git', used: ['loremind', 'phishsentinel', 'apex', 'codepattern', 'blroad', 'dna', 'coldchain', 'gauri'] },
      { name: 'Docker', used: ['loremind'] },
      { name: 'Power BI', used: ['persistent'] },
      { name: 'Power Query', used: ['persistent'] },
      { name: 'React', used: ['blroad'], note: 'Also this site' },
    ],
  },
  {
    group: 'Concepts',
    items: [
      { name: 'RAG pipelines', used: ['loremind', 'phishsentinel'] },
      { name: 'Evaluation & uncertainty', used: ['loremind', 'phishsentinel', 'codepattern', 'dna', 'coldchain'], note: 'Benchmarks, LLM-as-judge, conformal risk control, simulation-based inference' },
      { name: 'NLP', used: ['loremind', 'phishsentinel', 'codepattern'] },
      { name: 'Computer vision', used: ['tyax'] },
      { name: 'Data structures & algorithms', used: ['apex'], note: 'Certified: UIUC, Meta' },
      { name: 'Object-oriented programming', used: [], note: 'Certified: University of Pennsylvania' },
      { name: 'Networking', used: ['tyax'], note: 'Certified: Cisco Networking Academy' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Certificates                                                       */
/* ------------------------------------------------------------------ */

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  via: string;
  date: string;
  image: string;
  verify?: string;
}

export const certificates: Certificate[] = [
  {
    id: 'ibm-ml',
    title: 'Machine Learning for Data Science Projects',
    issuer: 'IBM SkillsBuild',
    via: 'Credly',
    date: 'Apr 2026',
    image: asset('assets/certs/ibm-ml-data-science.webp'),
    verify: 'https://www.credly.com/badges/c5440554-81aa-48a2-b1e3-41c0ac00e059',
  },
  {
    id: 'sklearn',
    title: 'Scikit-Learn for Machine Learning Classification Problems',
    issuer: 'Coursera Project Network',
    via: 'Coursera',
    date: 'Aug 2025',
    image: asset('assets/certs/sklearn-classification.webp'),
    verify: 'https://coursera.org/verify/UE3DTB5Y6YXG',
  },
  {
    id: 'cisco',
    title: 'Networking Basics',
    issuer: 'Cisco Networking Academy',
    via: 'Verified badge',
    date: 'Jul 2025',
    image: asset('assets/certs/cisco-networking-basics.webp'),
  },
  {
    id: 'meta',
    title: 'Coding Interview Preparation',
    issuer: 'Meta',
    via: 'Coursera',
    date: 'Apr 2025',
    image: asset('assets/certs/coding-interview-prep.webp'),
    verify: 'https://coursera.org/verify/Z8LM0HBMPIUB',
  },
  {
    id: 'uiuc',
    title: 'Ordered Data Structures',
    issuer: 'University of Illinois Urbana-Champaign',
    via: 'Coursera',
    date: 'Oct 2024',
    image: asset('assets/certs/ordered-data-structures.webp'),
    verify: 'https://coursera.org/verify/JYZY65B7D9ZA',
  },
  {
    id: 'penn',
    title: 'Introduction to Java and Object-Oriented Programming',
    issuer: 'University of Pennsylvania',
    via: 'Coursera',
    date: 'Oct 2024',
    image: asset('assets/certs/java-oop.webp'),
    verify: 'https://coursera.org/verify/2GASVWN2P2SF',
  },
  {
    id: 'uab',
    title: 'Digital Systems: From Logic Gates to Processors',
    issuer: 'Universitat Autònoma de Barcelona',
    via: 'Coursera',
    date: 'Oct 2024',
    image: asset('assets/certs/digital-systems.webp'),
    verify: 'https://coursera.org/verify/XP2Q0O4ZNT2K',
  },
];

/* ------------------------------------------------------------------ */
/*  Artwork                                                            */
/* ------------------------------------------------------------------ */

export interface Artwork {
  src: string;
  title: string;
  medium: string;
  width: number;
  height: number;
}

export const artworkIntro = 'Illustration and portrait work, on paper and digital.';

export const artworks: Artwork[] = [
  { src: asset('assets/artwork/art-5.jpg'), title: 'Swordswoman', medium: 'On paper', width: 1206, height: 1882 },
  { src: asset('assets/artwork/art-2.jpg'), title: 'Eren', medium: 'Digital', width: 1206, height: 886 },
  { src: asset('assets/artwork/art-9.jpg'), title: 'Yuta', medium: 'On paper', width: 1206, height: 1846 },
  { src: asset('assets/artwork/art-4.jpg'), title: 'Goddess Study', medium: 'On paper', width: 1149, height: 1999 },
  { src: asset('assets/artwork/art-3.jpg'), title: 'Tanjiro', medium: 'Digital', width: 1206, height: 898 },
  { src: asset('assets/artwork/art-1.jpg'), title: 'Starlit Bears', medium: 'On paper', width: 1125, height: 2000 },
  { src: asset('assets/artwork/art-7.jpg'), title: 'Spider-Man 2099', medium: 'On paper', width: 1206, height: 1705 },
  { src: asset('assets/artwork/art-6.jpg'), title: 'Sukuna', medium: 'On paper', width: 1151, height: 1999 },
  { src: asset('assets/artwork/art-8.jpg'), title: 'The Creature', medium: 'On paper', width: 1206, height: 1642 },
];

/* ------------------------------------------------------------------ */
/*  Contact                                                            */
/* ------------------------------------------------------------------ */

export const contact = {
  email: 'ys.suhas29@gmail.com',
  phone: '+91 80734 18549',
  phoneHref: 'tel:+918073418549',
  github: 'https://github.com/Suhas29wasnotavailable',
  githubHandle: 'Suhas29wasnotavailable',
  linkedin: 'https://www.linkedin.com/in/suhassrivathsasay',
  linkedinHandle: 'in/suhassrivathsasay',
  resume: asset('assets/resume.pdf'),
  blurb: 'Internships, projects and conversations about AI systems.',
};
