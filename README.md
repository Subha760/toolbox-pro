# Toolinger

152 free browser tools for images, PDFs, text, developer tasks, health, finance, conversions, social media and on-device AI.

Live site: https://subha760.github.io/toolbox-pro/

## Develop and verify

Use Node 22.12+ and run `npm ci`, then `npm run dev`.

- `npm run check`: strict TypeScript checks, unit tests and production build.
- `npm run build && npx playwright install chromium && npm run test:e2e`: a browser workflow for every catalogue entry, plus navigation, PDF order, saved tools, themes and mobile layout checks.
- `python -m unittest discover -s backend -p 'test_*.py'`: optional photo-service contract tests (requires Pillow).
- `npm run preview`: serve the production build.

To use an installed Chromium for local tests, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium`.

The browser AI dependency includes optional Node CUDA binaries, which are not needed by this website. CI sets `ONNXRUNTIME_NODE_INSTALL_CUDA=skip` to avoid that extra download.

## Interface and privacy

The directory includes search, category filters, favourite and recent tools, persistent light/dark themes and dedicated `/tools/tool-id/` URLs (legacy hash links still work). Text utilities include optional examples. Switching tools clears unsaved input; Notepad explicitly saves its text on the current device. The Reset control resets the current workspace. Preferences can be cleared from Privacy choices.

Tool processing happens locally. AI downloads libraries and models on first use; the inputs stay in the browser. Advertising is disabled by default. Optional usage measurement is implemented in the community module and requires an opt-in; files and tool inputs are not included. Policies live in `src/policies.ts`; keep them synchronized with actual features. Support contact: help@choicematrix.in.

PDF, QR, formatting and AI libraries load when needed. A service worker provides cached same-origin app assets for repeat visits. The photo studio serves MODNet and its CPU WASM runtime from Toolinger; its first use downloads approximately 40 MB, then caches those files. AI model downloads require internet access and a capable browser.

## Pages and daily-life tools

The production build generates 186 standalone pages: home, directory, categories, individual tools, daily dashboard, saved tools, guides, backups and eight policy pages. Each page has canonical metadata; policies and guides remain readable without JavaScript. See `dist/routes.json`, `dist/sitemap.xml` and `scripts/build-pages.mjs`. The GitHub project build uses `/toolbox-pro/`; production CI builds root-path assets for `https://tools.choicematrix.in/`. Development uses `/`.

Fourteen daily-life tools include tasks, habits, expenses, shopping, focus sessions, hydration, meal planning, savings, bill splitting, recipe scaling, date arithmetic, world clocks, unit prices and packing lists. Saved data stays in local storage on this device. My space exports JSON backups and validates imported sections before asking users to restore. Meal ingredients feed the shared shopping list. Monetary calculations use integer cents; timers use elapsed deadlines. Image filters use a dedicated Web Worker.

Google AdSense is prepared but disabled. See [ADSENSE.md](ADSENSE.md) for publisher IDs, ad units, certified consent management and root-domain ads.txt requirements.

## Photo studio

Upload JPG, PNG or WebP, remove portrait backgrounds with local MODNet matting or the plain-wall option, choose dimensions, and adjust zoom and horizontal/vertical position. Previews update automatically before exporting PNG/JPG or a 4 × 6 inch PDF sheet at 300-DPI sizing. Print the PDF at 100% / actual size. Framing guides are not exported. Changing framing or colour regenerates the preview; export buttons wait until it is ready.

Dimension templates and framing guides do not certify compliance. Verify current requirements with the issuing authority. Enhancement is off by default. Aadhaar enrolment uses a live photograph. Review fine hair and edge quality after AI processing.

## Deployment

Pushes to `main` run the GitHub Pages workflow. It checks types, unit tests, production build and all browser workflows before publishing `dist`. The production-check workflow also validates the optional backend contracts. The Android workflow builds root-path assets (`VITE_APP_BASE=/`) and a debug APK using Capacitor.

## Test limits

Browser coverage exercises all 152 tools with sample input or, for the four local text AI tools, their empty-input validation. Model inference is network- and device-dependent and is checked separately. Print dialogs, official passport acceptance, every possible file format, and every browser/device are not guaranteed by automated checks.

## Workbench visual identity

The interface uses a warm paper, forest green, soft lime and pastel category palette, editorial serif hero typography, self-hosted Space Grotesk interface type, layered tool artwork and tactile hover states. Reduced-motion settings disable animation and pointer tilt. All tools, daily pages and policies share the design. Font, model, runtime and browser-test image licence notices ship beside those assets.

## Extended workspaces
Eleven new local studios cover batch image re-encoding, PDF watermarking and clean copies, CSV/JSON, JWT inspection (not verification), line comparison, social graphics, audio trimming to WAV, video frame capture, calendar export and SRT/WebVTT. Media support depends on browser codecs. The batch workflow outputs separate files or a ZIP and can hand results to Image to PDF in memory; no original files are overwritten. Deploy the updated Cloudflare tool allowlist separately before expecting community controls for the new tools.

Local AI inference runs in a dedicated cancellable worker with a timeout; actual first-run model compatibility still needs browser/device testing. My space offers optional offline preparation of small app assets, excluding large runtimes and models.

## Document and media engines
The build prepares pinned browser distributions of PDF.js and Tesseract.js from npm; no user files are sent to these suppliers. PDF compression and redaction rebuild raster pages, destroying original searchable text and interactive structure. Redaction requires review of every page. English, Hindi and Bengali OCR is local. Video compression supports optional audio and browser-supported MediaRecorder codecs, with a two-minute duration limit. Photo editing exports PNG. All existing tools remain available. These new engines require successful build and real browser tests before release.

Daily planner storage now migrates valid legacy records into IndexedDB, with a local recovery journal for interrupted writes and a fallback for browsers without IndexedDB. English, Hindi and Bengali are available for the navigation and selected homepage/workspace labels; individual tool text, policies and guides remain English. Firefox and WebKit smoke checks are configured separately from the full Chromium suite.

Version 4.7.0 adds a pull-request Android debug build/lint/signature check and a dedicated real local-AI inference job. The older published 4.6.0 packages and store publishing workflows are not replaced automatically by this branch. New signed release packages require a separate verified release.

Regression notes: category-size assertions derive from the catalogue, regular-expression checks permit safe engine-specific optimization, and PDF redaction tests inspect both rendered pixels and extracted text. Android CI explicitly installs platform-tools instead of the retired SDK tools package.

Further document and media upgrades: local English/Hindi/Bengali OCR models, selective embedded JPEG recompression for searchable PDFs (signed PDFs rejected), and optional audio-preserving video recording with browser-dependent WebM/MP4 export. No compression method promises a smaller output for every source. Review results, especially specialized PDF features and media compatibility.

All 153 tool titles now have explicit Hindi and Bengali translations, localized catalogue search, common navigation and workspace labels. Descriptions, advanced tool controls, policy bodies and guide bodies are still English; they are not represented as fully translated.

All 153 catalogue descriptions are now also translated in Hindi and Bengali. Search includes localized titles and descriptions, while preserving English search and stable links. Detailed tool controls and long-form legal/guide content still require review and translation.
