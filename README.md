<div align="center">

# Cute QR Stamp

**Turn any boring link into an adorable, scannable postage-stamp QR code.**

Add your favorite picture, pick chunky cute dots, stamp on a caption & price tag, and download it in seconds.

<br />

![Cute QR Stamp preview](./docs/cute-qr-stamp-preview.svg)

</div>

---

## How to Use

1. **Paste your link** — Type any website, social handle, or Wi-Fi note in the **Link** tab.
2. **Add some art** — Drop or paste a picture right onto the mint preview box, pick a cute preset, or hit **Surprise me**.
3. **Pick your dots** — Choose **Dots**, **Square**, **Circle**, or **Diamond**, resize them, tune **Scan safety**, or turn on a **Spotlight**.
4. **Style your stamp** — Switch between **Stamp**, **Card**, or **Plain QR**, pick paper & ink colors, add a caption & tag (like `25¢`), and adjust the perforations.
5. **Save & share** — Hit **Download PNG**, **Save SVG**, or **Copy** at the bottom of the page.

---

## Cute Features

<table align="center">
  <tr>
    <td width="190" align="center">
      <img src="./docs/sample-stamp.svg" alt="Sample Cute QR Stamp" width="160" />
    </td>
    <td>
      <ul>
        <li><strong>Link</strong> — Paste a URL, @handle, or Wi-Fi note, and tweak dot size &amp; safety level.</li>
        <li><strong>Art</strong> — Upload, drag-and-drop, or paste any image (plus 7 cute built-in art templates &amp; zoom/pan controls).</li>
        <li><strong>Dots &amp; Skin</strong> — Four dot styles (Dots, Square, Circle, Diamond), dot size slider, <strong>Art blend / Solid ink / Tinted</strong> skins, and <strong>Scan safety</strong> with locked corner eyes.</li>
        <li><strong>Spotlight</strong> — Highlight the center of your photo with a cute circle, heart, or square glow or window.</li>
        <li><strong>Stamp Style</strong> — Choose <strong>Stamp</strong>, <strong>Card</strong>, or <strong>Plain QR</strong>, pastel paper &amp; ink colors, caption, stamp tag (<code>25¢</code>, <code>LOVE</code>, <code>VIP</code>), and round or scallop perforations.</li>
        <li><strong>Surprise Me</strong> — One tap mixes up a fresh, coordinated stamp design.</li>
        <li><strong>Undo &amp; Redo</strong> — Step back or forward anytime with the top buttons (or <code>Ctrl+Z</code> / <code>Ctrl+Y</code>).</li>
        <li><strong>Easy Downloads</strong> — Export a crisp PNG, save a vector SVG, or copy straight to your clipboard.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Project Structure

```text
cute-qr-stamp/
├── docs/                         # README preview images
├── src/
│   ├── app/                      # Main app page
│   ├── components/
│   │   ├── controls/             # Tab tray & Link / Art / Dots / Stamp panels
│   │   ├── layout/               # Top header bar
│   │   └── preview/              # Live mint QR stamp preview stage
│   ├── constants/                # Color swatches, presets & default settings
│   ├── lib/                      # QR generator, art templates & Surprise me
│   ├── styles/                   # Theme colors & cute button/slider styles
│   ├── types/                    # Shared TypeScript types
│   └── main.tsx                  # App entry point
├── index.html
├── package.json
├── vercel.json
└── vite.config.ts
```

---

## Deploy on Vercel

1. Push this repo to **GitHub**.
2. Go to **Vercel** → **Add New Project** → import this repository.
3. Keep the default **Vite** settings (`npm run build` / output `dist`) and click **Deploy**.

---

<div align="center">

**Made with love ❤️ by [Priyanshu Gupta](https://github.com/priyanshugupta0101) &amp; [Rishabh Gupta](https://github.com/rishabhcodes5)**

</div>
