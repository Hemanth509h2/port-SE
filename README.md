# Sharma Engineering — 3D website + visual editor

This is the 3D version of the site. It reads the **same content** from the same backend and database, and the
**admin portal (`/admin`) is unchanged** — anything saved there appears on the 3D site.

- Public pages (`/`, `/projects`, any `/<slug>`) render with `frontend/components/s3/` (Site3D.jsx, scenes.js, s3.css).
  - Entry animation (intro.js): every time the home page opens (and on other pages when they are the first page
    of the session) a steel walkway assembles itself, the camera
    flies down it and an iris opens onto the page, then the hero dome builds. Skip button / Esc / Enter skip it;
    reduced-motion users and links to an anchor (#contact) skip it; `?intro=1` forces it on any page
  - Section openers (cine.js): every section except the hero opens like the intro, driven by scroll — a full-screen
    drawing sheet pins in place with the section title, a counter and its structure, which assembles in 3D as you
    scroll; the camera flies in and an iris opens onto the content. One WebGL renderer serves them all. Links to
    an anchor (#contact) land on the content, past its opener
  - Every section sits in 3D space: it comes up from depth tilted back as you scroll to it, lies flat while you
    read it, then tips away. Every section also has its own 3D model: contact (a site survey with a location pin),
    footer (a skyline of the structures we build), text + image / rich text (a steel space frame)
  - Page transitions: links to another page drop a dark curtain, and the next page opens with a quick iris
    (clicking Home inside the site uses the curtain; opening or refreshing `/` plays the full intro)
  - Every section has an entrance as it scrolls in: an orange line sweeps its top edge and its sheet number
    appears; labels type out, headings unveil, photos wipe in, cards flip up in 3D, stats flip like a split-flap
    board, lists slide in, the gallery rings swing up, the contact form folds open, the footer name draws across
  - Hero / page header: a three.js ribbed polycarbonate dome that assembles itself, follows the pointer and tilts with scroll
  - Numbers band: a steel truss that builds panel by panel as you scroll
  - Every main section has its own structure that assembles when it scrolls into view (views.js, one shared canvas):
    curved entrance canopy (About), pyramid skylight (Why us), covered walkway (Services), octagonal skylight
    (Applications), cantilever car porch (Projects), a steel shed built step by step with scroll (Process),
    geodesic dome line-work (call-to-action band)
  - Gallery: photos hung on counter-rotating 3D rings (drag to turn, click to open, arrow keys in the lightbox)
  - Cards tilt toward the pointer; project photos and images rotate into place with scroll
  - Colours and fonts still come from the editor's 🎨 Theme; reduced-motion users get a still version
- `/admin` still uses `components/site/SiteRenderer.jsx`, so the editor preview shows the original layout.

```
backend/    Express API + PostgreSQL (Neon) — content, images, enquiries, admin login
frontend/   Next.js 16 site (public pages) + /admin visual editor
```

## Run it

```bash
cd backend
npm install
npm run seed      # first time only: creates tables, admin user, uploads the 34 project photos, starter content
npm run dev       # API on http://localhost:5000
```

```bash
cd frontend
npm install
npm run dev       # site on http://localhost:3000, editor on http://localhost:3000/admin
```

Admin username/password are in `backend/.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`). Change the password from
**Settings → Account** in the editor, or edit `.env` and restart the backend.

## Editing the site (/admin)

It works like a Word document laid over the real website:

| Do this | Result |
| --- | --- |
| Click any text | Type to change it. The toolbar gives font, size, bold/italic/underline, colour, highlight, alignment, lists, links |
| Click an image | Image tools appear: replace, alt text, fill/fit, focus point, remove. Double-click opens the library |
| Drag an image onto another image | They swap places |
| Drag a photo from **🖼 Media** onto an image | Replaces it |
| Drag a photo (or an image on the page, or a file from your computer) onto empty space | It's placed there as a **free image** — drag it anywhere, resize from the corner, rotate, layer, add shadow |
| Hover a card / link / number | ← → ⧉ ✕ to reorder, duplicate or delete; “＋ Add …” to add more |
| Hover a section | Move up/down, add a free image, style (background, text colour, spacing, anchor), duplicate, hide, delete; “＋ Add section” below it |
| 🖥 ▭ 📱 | Preview desktop / tablet / phone layouts |
| 🎨 Theme | Brand colours, fonts, corner roundness (applies everywhere) |
| ⚙ Settings | Page names & Google title/description, create/delete pages, WhatsApp number, announcement bar, floating quote card, password |
| ✉ Enquiries | Messages sent from the contact form |
| 🕘 History | Every save keeps the previous version (last 40) — one click to restore |

**Ctrl+S** saves & publishes, **Ctrl+Z / Ctrl+Y** undo/redo. Nothing goes live until you save.

## How it fits together

- All content lives in PostgreSQL as JSON documents: `global` (header, footer, contact, theme) and `page:<slug>`.
  Images are stored in the `media` table and served from `/api/media/:id`.
- The public pages and the editor render the **same React components**; in the editor every text/image/list
  becomes editable, so what you see while editing is exactly what visitors get.
- The browser only talks to Next.js; `/api/*` is proxied to Express (`BACKEND_URL` in `frontend/.env.local`).
- HTML from the editor is sanitised on the server before it's stored.
- `npm run seed -- --force` resets the website content to the starter version (the old content stays in History).

## Deploying

### Vercel (two projects from the same repo)

Both folders already contain a `vercel.json`. Create **two** Vercel projects and set each one's **Root Directory**:

**1. Backend** — Root Directory `backend` (Framework preset: *Other*)

Environment variables:

| Name | Value |
| --- | --- |
| `DATABASE_URL_2` | your Neon connection string |
| `JWT_SECRET` | a long random string |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | the admin login |
| `FRONTEND_ORIGIN` | the frontend URL, e.g. `https://sharma-engineering.vercel.app` |

Every request goes to `api/index.js`, which runs the Express app as a serverless function
(`src/server.js` is only for running locally or on a normal server). Check `https://<backend>.vercel.app/api/health`.
Run `npm run seed` once from your computer if the database is empty.

**2. Frontend** — Root Directory `frontend` (Framework preset: *Next.js*)

| Name | Value |
| --- | --- |
| `BACKEND_URL` | the backend URL, e.g. `https://sharma-engineering-api.vercel.app` (no trailing slash) |

Redeploy the frontend after changing `BACKEND_URL` — it's read at build time for the `/api` proxy.

Notes: Vercel limits request bodies to 4.5 MB, so uploads are capped at 4 MB per image (the editor uploads one image per request).
Images are stored in Postgres, so nothing is lost between serverless invocations.

### Other hosts

- Backend: any Node host (Render, Railway, a VPS): `npm start`. Set the same variables as above.
- Frontend: any Node host: set `BACKEND_URL`, then `npm run build && npm start`.
