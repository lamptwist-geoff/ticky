# ticky

A simple, visual ticketing & planning app for tracking incoming requests
(analysis, coding, bug fixes, questions, …). Built on the LampTwist App-Template
(React/Vite + Django REST + Clerk + Docker/Coolify).

## What you can do

- **Kanban board** — drag requests across **New → To do → In progress → Blocked → Done**.
- **Planning view** — your open work grouped by when it's due: Overdue / Today /
  This week / Next week / Later / No date. Your overview for the coming days/weeks.
- **All tickets** — searchable, filterable table (type, status, priority, requestor).
- **Requestors** — every ticket has a requestor; manage them on their own page, or
  add one inline while creating a ticket.
- **Assignees** — assign a ticket to a team member, or **"take it"** yourself.
- **Terminal UX** — a `⌘K` / `Ctrl+K` command palette, `n` to create a ticket, a
  VS Code-style status bar, and a CLI/terminal visual theme.
- **Public submission** — a friendly, no-login form at **`/submit`** (built for
  non-technical people) so others can file a request themselves, **with optional
  screenshot uploads**. Submissions land **unassigned** in the **New** column for triage.
- **Dark / light mode**, and the same Clerk SSO auth as the rest of the LampTwist apps.

Each ticket has: title, description, **type** (analysis / coding / bug fix / feature /
question / other), **status**, **priority** (low → urgent), **requestor**,
**assignee**, and a **due date**.

## Quick start (local, zero external setup)

Locally, ticky runs **without Clerk and without PostgreSQL**: it falls back to a
SQLite file and a dev auth bypass (see [Auth & dev mode](#auth--dev-mode)). The
committed `.env` files already enable this.

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv/Scripts/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo        # optional: sample tickets + requestors
python manage.py runserver 8010   # any free port
```

### Frontend

```bash
cd frontend
npm install
npm run dev                       # Vite picks a free port (e.g. 5173)
```

Then open the Vite URL. The frontend talks to the backend via `VITE_API_URL`
(in `frontend/.env`) — point it at whatever port the backend is on.

> The default template ports are backend `8000` / frontend `5173`. If those are
> taken (e.g. other apps running), pick free ones and update `VITE_API_URL`.

## Auth & dev mode

The template authenticates with **Clerk** (Google SSO) and protects every API with
a JWT. To make local use frictionless, ticky adds an **opt-in dev mode**:

| | Local dev (default) | Production |
|---|---|---|
| `backend/.env` → `DEV_AUTH_BYPASS` | `True` | unset / `False` |
| Backend auth | every request = local `dev` superuser | Clerk JWT required |
| `frontend/.env` → `VITE_CLERK_PUBLISHABLE_KEY` | empty | set (`pk_live_…`) |
| Frontend | skips Clerk, logs in as `Dev` | real Clerk SSO |
| Database (`DB_HOST`) | empty → **SQLite** | set → **PostgreSQL** |

`DEV_AUTH_BYPASS` is opt-in via an explicit env var and must **never** be enabled in
production — it disables authentication entirely.

## API

Authenticated (Clerk JWT, or dev bypass locally):

| Method | Endpoint | Purpose |
|---|---|---|
| `GET/POST` | `/api/tickets/` | List (filter: `status`, `type`, `priority`, `requestor`, `source`, `search`) / create |
| `GET/PATCH/DELETE` | `/api/tickets/{id}/` | Retrieve / update (incl. board moves) / delete |
| `GET` | `/api/tickets/stats/` | Counts by status/type, overdue, due-this-week, … |
| `POST` | `/api/tickets/{id}/assign_me/` | "Take it" — assign the ticket to the current user |
| `GET` | `/api/members/` | List assignable team members |
| `POST/DELETE` | `/api/tickets/{id}/attachments/[{att}/]` | Add / remove screenshots |
| `GET/POST` | `/api/requestors/` | List / create requestors |
| `GET/PATCH/DELETE` | `/api/requestors/{id}/` | Manage a requestor |

Public (no auth, rate-limited):

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/public/tickets/` | Submit a ticket (name, email, type, title, description). Lands in **New**, `source=public`. |

When creating/updating a ticket you can attach a requestor by `requestor_id`, or
create one inline with `requestor_name` (+ optional `requestor_email`).

## Project structure (added on top of the template)

```
backend/tickets/                 # the ticketing app
  models.py                      # Requestor, Ticket
  serializers.py                 # Ticket + Requestor + PublicTicket serializers
  views.py                       # TicketViewSet (+stats), RequestorViewSet, public create
  urls.py                        # DRF router + /public/tickets/
  admin.py                       # Django admin for both models
  management/commands/seed_demo.py
backend/users/dev_auth.py        # DEV-only auth bypass
frontend/src/
  contexts/TicketsProvider.jsx   # data + create/edit modal state
  components/AppShell.jsx        # sidebar + header + global ticket modal
  components/TicketModal.jsx, TicketCard.jsx, RequestorPicker.jsx
  components/ui/{badge,textarea,select,dialog}.jsx
  pages/{BoardPage,PlanningPage,TicketsPage,RequestorsPage,SubmitPage}.jsx
  lib/{api,constants,dates,devMode}.js
```

## Deployment (Coolify)

Deploy exactly like any App-Template app (Docker Compose → Coolify; see the bottom
of this file's git history / the template docs). For ticky specifically:

1. Set `DEBUG=False` and **do not** set `DEV_AUTH_BYPASS` (the app refuses to start
   if the bypass is on while `DEBUG=False`).
2. Set `VITE_CLERK_PUBLISHABLE_KEY` (build-time) and the backend `CLERK_*`,
   `SECRET_KEY`, `DB_*`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` vars.
3. **Clerk JWT claims:** the backend reads `email` (and `first_name`/`last_name`)
   from the token. Add these to your Clerk **JWT/session-token template** — they
   are not present in a default Clerk session token, and without them logins fail.
4. Optionally tune `PUBLIC_SUBMIT_RATE` (default `60/hour`) to rate-limit the
   public submission endpoint.
5. Migrations run automatically on deploy via the backend entrypoint.
6. The public form is served by the frontend at `/submit`; use **"Share request
   form"** in the sidebar to copy the link for people who should file requests.
7. **Uploads:** ticket screenshots default to local disk under `MEDIA_ROOT` (the
   compose file mounts a `ticky_media` volume + nginx proxies `/media/`). For a
   durable, volume-free option, set **`GS_BUCKET_NAME`**, `GS_LOCATION`, and
   `GS_CREDENTIALS_B64` (base64 of a service-account JSON) to store uploads in
   **Google Cloud Storage** instead. Set these as env vars — never commit the
   credential. Uploads are served as signed URLs.

## Secrets

See [`CLAUDE.md`](./CLAUDE.md) — never commit credentials. `.env` files are
gitignored and contain only local-dev values (the local `SECRET_KEY` is a throwaway).
