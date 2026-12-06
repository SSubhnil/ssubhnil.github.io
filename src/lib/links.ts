import type { IconName } from '../components/Icon.astro';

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
