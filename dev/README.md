# Local preview and tests

Nothing here is deployed to Wix; it only helps you see and test the work without a Wix site.

```
node dev/serve.mjs      # http://localhost:5188/  (the harness)
node --no-warnings --import ./dev/test/register.mjs --test dev/test/backend.test.mjs
```

## Harness (`dev/harness/`)

Runs the real custom elements with the real page controllers (`src/public/bk/`) and the real backend code (`src/backend/`) over in-memory demo data (`seed.mjs`). The Wix modules (`wix-data`, `wix-members-backend`, ...) are replaced by small stand-ins (`dev/test/stubs`, `dev/harness/stubs`). Uploads go to the dev server, which stores the bytes and answers like the Media Manager.

URL options: `?page=portfolio|collection|artwork|admin&role=visitor|member|requested|approved|rejected|admin&sku=BK0701P1&w=390&h=800&run=scenario.mjs&ssr=1` (`ssr=1` simulates Wix rendering the page on the server first, with the page code attaching late)

The "View as" switch at the top plays the five kinds of person. The grey box is a fixed-height element, like in the Wix editor.

## Screenshots and scripted checks

`node dev/tools/shot.mjs "<url>" out.png --w=1280 --h=900 --eval="await h.wait(500); return h.qa('a').length"`

Uses headless Edge/Chrome. `--eval` runs in the page (`h` = `window.__harness`: `h.q(sel)`, `h.qa(sel)`, `h.click(sel)`, `h.wait(ms)`); console errors and failed requests are printed.

## Inlined images

`node dev/tools/inline-assets.mjs` bakes the prototype's blurred teaser images and paper textures into the element files between their `/*BK:...:START*/ ... /*BK:...:END*/` markers. Run it again after editing the markers' neighbours; it is safe to repeat.

## Unit tests (`dev/test/`)

`backend.test.mjs` runs the backend modules in plain Node against an in-memory database: access states, the whitelist, hidden items, trending-colour matching, enquiries and the dashboard rules.

## Scenario scripts (`dev/harness/scenarios/`)

Scripted click-throughs that assert behaviour inside the real elements. Each exposes its results on `window.__a` (`checks`, `failed`):

| Script | Page | What it checks |
|---|---|---|
| `a-filters.mjs` | `page=portfolio&role=approved` | every dropdown, keyword, chips, combined filters, both views, no-results + adaptation enquiry |
| `a-gallery.mjs` | `page=artwork&role=approved&sku=BK0701P1` | galleries never crop, order kept, lightbox, keyboard, video |
| `a-enquiry.mjs` | `page=artwork` or `page=collection` | SKU prefilled, validation, rows saved |
| `a-request.mjs` | `page=portfolio&role=member` | request form fields, mandatory Terms / Privacy box and its links, errors, consent date saved |
| `c-admin.mjs` | `page=admin&role=admin` | reject with a reason at every stage (cancel, Esc), reasons shown, Added / Last edited times, Placement print |
| `a-states.mjs` | `page=portfolio&role=approved` | hidden / unknown SKUs, direct URLs without access, no calls before `session` |
| `b-artwork-form.mjs` | `page=admin&role=admin&h=2400` | opens the Add artwork form and uploads mixed-shape images in one selection |

Example:
`node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=portfolio&role=approved&run=a-filters.mjs" out.png --eval="const a = window.__a; return { total: a.checks.length, failed: a.failed }"`
