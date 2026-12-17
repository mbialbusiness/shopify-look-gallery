# Look Gallery for Shopify

![Dragging through three model looks, opening one, picking a size and adding the whole outfit to the bag](docs/demo.gif)

A free "Shop the Look" section for any Shopify Online Store 2.0 theme, by **[Mbial](https://mbial.com)**.

- A draggable row of model photos: the one in the middle is sharp, the others shrink, fade and blur
- Click a model and every piece she or he is wearing opens next to them
- Shoppers pick their sizes and add the whole look to their bag in one tap
- Works on mobile, keyboard accessible, respects reduced motion

## Add it to your store

Copy this, put your store address in, and send it to Claude:

```
Add this to my Shopify store: https://github.com/mbialbusiness/shopify-look-gallery
Read SKILL.md in that repo and follow it.
My store is: ______.myshopify.com
```

That's it. Claude needs a way to reach your store, so use either:

- **Claude with the Chrome extension**, while you're logged in to your Shopify admin (no code, no installs), or
- **Claude Code** or another coding agent with [Shopify CLI](https://shopify.dev/docs/api/shopify-cli), if you're a developer.

Claude adds the gallery to a **copy** of your theme and gives you a preview link. Your live store's theme stays as it is until you click Publish yourself.

## What to have ready

- 3 or more full-body photos of your models, ideally with the background removed, all the same size and framing (about 1260x2700)
- Which products each model is wearing

No photos yet? It installs with placeholder looks so you can see it first.

## Doing it by hand

1. Duplicate your theme in Shopify admin and work on the copy.
2. Copy the folders inside `theme-files/` into it (or run `node scripts/install.mjs "path/to/your-theme"` on a downloaded theme).
3. Create your looks: [docs/metaobject-setup.md](docs/metaobject-setup.md).
4. In the theme editor, **Add section → Look Gallery**, preview, then publish when you're happy.

To adjust the blur, sizes or drag feel, see [docs/tuning.md](docs/tuning.md).

## Want it done for you?

[Mbial](https://mbial.com) can install it, style it to your brand and set up your looks.

## Licence

MIT, free for personal and commercial use. Uses [GSAP](https://gsap.com) (loaded from jsDelivr), which keeps its own licence.
