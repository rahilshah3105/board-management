/**
 * Canonical inventory of the 11 ACTIVE projects in this workspace.
 *
 * Keep this list in one place so every site's Apps surface shows the same
 * projects, with the same names, descriptions and working links.
 *
 * - `url` is the deployed/canonical URL.
 * - `localUrl` is the dev-server URL used when the page is opened on
 *   localhost / 127.0.0.1 / ::1.
 */

export const ALL_APPS = [
  {
    name: 'DevMint',
    url: 'https://devmint-tools.vercel.app/',
    localUrl: 'http://localhost:5184/',
    description: '50+ developer utilities: formatters, JSON tools, regex, JWT, hashes, runners and converters.',
    tag: 'Developer tools',
    theme: 'developer-tools',
    color: '#8b5cf6',
    iconKey: 'code',
  },
  {
    name: 'PassGen',
    url: 'https://passgen-tools.vercel.app/',
    localUrl: 'http://localhost:5175/',
    description: 'Generate strong passwords locally, check strength and keep an encrypted-in-browser vault.',
    tag: 'Security',
    theme: 'security',
    color: '#10b981',
    iconKey: 'password',
  },
  {
    name: 'TaskMint',
    url: 'https://taskmint-tools.vercel.app/',
    localUrl: 'http://localhost:5176/',
    description: 'A privacy-first developer todo list with subtasks, custom drag ordering, share links and JSON backups.',
    tag: 'Productivity',
    theme: 'productivity',
    color: '#6366f1',
    iconKey: 'tasks',
  },
  {
    name: 'TextMint',
    url: 'https://textmint.netlify.app/',
    localUrl: 'http://localhost:5182/',
    description: 'Text editing, comparison, case conversion, counters and formatting utilities.',
    tag: 'Writing',
    theme: 'writing',
    color: '#a855f7',
    iconKey: 'text',
  },
  {
    name: 'InstaMint',
    url: 'https://instautility.netlify.app/',
    localUrl: 'http://localhost:5177/',
    description: 'Private Instagram export analyzer: unfollowers, pending requests, blocked accounts and activity.',
    tag: 'Social',
    theme: 'social',
    color: '#ec4899',
    iconKey: 'instagram',
  },
  {
    name: 'NewsPulse',
    url: 'https://getyournewspulse.netlify.app/',
    localUrl: 'http://localhost:5183/',
    description: 'A clean news reader with categories, search, bookmarks and dark mode.',
    tag: 'News',
    theme: 'information',
    color: '#f59e0b',
    iconKey: 'news',
  },
  {
    name: 'Image Studio',
    url: 'https://image-editor-studio.netlify.app/',
    localUrl: 'http://localhost:5178/',
    description: 'Local-first image editor: background removal, OCR, compression, conversion and batch tools.',
    tag: 'Images',
    theme: 'images',
    color: '#06b6d4',
    iconKey: 'image',
  },
  {
    name: 'Portfolio',
    url: 'https://rahilshah.netlify.app/',
    localUrl: 'http://localhost:5181/',
    description: 'React and frontend case studies, live demos and freelance project inquiries.',
    tag: 'Hire',
    theme: 'hire',
    color: '#3b82f6',
    iconKey: 'portfolio',
  },
  {
    name: 'SalaryCompass',
    url: 'https://salary-compass.netlify.app/',
    localUrl: 'http://localhost:5179/',
    description: 'Full-stack salary allocation, EMI lab, wealth projection and AI financial copilot.',
    tag: 'Finance',
    theme: 'finance',
    color: '#0ea5e9',
    iconKey: 'salary',
  },
  {
    name: 'DevTools Exporter',
    url: 'https://github.com/rahilshah3105',
    localUrl: 'https://github.com/rahilshah3105',
    description: 'Chrome extension to export DevTools data: network, WebSocket, Redux, localStorage, console logs and more.',
    tag: 'Extension',
    theme: 'developer-tools',
    color: '#f97316',
    iconKey: 'extension',
  },
];

export const APP_NAMES = ALL_APPS.map((app) => app.name);

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export function isLocalAppEnvironment() {
  if (typeof window === 'undefined' || !window.location) return false;
  const hostname = String(window.location.hostname || '').replace(/^\[|\]$/g, '').toLowerCase();
  return LOCAL_HOSTS.has(hostname);
}

const SUBDOMAINS = {
  DevMint: 'devmint',
  PassGen: 'passgen',
  TaskMint: 'taskmint',
  TextMint: 'textmint',
  InstaMint: 'instamint',
  NewsPulse: 'newspulse',
  'Image Studio': 'imagestudio',
  Portfolio: 'portfolio',
  SalaryCompass: 'salary',
};

export function resolveAppUrl(app) {
  if (!app) return '';
  if (isLocalAppEnvironment() && app.localUrl) return app.localUrl;
  const hubDomain = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_HUB_DOMAIN) || '';
  const sub = app.subdomain || SUBDOMAINS[app.name];
  if (hubDomain && sub && app.name !== 'DevTools Exporter') {
    return `https://${sub}.${hubDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}/`;
  }
  return app.url;
}

/**
 * Returns all 11 apps with environment-aware `url`/`href` values plus the
 * legacy `title` field used by the existing Apps cards.
 */
export function getAllApps() {
  return ALL_APPS.map((app) => {
    const resolvedUrl = resolveAppUrl(app);
    return {
      ...app,
      title: app.name,
      url: resolvedUrl,
      href: resolvedUrl,
      productionUrl: app.url,
    };
  });
}

export function getSuiteUrl() {
  return isLocalAppEnvironment()
    ? 'http://localhost:5181/#tools'
    : 'https://rahilshah.netlify.app/#tools';
}

export default ALL_APPS;
