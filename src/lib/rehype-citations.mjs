// Author-year citations for blog posts.
//
// 1. Wraps "[Kwa et al., 2025; Xu et al., 2026]" in <span class="cite">, with
//    one <a class="cite-ref"> per entry linking to its reference.
// 2. Gives each item of the "References" list an id (ref-<first author>-<year>)
//    so those links work without JavaScript. src/components/Citations.astro
//    adds the hover / tap card on top.
//
// An entry is matched to a reference by its first author's surname and the
// year (with any letter, as in 2026a). Text inside links, code and pre is
// left alone. An entry with no matching reference is styled but not linked.
const ENTRY = String.raw`[\p{L}][^\[\];]*?, \d{4}[a-z]?`;
const CITE = new RegExp(String.raw`\[(?:${ENTRY})(?:; ${ENTRY})*\]`, 'gu');
const SKIP = new Set(['a', 'code', 'pre', 'script', 'style']);

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// "Kwa et al." / "van Beurden and Weaver" / "Benkraouda, Cai and Wang" -> first surname
const firstAuthor = (authors) => authors.split(/,| and | et al\./)[0].trim();
export const keyOf = (authors, year) => `ref-${slug(firstAuthor(authors))}-${year}`;

const textOf = (n) => (n.type === 'text' ? n.value : (n.children || []).map(textOf).join(''));

// Find the list after the "References" heading and give its items ids.
function labelReferences(tree) {
  const keys = new Set();
  const visit = (node) => {
    const kids = node.children || [];
    kids.forEach((h, i) => {
      if (h.type !== 'element' || !/^h[2-4]$/.test(h.tagName) || textOf(h).trim() !== 'References') return;
      const list = kids.slice(i + 1).find((n) => n.type === 'element');
      if (!list || !['ul', 'ol'].includes(list.tagName)) return;
      for (const li of list.children.filter((n) => n.type === 'element' && n.tagName === 'li')) {
        const m = textOf(li).trim().match(/^(.+?), (\d{4}[a-z]?)\./u);
        if (!m) continue;
        const key = keyOf(m[1], m[2]);
        if (keys.has(key)) continue; // ambiguous: first one wins
        keys.add(key);
        li.properties = { ...(li.properties || {}), id: key, className: ['ref-item'] };
      }
    });
    kids.forEach(visit);
  };
  visit(tree);
  return keys;
}

function citeNode(raw, keys) {
  const entries = raw.slice(1, -1).split('; ');
  const children = [{ type: 'text', value: '[' }];
  entries.forEach((entry, i) => {
    if (i > 0) children.push({ type: 'text', value: '; ' });
    const m = entry.match(/^(.*), (\d{4}[a-z]?)$/u);
    const key = m && keyOf(m[1], m[2]);
    children.push(
      key && keys.has(key)
        ? { type: 'element', tagName: 'a', properties: { className: ['cite-ref'], href: `#${key}` }, children: [{ type: 'text', value: entry }] }
        : { type: 'element', tagName: 'span', properties: { className: ['cite-ref'] }, children: [{ type: 'text', value: entry }] },
    );
  });
  children.push({ type: 'text', value: ']' });
  return { type: 'element', tagName: 'span', properties: { className: ['cite'] }, children };
}

function wrap(node, keys) {
  if (!node.children) return;
  const out = [];
  for (const child of node.children) {
    if (child.type === 'element' && (SKIP.has(child.tagName) || child.properties?.className?.includes?.('ref-item'))) {
      out.push(child);
    } else if (child.type === 'text' && child.value.match(CITE)) {
      let last = 0;
      for (const m of child.value.matchAll(CITE)) {
        if (m.index > last) out.push({ type: 'text', value: child.value.slice(last, m.index) });
        out.push(citeNode(m[0], keys));
        last = m.index + m[0].length;
      }
      if (last < child.value.length) out.push({ type: 'text', value: child.value.slice(last) });
    } else {
      wrap(child, keys);
      out.push(child);
    }
  }
  node.children = out;
}

export default function rehypeCitations() {
  return (tree) => {
    const keys = labelReferences(tree);
    wrap(tree, keys);
  };
}
