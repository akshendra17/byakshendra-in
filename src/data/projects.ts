export const ROOT_DOMAIN = 'byakshendra.in';
export const SITE_URL = `https://${ROOT_DOMAIN}`;

export type ProjectStatus = 'live' | 'soon';

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  subdomain: string;
  status: ProjectStatus;
  featured?: boolean;
  accent: string;
}

export interface CaseStudy {
  slug: string;
  title: string;
  subtitle: string;
  role: string;
  challenge: string;
  solution: string;
  stack: string[];
  records: { label: string; value: string }[];
  features: { title: string; body: string }[];
  image: { src: string; alt: string; width: number; height: number };
}

export const projects: Project[] = [
  {
    slug: 'myprofile',
    name: 'MyProfile',
    tagline: 'A public profile and personal site.',
    subdomain: 'myprofile',
    status: 'soon',
    accent: 'var(--color-pending)',
  },
  {
    slug: 'txnnova',
    name: 'TxnNova',
    tagline: 'Bank statements, categorized.',
    subdomain: 'txnnova',
    status: 'live',
    featured: true,
    accent: 'var(--color-accent)',
  },
];

export function projectUrl(project: Project): string {
  return `https://${project.subdomain}.${ROOT_DOMAIN}`;
}

export function caseStudyPath(slug: string) {
  return `/projects/${slug}`;
}

export const caseStudies: Record<string, CaseStudy> = {
  txnnova: {
    slug: 'txnnova',
    title: 'TxnNova',
    subtitle: 'Bank statements, categorized.',
    role: 'Solo build. Design, frontend, and the import pipeline.',
    challenge:
      'I kept downloading CSV and PDF exports every month and still could not answer a simple question: where did the money go? Spreadsheets worked, but they were slow to trust.',
    solution:
      'TxnNova is the tool I wanted while reviewing my own statements: upload a file, scan the rows, assign categories, and read the month on one screen. It is built for INR and tested on real exports from Indian banks.',
    stack: ['React', 'TypeScript', 'Vite', 'Python API'],
    records: [
      {
        label: 'Input',
        value: 'Bank CSV or PDF export from your inbox or downloads folder.',
      },
      {
        label: 'Output',
        value: 'Categorized transactions, month total, and charts you can scan in one sitting.',
      },
      {
        label: 'Constraint',
        value: 'No bank login. You bring the file. The app never asks for credentials.',
      },
    ],
    features: [
      {
        title: 'Upload',
        body: 'Drop an export. TxnNova parses rows and shows a transaction list you can scroll and search.',
      },
      {
        title: 'Categorize',
        body: 'Food, travel, rent, and the rest land in buckets. Filter the list when one category looks off.',
      },
      {
        title: 'Read the month',
        body: 'Totals, trends, and a category breakdown so the shape of spending is obvious before you close the tab.',
      },
    ],
    image: {
      src: '/txnnova-dashboard.png',
      alt: 'TxnNova dashboard showing June spending total, category chips, and expense charts.',
      width: 1536,
      height: 1024,
    },
  },
};

export const site = {
  name: 'Akshendra',
  headline: 'Akshendra',
  role: 'Developer',
  subtext: 'A floating city block of real destinations.',
  about:
    'I build focused software for everyday problems: finance tools, personal sites, and small products that earn their place on your home screen.',
  contactEmail: 'kumar.akshendra201@gmail.com',
  githubUrl: 'https://github.com/akshendra17',
  resumePath: '/resume',
  resumeReady: false,
  statusLabel: 'Building in public',
  statusDetail: 'TxnNova is open. More buildings will follow.',
} as const;
