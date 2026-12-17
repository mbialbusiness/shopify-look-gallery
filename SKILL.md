---
name: install-look-gallery
description: Adds the Mbial Look Gallery (draggable model strip with depth blur, click-to-focus view, multi-product Add to Bag) to a Shopify Online Store 2.0 store, on an unpublished copy of its theme. Use when asked to add, install or restyle the Look Gallery.
---

# Add the Mbial Look Gallery to a Shopify store

The person has asked you to add this section to their store. They are probably not a developer. Do the work yourself, ask only for what you can't find, and talk to them in plain language.

## Rules
1. **Never edit or publish the live (published) theme.** All theme changes go into an unpublished copy. The person clicks Publish themselves.
2. **Never ask for their password or an API key in chat.** If Shopify asks them to log in, let them do it.
3. **Products, prices, orders and settings are read-only.** The only store data you may create is the `look` metaobject definition and its entries, and only after they approve (step 4). Metaobjects belong to the store, not to a theme copy, so tell them that when you ask.
4. Add the files listed below and nothing else. Don't modify their existing theme files by hand; the section is placed with the theme editor.
5. Don't place a test order. Don't say something works unless you saw it work.

## Files to add
Fetch each from `https://raw.githubusercontent.com/mbialbusiness/shopify-look-gallery/main/theme-files/` and keep the same path in the theme:

- `assets/look-gallery.css`
- `assets/look-gallery.js`
- `assets/look-gallery-placeholder-1.svg`
- `assets/look-gallery-placeholder-2.svg`
- `assets/look-gallery-placeholder-3.svg`
- `sections/look-gallery.liquid` (add last, after its assets exist)
- `templates/page.look-gallery.json` (optional, for a dedicated page)

If any of these paths already exists in their theme, stop and ask. It may be an earlier install.

## Step 1: see how you can reach the store
- **You can control a browser where they're logged in** (e.g. Claude in Chrome): use route A.
- **You have a terminal and Shopify CLI:** use route B.
- **Neither:** tell them in one or two sentences what to turn on (the Claude in Chrome extension is the easiest) and stop.

## Step 2: install on a copy

### Route A: browser
1. Open `https://admin.shopify.com`, confirm with them that it's the right store.
2. Online Store → Themes. On the live theme: `...` → **Duplicate**. Rename the copy to `<theme name> + Look Gallery`.
3. Check the copy has JSON files in `templates/`. If not, it's a vintage theme: stop and explain.
4. On the **copy**: `...` → **Edit code**. Before every save, check the theme name shown in the editor is the copy.
5. For each file above, create it in the matching folder, set its full contents, and save. Code editors auto-close brackets and re-indent typed text, so set the contents in one operation (paste, or the editor model's set-value) and compare the saved file with the source, including its length, before moving on.
   The three `.svg` files need two extra moves: GitHub and the raw URL show them as pictures, so get the source with the **Copy raw file** button on the file's github.com page (or fetch it as text), and Shopify's editor opens a new `.svg` as an image preview, so click **Open file using VS Code's standard text/binary editor** before pasting.
6. **Customize** the copy → Add section → **Look Gallery** → place it where they want (default: home page, under the hero) → Save.

### Route B: Shopify CLI
1. `shopify theme list --store <store>` and note the live theme's ID.
2. `shopify theme duplicate --theme <live id>` (or pull it and `shopify theme push --unpublished`). Note the **copy's** ID. Every later command must name that ID. Never use `--live` or `--allow-live`.
3. Pull the copy into an empty folder, add the files (`node scripts/install.mjs <folder>` from a clone of this repo does it), run `shopify theme check` on the added files.
4. `shopify theme push --theme <copy id>`, then add the section in the copy's theme editor, or add it to the copy's `templates/index.json`.

## Step 3: match their design
At the top of `assets/look-gallery.css` is a "theme bridge" block of `--lg-*` variables. Find the theme's real font, text colour, background and button colour and point those variables at them, in the copy. Some themes store colours as RGB triplets (Dawn: `--color-foreground: 18,18,18`); those need `rgb(var(--color-foreground))`.

## Step 4: add their looks
The gallery shows placeholders until there is data. Ask them for the model photos and which products each model wears. Offer to set it up, and say that this creates a `Look` content type and entries in their store. On a yes, follow `docs/metaobject-setup.md` in this repo:
`https://raw.githubusercontent.com/mbialbusiness/shopify-look-gallery/main/docs/metaobject-setup.md`

If they'd rather see it first, skip this.

## Step 5: check it and hand over
Open the copy's preview from Online Store → Themes → the copy → `...` → **Preview** (on a password-protected store, a hand-typed `?preview_theme_id=` link lands on the password page). At desktop and mobile width, confirm:
- the middle look is sharp and its neighbours are blurred
- arrows and drag move the row
- clicking a look opens its products, and Esc closes it
- with real products: choosing sizes enables Add to bag, and one click adds each item once (remove them from the cart afterwards)
- the header's cart count changes without a reload. If it doesn't, the items are still in the cart: tell them their theme needs its own cart refresh hooked up
- no console errors from `look-gallery`

Then send them the preview link, what you added, anything you couldn't check, and how to go live: Online Store → Themes → the copy → **Publish**. Warn them that changes made to the live theme after you duplicated it won't be in the copy.
