# Create the `look` metaobject

Metaobjects live in the store, not in the theme, so create them once in Shopify admin.

1. **Settings → Metafields and metaobjects → Metaobject definitions → Add definition** (older admins call this Settings → Custom data).
2. Name it `Look` and check the type is `look`. Turn on **Storefronts** access.
3. Add three fields:
   - `title`: single line text
   - `model_image`: file (images)
   - `products`: product, list of products
4. Go to **Content → Metaobjects → Look → Add entry** and create **Active** entries. Each has a model image and the 2 to 3 products that model wears.
5. Upload model images to **Content → Files**: full body, head to feet, transparent PNG or WebP, same size and framing for every look (about 1260x2700). Uneven images spoil the depth effect.

If no `look` entries exist, the section shows 3 built-in placeholder looks so you can preview the effect. Their products are fake and cannot be added to the bag.
