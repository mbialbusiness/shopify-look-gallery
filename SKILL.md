---
name: install-look-gallery
description: Adds the Mbial Look Gallery (draggable model strip with depth blur, click-to-focus view, multi-product Add to Bag) to a Shopify Online Store 2.0 theme the user has exported. Use when asked to add, install or restyle the Look Gallery in a Shopify theme.
---

# Install the Mbial Look Gallery into a Shopify theme

You are working on a theme folder the user exported from Shopify. Follow these steps in order. Do not skip the safety rules.

## Safety rules (always)
1. Work only on the local copy of the theme. Never run `shopify theme push` or `shopify theme publish` against a live (published) theme. Previews go to a **development theme** only (`shopify theme dev`).
2. Never touch theme files that are not listed below, except the one-line template edit in step 5.
3. Do not copy anything from other websites. Use only the files in `theme-files/`.
4. Keep an untouched copy of the original theme (zip or git commit) before changing anything.

## Steps
1. **Confirm it's a theme.** The folder must contain `sections/`, `layout/theme.liquid`, `config/settings_schema.json`. It must be an Online Store 2.0 theme (JSON templates in `templates/`). If templates are `.liquid` only, stop and tell the user it is a vintage theme; this needs a manual approach.
2. **Copy files:** `node scripts/install.mjs "<theme folder>"` (or copy `theme-files/sections|assets|templates` by hand). Existing files are never overwritten; if one is skipped, tell the user.
3. **Match the theme's design.** Open `assets/look-gallery.css`. At the top, the "theme bridge" block defines `--lg-*` variables that read the theme's own tokens with fallbacks. Find the theme's real colour, font and spacing variables (search `:root` in `assets/*.css` and `layout/theme.liquid`) and point each `--lg-*` at them.
   - Watch for tokens stored as RGB triplets (e.g. Dawn's `--color-foreground: 18,18,18`). Use `rgb(var(--color-foreground))`, not `var(--color-foreground)`, or colours will break silently.
   - Do not hard-code colours or fonts anywhere else in the CSS.
4. **Look data.** The section reads a `look` metaobject (fields: `title`, `model_image`, `products`). Metaobjects do not travel with a theme export, so tell the user to create them following `docs/metaobject-setup.md`. Without entries the section shows 3 placeholder looks with fake products (preview only).
5. **Add the section to a page.** Either (a) the user creates a page in Shopify admin using the `page.look-gallery` template, or (b) add a `"look_gallery": {"type": "look-gallery"}` entry to `templates/index.json` `sections` and `order`, after the hero. Valid JSON only; keep every other key untouched.
6. **Validate.** Run `shopify theme check` and fix any offences in the files you added. Check that `index.json` (if edited) still parses. Schema setting labels must be 70 characters or fewer.
7. **Preview.** `shopify theme dev --store <store>.myshopify.com`. Check at 1440px and 390px: strip centres the active look (sharp) with blurred smaller neighbours, drag and arrow buttons work, click opens the focus view, Esc closes it, Add to Bag adds every selected variant, no console errors.
8. **Report** the files added, files changed, what was checked, and anything you could not verify. Do not claim a check passed without evidence.

## Notes
- GSAP 3.12.5 and its Flip plugin load from jsDelivr, only on pages that use this section. To self-host, download both files into `assets/` and change the two `<script>` tags at the bottom of `sections/look-gallery.liquid`.
- Look tuning (blur, scale falloff, snap) is in `assets/look-gallery.js` inside the strip update function; see `docs/tuning.md`.
- Model images work best as full-body transparent PNG/WebP cutouts of the same size and framing (about 7:15 ratio, e.g. 1260x2700).
