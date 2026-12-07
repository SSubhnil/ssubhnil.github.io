import type { IconName } from '../components/Icon.astro';
import { SITE } from '../config';

// Pick an icon for a resource link from its explicit kind, else from its label or URL.
export function linkIcon(label: string, url = '', kind?: string): IconName {
  if (kind && ['code', 'data', 'paper', 'post', 'demo', 'link'].includes(kind)) return kind as IconName;
  const s = `${label} ${url}`.toLowerCase();
  if (/\bcode\b|github\.com/.test(s)) return 'code';
  if (/data|huggingface\.co\/datasets/.test(s)) return 'data';
  if (/paper|pdf|arxiv|openreview|proceedings/.test(s)) return 'paper';
  if (/blog|post/.test(s)) return 'post';
  if (/demo|video|space/.test(s)) return 'demo';
  return 'link';
}

// The GitHub repository whose issues host a post's discussion: the `discuss` front
// matter, else the first link to one of the site owner's GitHub repositories, else
// this site's repository.
// Returns null when the post sets `discuss: false`.
export function discussRepo(discuss: string | false | undefined, links: { url: string }[]): string | null {
  if (discuss === false) return null;
  if (discuss) return discuss;
  for (const l of links) {
    const m = l.url.match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[\/?#]|$)/);
    if (m && m[1].toLowerCase() === SITE.repo.split('/')[0].toLowerCase()) return `${m[1]}/${m[2]}`;
  }
  return SITE.repo;
}
