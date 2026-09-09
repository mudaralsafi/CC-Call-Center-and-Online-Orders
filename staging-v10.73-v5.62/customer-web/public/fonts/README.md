# Fonts

The interface is set in **Noto Kufi Arabic** (headings, weight 800) over
**IBM Plex Sans Arabic** (body). Both are Google Fonts, both under the
SIL Open Font License 1.1, and both are loaded from Google Fonts in `index.html`:

    https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap

## Why the .woff2 files are not in this ZIP

The design environment this handoff was produced in cannot fetch and re-emit binary font
files, so shipping them would have meant inventing them. The provider configuration above
is exact and reproduces the approved rendering as-is.

## Self-hosting (recommended for production in Iraq)

1. Download both families from https://fonts.google.com (Noto Kufi Arabic, IBM Plex Sans Arabic).
2. Drop the `.woff2` files in this folder (`public/fonts/`).
3. Replace the Google Fonts `<link>` in `index.html` with `@font-face` rules in
   `src/styles/app.css`, e.g.

       @font-face {
         font-family: 'Noto Kufi Arabic';
         src: url('/fonts/NotoKufiArabic-ExtraBold.woff2') format('woff2');
         font-weight: 800; font-display: swap;
       }

   Keep the family names identical — `--font-heading` / `--font-body` reference them by name.
4. Verify the Arabic glyph shaping at 800 weight; nothing else changes.
