# Abir Shaikh — Portfolio

Personal portfolio for **Abir Shaikh**, Java Full Stack Developer in Kolkata, India.  
A fixed-viewport, scroll-driven site with a procedural, interactive particle / dot-matrix canvas artwork for every stop. The clouds, leaf, taco, ledger, books, gear and helix are fine dust on springs (a vanilla adaptation of the supplied `particle-agent.tsx` concept); the About globe is a drag-to-spin dot-matrix Earth. Hand-built HTML, CSS and JavaScript — no framework, no build step.

**Live:** https://chichiveh.vercel.app/

## Preview locally

Requires Node.js 18+.

```powershell
node serve.js
```

Then open **http://127.0.0.1:4173/** in your browser. Press `Ctrl+C` in the terminal to stop it.

- Different port: `$env:PORT=5000; node serve.js` (PowerShell) or `PORT=5000 node serve.js` (bash/zsh).
- Port `4173` busy? The server automatically tries the next free port and prints the URL it uses.
- **Zed:** open this folder in Zed, then run the task **“Portfolio: serve on localhost”** (Command Palette → `task: spawn`, or the play/tasks button). It runs `node serve.js` in the integrated terminal.

> Open the site through the local server, not by double-clicking `index.html`. Styles, fonts and scripts use root-relative paths (`/fonts`, `/style.css`, `/art.js`).

## Controls

| Input | Action |
| --- | --- |
| Scroll wheel / trackpad | Next / previous stop |
| `↓` / `↑`, `PageDown` / `PageUp` | Next / previous stop |
| `Space` / `Shift+Space` | Next / previous stop |
| `Home` / `End` | First / last stop |
| Swipe up / down (touch) | Next / previous stop |
| Drag the About globe (mouse / touch) | Spin it in any direction; it glides and resumes auto-rotation |
| Hover the artwork (mouse) | The dust cloud looks toward the pointer, lights up and parts around the cursor |
| Click the artwork (mouse) | Knock the dust outward; the springs pull every particle back into shape |
| Right-side index (desktop) | Jump to a stop |
| **Menu** sheet (mobile) | Jump to a stop |
| `#about`, `#vayu`, `#tortilla-cloud`, `#finance`, `#wrings-city`, `#toolbox`, `#journey`, `#contact` | Deep links |

Scrolling inside a long mobile section first scrolls its text; swiping past the end moves to the next stop. Touch on the artwork is left to page navigation, so swiping across a leaf or a taco still moves on. `prefers-reduced-motion` skips the dust scatter and pointer response and draws each artwork settled; without JavaScript the page falls back to a stacked, readable document with every stop visible.

## Stops

1. **Cover** — “I build backends that hold up, and interfaces that feel effortless.”
2. **About** — Kolkata, experience as an Intern at Infosys Springboard (Oct 2026 – Dec 2026), B.Tech CSE at Swami Vivekananda University, next to a draggable dot-matrix globe with a pulsing Kolkata marker.
3. **Vayu** — sustainability analytics and carbon emission monitoring. Log travel, food, energy and waste; Spring Boot + PostgreSQL + Flyway behind a JWT-secured REST API, React + Vite PWA up front, installable with an offline activity queue.
4. **Tortilla Cloud** — Spring Boot 3 custom food ordering: design a tortilla from ingredients, check out and follow order history behind a login. Thymeleaf pages + REST APIs, two Spring Security filter chains, JPA + H2, Bean Validation, Spring Integration and a RabbitMQ order listener.
5. **Finance Backend** — Spring Boot REST API with VIEWER / ANALYST / ADMIN role-based access, pagination, filters and Stream-based dashboard analytics.
6. **WringsCity** — responsive manga storefront in vanilla JS, live at https://wrings-city-mge8.vercel.app.
7. **Toolbox** — Java, Go (Gin, Echo, Fiber, Chi, GORM), Spring Boot, React, PostgreSQL and the rest of the stack.
8. **Journey** — B.Tech CSE since 2024, open source, 100+ DSA problems, shipped full-stack work.
9. **Contact** — email, GitHub, LinkedIn, X, phone and the résumé PDF.

## Files

```text
index.html          markup, SVG symbols, all nine stops
style.css           design tokens, desktop grid, mobile layout, transitions
script.js           pane navigation, index/menu, wheel, keys, swipe, counts, loader
art.js              canvas engine, particle-cloud engine + 8 art objects (no dependencies)
fonts/              self-hosted Inter, IBM Plex Mono, Caveat (woff2)
favicon.svg         geometric A mark
og-image.png        1200×630 social share card
Abir_Shaikh_Resume_Backend_Developer.pdf   downloadable résumé
serve.js            zero-dependency local preview server
.zed/tasks.json     Zed task to start the preview server
```

### Art objects (`art.js`)

Each stop mounts a canvas inside `[data-art]` and renders at ~30 fps only while active. Every artwork except the About globe is a **particle cloud**, a dependency-free adaptation of the supplied `particle-agent.tsx` concept: the object is first built as a dense point cloud, then thinned to a per-screen budget (about 1,700 particles on a phone, up to 5,200 on the cover) and driven by per-particle springs. When a stop opens, the dust scatters around the centre and assembles into the object with a short stagger; while it settles, pointer movement over the pane makes the object tilt toward the cursor, parts the dust around it and brightens nearby particles; a click sends an outward shock through the cloud before the springs pull it home. The palette stays the editorial dark-on-light ink (there is no black stage), luminance buckets give the clouds their highlights and each object carries a slow-shimmer glint. With `prefers-reduced-motion` the cloud is drawn settled once and the pointer is ignored. Touch input is ignored too, so swipe navigation is unaffected.

- `monogram` — particle-cloud geometric **A** (Cover, Contact; also the site logo)
- `globe` — interactive rotating dot-matrix Earth with a pulsing Kolkata marker; drag to spin, release to glide (About) — unchanged by the particle engine
- `leaf` — particle-cloud leaf with midrib and veins, riding moving wind streamlines and loose motes (Vayu)
- `taco` — particle-cloud folded taco shell with a filling crest, rising aroma dashes and hot dust (Tortilla Cloud)
- `ledger` — three layered particle discs with orbiting bead rings (Finance Backend)
- `books` — particle stack of five volumes with bookmark ribbon and drifting paper dust (WringsCity)
- `gear` — rotating particle cog with dotted orbits (Toolbox)
- `helix` — particle double helix with orbiting dust and pinned year markers 2024–2026 (Journey)

`PortfolioArt.mounted` maps each art root to its live handle (`state`, `cloud`) for debugging and the particle test suite. A separate low-density dot field drifts behind the panes and re-centres its blobs for each stop.

## Deploy

The repository is a static site served straight from its root. Vercel serves `index.html` and the assets as-is; there is no build command. Push to `main` on `https://github.com/Abir-Shaikh/chichiveh` to deploy.

## Contact

- Email: shaikhabir044@gmail.com
- GitHub: https://github.com/Abir-Shaikh
- LinkedIn: https://www.linkedin.com/in/abir-shaikh-10ab29321/
- X: https://twitter.com/Abir_Shaikh_
- Phone: +91-8777406820
- Résumé: `Abir_Shaikh_Resume_Backend_Developer.pdf` (repo root)
