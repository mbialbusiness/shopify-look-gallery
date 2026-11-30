# Look Gallery for Shopify

A free, open-source section by **[Mbial](https://mbial.com)** that adds a "Shop the Look" experience to any Shopify Online Store 2.0 theme:

- a draggable strip of model photos: the centre one is sharp, neighbours shrink, fade and blur
- click a model to open a focus view (GSAP Flip animation) listing every piece in the look
- pick sizes and add the whole look to the bag in one tap
- keyboard accessible, respects reduced motion, loads GSAP only on pages that use it

It is built to be installed by an AI agent. You don't need to write code.

## Install in 5 steps (with Claude Code, Antigravity or any AI coding agent)

1. **Export your theme.** Shopify admin → Online Store → Themes → `...` → Duplicate, then `...` → Download theme file, and unzip it. Work on the copy, never the live theme.
2. **Download this repo** (green Code button → Download ZIP) and unzip it next to your theme.
3. **Open both folders** in your AI tool.
4. **Tell it:** *"Follow SKILL.md in the look-gallery repo to install the Look Gallery into my theme. Preview on a development theme only."* The agent copies the files, matches your theme's fonts and colours, and runs the checks.
5. **Add your looks:** create the `look` metaobject ([guide](docs/metaobject-setup.md)), then add the `look-gallery` page or section.

Prefer manual? Run `node scripts/install.mjs "path/to/your-theme"`, then follow `SKILL.md` from step 3.

## What's inside
| Path | What |
|---|---|
| `SKILL.md` / `AGENTS.md` | Instructions the AI agent follows |
| `theme-files/` | The section, JS, CSS, placeholders and page template |
| `docs/` | Metaobject setup and tuning guide |
| `scripts/install.mjs` | Optional file copier |

## Requirements
Shopify Online Store 2.0 theme (JSON templates), Shopify CLI for previews (`npm i -g @shopify/cli`), and the free GSAP library (loaded from jsDelivr).

## Credits and licence
MIT, free for personal and commercial use. Built by [Mbial](https://mbial.com), a Meta Ads and digital marketing agency. GSAP is by GreenSock and keeps its own licence.
