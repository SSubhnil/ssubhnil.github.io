---
# Copy this file to src/content/blog/_drafts/my-post-slug.md (or .mdx) to start a post.
# The file name becomes the URL: /blog/my-post-slug/. See SITE-GUIDE.md, "Writing a post".
title: "Post title that states the main point"
description: "One or two sentences for the post list, search results and link previews."
date: 2026-12-31
# updated: 2027-01-15
tags: [topic one, topic two]
# Link-preview picture for LinkedIn and other sites: 1200x627 PNG under public/.
image: /images/blog/my-post-slug/card.png
# Authors in the header and in the Google Scholar tags. Defaults to the site owner.
# authors: [Shubham Subhnil, Co Author]
# Resource links in the header, each with an icon. kind: code | data | paper | post | demo | link
links:
  - { label: Code, url: 'https://github.com/SSubhnil/repo', kind: code }
  - { label: Data, url: 'https://huggingface.co/datasets/ssubhnil/name', kind: data }
  # - { label: Paper, url: 'https://arxiv.org/abs/0000.00000', kind: paper }
# Discussion: every post links to GitHub in its header ("Discuss") and at its end. Questions and ideas go to
# Discussions (turn them on in the repository's settings), corrections and problems to issues.
# discussions: false   # for a repository without Discussions
# The issues are those of the first link in `links` to one of your own GitHub repositories, else this site's repository.
# Name another repository, or set false to hide the links:
# discuss: SSubhnil/repo
# The contents navigator appears when the post has at least three ## or ### headings.
# toc: false
# Shorter navigator labels, keyed by heading id (the part after # in the heading's URL):
# tocLabels:
#   a-long-section-title-that-states-the-point: Short label
draft: true
---

Opening paragraph: the problem and the main result in plain words.

## Short section title

<p class="takeaway">The section's takeaway, stated as one sentence.</p>

The short title goes in the navigator; the takeaway line sits under it in larger italic. Body text with a citation [Author et al., 2026; Other and Name, 2025], which renders smaller and muted and opens a card with the full reference on hover or tap. Each entry needs a matching item under "## References". Inline maths $x^2$ and display maths:

$$
y = f(x)
$$

<figure>
  <img src="/images/blog/my-post-slug/fig-overview.svg" alt="What the figure shows, for screen readers" />
  <figcaption><strong>Figure 1.</strong> Caption text. Counts and numbers go here, not in the prose.</figcaption>
</figure>

SVG figures draw their marks in once, when they first scroll into view (lines draw, waveforms wipe in, squares and bars appear in reading order). Any figure opens larger on click or Enter. Motion is off for readers who set reduced motion. Export PNGs at 2x width (about 1600 px).

## Another section

### A subsection

Subsections appear in the navigator under their section while the reader is in it.

## References

- Author, Other and Name, 2026. Paper title. Venue. [arXiv 0000.00000](https://arxiv.org/abs/0000.00000).
- Other and Name, 2025. Paper title. Venue.

Reading time counts the text above "## References" or "## Appendix".

## Appendix: Method notes

### N1 A method note
