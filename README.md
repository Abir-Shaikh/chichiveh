# Abir Shaikh — Portfolio

Personal portfolio for **Abir Shaikh**, Java Full Stack Developer in Kolkata, India.  
A fixed-viewport, scroll-driven site with a procedural ASCII / dot-matrix canvas artwork for every stop. Hand-built HTML, CSS and JavaScript — no framework, no build step.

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
| Right-side index (desktop) | Jump to a stop |
| **Menu** sheet (mobile) | Jump to a stop |
| `#about`, `#vayu`, `#tortilla-cloud`, `#finance`, `#wrings-city`, `#toolbox`, `#journey`, `#contact` | Deep links |

Scrolling inside a long mobile section first scrolls its text; swiping past the end moves to the next stop. Navigation respects `prefers-reduced-motion`, and without JavaScript the page falls back to a stacked, readable document with every stop visible.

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
art.js              canvas engine + 8 art objects (no dependencies)
fonts/              self-hosted Inter, IBM Plex Mono, Caveat (woff2)
favicon.svg         geometric A mark
og-image.png        1200×630 social share card
Abir_Shaikh_Resume_Backend_Developer.pdf   downloadable résumé
serve.js            zero-dependency local preview server
.zed/tasks.json     Zed task to start the preview server
```

### Art objects (`art.js`)

Each stop mounts a canvas inside `[data-art]` and renders at ~30 fps only while active:

- `monogram` — extruded geometric **A** in ASCII (Cover, Contact)
- `globe` — interactive rotating dot-matrix Earth with a pulsing Kolkata marker; drag to spin, release to glide (About)
- `leaf` — dot-matrix leaf with moving wind streamlines (Vayu)
- `taco` — folded ASCII taco shell with a filling crest and rising aroma dashes (Tortilla Cloud)
- `ledger` — three layered ASCII discs with orbiting beads (Finance Backend)
- `books` — stack of five shaded ASCII volumes with bookmark ribbon (WringsCity)
- `gear` — rotating ASCII cog with dotted orbits (Toolbox)
- `helix` — double helix with pinned year markers 2024–2026 (Journey)

A separate low-density dot field drifts behind the panes and re-centres its blobs for each stop.

## Deploy

The repository is a static site served straight from its root. Vercel serves `index.html` and the assets as-is; there is no build command. Push to `main` on `https://github.com/Abir-Shaikh/chichiveh` to deploy.

## Contact

- Email: shaikhabir044@gmail.com
- GitHub: https://github.com/Abir-Shaikh
- LinkedIn: https://www.linkedin.com/in/abir-shaikh-10ab29321/
- X: https://twitter.com/Abir_Shaikh_
- Phone: +91-8777406820
- Résumé: `Abir_Shaikh_Resume_Backend_Developer.pdf` (repo root)
