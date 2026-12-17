# Site guide

How this site is built, how it should look, and how to change it. Written for anyone (or any coding agent) working on the repo.

## Stack

- [Astro](https://astro.build) static site, deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.
- Blog posts are Markdown or MDX in `src/content/blog/`. Maths uses KaTeX (`$...$` inline, `$$...$$` display). Code blocks are highlighted by Shiki in both themes.
- No CSS framework. All styles are in `src/styles/global.css` plus a scoped `<style>` block in each component.

## Commands

```sh
npm install        # once
npm run dev        # local preview at http://localhost:4321, hot reload
npm run build      # production build into dist/ (drafts excluded)
npm run drafts     # build including drafts, to check a draft post
```

After changing a Markdown plugin (such as `src/lib/rehype-citations.mjs`), delete `.astro/` and `node_modules/.astro/` before building locally, or Astro reuses posts rendered with the old plugin.

## Files you will edit most

| What | Where |
|---|---|
| Name, description, open-to-roles line, social links (GitHub, LinkedIn, Google Scholar, Hugging Face, email) | `src/config.ts` |
| Research and project entries (home page "Selected work" and the research page) | `src/data/research.ts` |
| CV page content | `src/pages/cv.astro` (the arrays at the top) |
| Blog posts | `src/content/blog/*.mdx` |
| "Coming soon" entries under Writing | `src/data/upcoming.ts` (remove an entry once its post is published) |
| Blog images | `public/images/blog/<post-name>/` |
| Profile photo | `public/images/profile.jpg`, portrait 4:5 (currently 800×1000). Shown beside the intro on the home page. |
| CV PDF (optional) | `public/cv.pdf`. A "Download PDF" link appears on the CV page automatically. |

A link in `src/config.ts` with an empty `url` is hidden everywhere.

## Writing a post

1. Start from `templates/blog-post.md`: copy it into `src/content/blog/_drafts/` and fill it in. It lists every front matter field with a comment. Write drafts in `src/content/blog/_drafts/` (git-ignored, so drafts never reach the public repo). To publish, move the file up to `src/content/blog/my-post-slug.mdx`; the file name becomes the URL `/blog/my-post-slug/`.
2. Front matter:

   ```yaml
   ---
   title: "Post title"
   description: "One or two sentences shown in the post list and in search results."
   date: 2026-12-01
   tags: [world models, RL]
   image: /images/blog/my-post-slug/card.png  # optional link-preview image, 1200x627 PNG
   draft: true
   ---
   ```

   `image` sets the picture LinkedIn and other sites show when the post's link is shared. Without it, link cards have no picture.

   Every post invites discussion on GitHub: a "Discuss" link among the header's resources and a short "Discussion" note at the end of the post. Questions and ideas go to GitHub Discussions, and corrections and problems go to issues. The issues are those of the first link in `links` to one of your own GitHub repositories, else this site's repository (`SITE.repo` in `src/config.ts`), where the form `.github/ISSUE_TEMPLATE/blog-post.yml` asks which post a comment is about. For this site's repository, the end note opens that form with the post's title and link filled in. Set `discuss: owner/repo` to use another repository, or `discuss: false` to hide both links. A post's own repository is assumed to have Discussions turned on (Settings, General, Features), with discussion forms in `.github/DISCUSSION_TEMPLATE/` and issue forms in `.github/ISSUE_TEMPLATE/`; kolmo-audio-small is the model. Set `discussions: false` for a repository without Discussions, and the links then go to issues only. This site's repository has no Discussions (`SITE.repoDiscussions`).

3. Keep `draft: true` while writing. Drafts never appear on the site, not even in `npm run dev`. To check one, run `npm run drafts` then `npx astro preview`.
4. Figures:

   ```html
   <figure>
     <img src="/images/blog/my-post-slug/figure.png" alt="What the figure shows" />
     <figcaption>Caption text.</figcaption>
   </figure>
   ```

   Figures get a white backing so matplotlib PNGs read well in dark mode. Export at 2x width (about 1600 px).
5. Set `draft: false`, remove its entry from `src/data/upcoming.ts`, and push to `main` to publish. The RSS feed (`/rss.xml`) and sitemap update on their own.

## Design

The look is dark by default with a light theme on a switch in the header. The choice is saved in the browser.

**Colour.** Defined once as CSS variables in `global.css`.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#0f1626` | `#f5f7fa` | Page background (deep ink blue, not black) |
| `--surface` | `#151e31` | `#ffffff` | Raised areas, if ever needed |
| `--rule` | `#253149` | `#dbe1ea` | Hairlines between items |
| `--text` | `#e3e7ef` | `#18202f` | Body text |
| `--muted` | `#98a3b7` | `#586378` | Dates, venues, captions |
| `--teal` | `#6fd0c3` | `#16796e` | Links; continuations that reach the answer |
| `--amber` | `#f0a257` | `#a85612` | The failing step only; used very sparingly |

Teal and amber carry meaning from the rollout plots in the probes paper. Keep amber for "this is where it fails" and draft markers; don't use it as decoration.

**Type.**
- Literata (serif) for body text and long reading. It sits well next to KaTeX maths.
- Schibsted Grotesk (sans) for headings, navigation, dates, captions and other interface text.
- JetBrains Mono only inside code.
- Body is 18 px with line height 1.7. Text columns are capped at 40rem (about 70 characters).

**Layout.** Left aligned, generous white space. The page container is 60rem; running text inside it stays at 40rem. Items are separated by hairlines, not cards or shadows. The two research lines (LLM reasoning and interpretability; world models) sit side by side in two columns, in "Selected work" on the home page and at the top of the research page, so neither is buried below the other. The `.threads` and `.thread` classes in `global.css` do this; subgrid lines up the first item of each column. Below 860 px the columns stack, and the research page shows "Jump to" links. Which sections form the columns is set by `threadIds` in `src/data/research.ts`.

**The one bold element** is the rollout-tree illustration on the home page (`src/components/RolloutTree.astro`): a reasoning trace with continuations sampled from each step, drawn once on page load. Everything else stays quiet. It is generated at build time from a fixed seed, so it is identical on every build. To change its shape, edit `STEPS`, `PIT` and `K` at the top of the component.

**Rules that keep it neat.**
- No all-caps labels, no badges, no stat cards, no gradients. Icons appear only beside resource links (code, data, paper, post, demo, discuss), from `src/components/Icon.astro`.
- Motion is limited to the hero drawing in, post figures drawing in once, live figures (below) and the figure zoom. All of it is off for people who set reduced motion.
- Links are plain text with an underline.
- No em dashes in copy.
- Every page must work at 375 px wide and in both themes. Check before pushing.

## Post template

Every post renders through `src/layouts/Post.astro`, so a change there changes all posts.

- **Header.** "Blog / date", the title, then a block of facts between hairlines: author or authors, date, reading time (main text only, up to "## References" or "## Appendix"), topics (the tags) and resources (the `links` front matter, each with an icon, then "Discuss").
- **Discussion.** After the text and before the footer, a short note sends questions and ideas to GitHub Discussions and corrections to issues (see "Writing a post", step 2).
- **Navigator.** On screens 1100 px and wider, a sticky contents rail sits left of the text. Sections are drawn as a trace: one node per `##` heading, nodes behind the reader fill teal, the current one is ringed, and the current section's `###` subsections open beneath it. Below 1100 px the same list sits in a sticky "Contents" bar at the top of the text, showing the current section. Markup and styles are in `src/components/Toc.astro`; the script that tracks the reader is at the end of `Post.astro`. Long headings can get shorter navigator labels with `tocLabels`.
- **Section titles.** Keep `##` titles short so the navigator stays easy to scan. State each section's takeaway as one sentence directly under its title with `<p class="takeaway">…</p>`; it renders in larger italic and stays out of the navigator.
- **Citations.** Write author-year citations in square brackets, `[Kwa et al., 2025; Xu et al., 2026]`, and list the references under a `## References` heading as `- Authors, 2025. Title. Venue or link.` A build step (`src/lib/rehype-citations.mjs`) styles citations smaller, in the sans face and muted, and links each entry to its reference by first author and year (use 2026a, 2026b to tell same-year papers apart). `src/components/Citations.astro` shows the full reference in a small card on hover, focus or tap, with the reference's own links, a Google Scholar search and a jump to the list. Citations inside links and code are left alone.
- **Width.** Post pages use a 68rem page so the rail fits; the text column is 42rem.
- **Figures.** `src/components/FigureEnhance.astro` draws SVG figures in once on first view: it fetches the SVG, lays it over the image, animates its marks (lines draw, long paths wipe in, bars grow, small marks fade in; text and axes stay still), then removes the overlay so the original image is back. Any figure opens in a zoom view on click or Enter, with its caption; Escape closes it. No-JS readers see plain images.
- **Live figures.** Give a figure's `<img>` a `data-live="/images/blog/<post>/figure-live.svg"` attribute to show an animated SVG (CSS keyframes inside the file, no script) in place of the draw-in. It runs in a loop while the figure is on screen, pauses off screen and behind the zoom view, and has no controls. The `src` image stays the static drawing for readers without JS or with reduced motion, feeds and crawlers. Prefix the file's keyframe names, since they become global once the file is inlined. Figure 1 of the world-models post is the example.
- **Google Scholar.** The layout writes `citation_title`, `citation_author` and `citation_publication_date` tags. Scholar may still choose not to index a blog post; an arXiv version is the reliable route.

## Pages

| URL | File |
|---|---|
| `/` | `src/pages/index.astro` |
| `/research/` | `src/pages/research.astro` |
| `/blog/` and `/blog/<slug>/` | `src/pages/blog/` |
| `/cv/` | `src/pages/cv.astro` (has a print stylesheet; "Print this page" saves a clean PDF) |
| `/rss.xml` | `src/pages/rss.xml.ts` |

## GitHub profile README

`github-profile/` holds the source of the profile page at github.com/SSubhnil. GitHub shows a profile README only from a public repository named exactly `SSubhnil`, so `github-profile/README.md` and `github-profile/.github/workflows/blog-posts.yml` are copied there; the workflow refreshes the "From the blog" list from `/rss.xml` once a day. The hero and the four work cards are SVGs in `public/github-profile/`, served by this site in a dark and a light version, so the profile and the site share one design. `github-profile/make_svgs.py` draws them (`python3 github-profile/make_svgs.py public/github-profile`); edit the `CARDS` text there and run it again.

## One-time GitHub settings

- Repository Settings → Pages → Source must be **GitHub Actions**.
