# Customer artwork still needed

The corrected Claude package contains the exact coded layout, logo/PWA assets and image
slots, but it does not contain final food photography. Staging currently has 107 menu
items and 16 categories; their normalized `image_url` values are empty. Existing Staging
homepage cards are still available as temporary source artwork.

Upload guidance is shown beside every file selector in `/admin`:

| Slot | Recommended source | Format | Maximum |
|---|---:|---|---:|
| Home hero | 1290×564 (mobile 780×376) | WebP/JPG | 300 KB |
| Product card/item image | 860×588 | WebP/JPG | 220 KB |
| Category card | 640×384 | WebP/JPG | 180 KB |
| Logo/icon with transparency | 512×512 or supplied slot ratio | WebP/PNG | shown in admin |

Because product and category keys come from the normalized Staging catalog, every upload
is attached to a stable real ID rather than a visible name. Until an image is uploaded,
the approved design's neutral placeholder is intentional; the application does not invent
or stretch unrelated artwork.
