# Tuning the feel

In `assets/look-gallery.js`, find the part that sets `scale`, `opacity` and `blur` for each look (search for `Math.max(0.76`). Current values:

| Effect | Current | Change to... |
|---|---|---|
| Scale falloff | `Math.max(0.76, 1 - absD * 0.12)` | smaller `0.12` = neighbours stay larger |
| Fade | `Math.max(0.32, 1 - absD * 0.34)` | smaller `0.34` = neighbours stay brighter |
| Blur | `Math.min(8, absD * 3.2)` | lower numbers = less blur (0 turns it off) |
| Drag momentum | `velocityX * 120` | higher = flicks travel further |

Spacing and sizes are in `assets/look-gallery.css`. Reduced-motion users automatically get no blur and no animation.
