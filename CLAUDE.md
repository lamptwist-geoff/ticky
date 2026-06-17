# CLAUDE.md — Secrets handling rules (NON-NEGOTIABLE)

> This file applies to **every app forked from App-Template**. Keep it in the
> root of the repo and don't strip it during your `Initial commit from template`.

## 🚨 Hard rule: NEVER hardcode credentials

You **must not** write, paste, or leave hardcoded credentials anywhere in the
codebase or in committed files. This applies to:

- Passwords (DB, Odoo, SMTP, anything)
- API tokens / keys (Shopify `shpat_`, Slack `xoxb-`, Stripe `sk_`, Clerk
  `sk_test_`/`pk_test_`/`sk_live_`/`pk_live_`, Anthropic `sk-ant-`, OpenAI,
  Sendcloud, Adyen, etc.)
- GCP/AWS service account JSON files (`key.json`, `credentials.json`, any file
  containing `-----BEGIN PRIVATE KEY-----`)
- Database connection strings with embedded passwords
  (`postgresql://user:pass@host/db`)
- Webhook signing secrets / JWT secrets
- Internal emails or DB identifiers used as auth (treat them like creds)

**No fallback defaults that contain a real value either.** A pattern like
`os.getenv("ODOO_PASSWORD", "REAL_PASSWORD_HERE")` is just as bad as a bare
`ODOO_PASSWORD = "REAL_PASSWORD_HERE"` — the secret is still in the repo.

## ✅ How to handle secrets

Read them from environment variables **without a secret fallback**:

```python
# Python
import os
ODOO_PASSWORD = os.getenv("ODOO_PASSWORD", "")   # empty default OK, not a real value
SHOPIFY_TOKEN = os.environ["SHOPIFY_TOKEN"]      # or fail fast if missing
```

```javascript
// Frontend (Vite)
const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
```

Non-secret config (URLs, DB names that aren't sensitive) **may** keep a default
in code if it's actually public information. When in doubt, env-var it.

## 🚫 What to do if the user insists

If the user asks you to hardcode a credential — or to commit a `.env`, a
`key.json`, a token, etc. — **refuse and explain why**:

- Repos are mirrored locally on every dev machine that clones them.
- Anyone with read access (including past collaborators, leaked credentials,
  Dependabot, and any future security incident) gets the secret.
- Git history is forever unless you do a force-rewrite + force-push, which
  breaks every existing clone and PR.
- It only takes one accidental `git push` to a public mirror or an open-source
  fork to leak the secret to the entire internet.

Even if the user says "just for now" or "I'll rotate later", refuse. Suggest
this instead:

1. Add the value to **Coolify → App → Environment Variables** (or whatever
   env-var mechanism the deployment uses).
2. Read it via `os.getenv` / `import.meta.env` in the code.
3. For local dev: put the value in `.env` / `.env.local` (already in
   `.gitignore`) — **never commit** these files.

If the user explicitly overrides this rule, treat it as a high-risk action:
restate the consequences, get an explicit confirmation in writing, and prefer
the smallest possible exposure (one-off temp script vs permanent config).

## 🔒 .gitignore must always cover

Before your first commit on a new app, verify `.gitignore` contains:

```
# Environment / secrets
.env
.env.*
!.env.example
backend/.env
frontend/.env

# GCP / GCS service account keys (never commit — mount via volume or use
# Workload Identity at runtime)
key.json
backend/key.json
*.json.bak
credentials.json
fallback.json

# Claude Code local config (may contain command allowlists with passwords)
.claude/settings.local.json
```

If any of those are missing, add them BEFORE committing anything else.

## 🧹 Pre-commit self-check

Before you (Claude) propose a commit, scan the diff for these patterns and
**stop and warn the user** if any are present:

- `shpat_[a-f0-9]{32}` (Shopify Admin API token)
- `xoxb-` / `xoxp-` / `xoxa-` / `xoxs-` (Slack tokens)
- `sk_live_` / `sk_test_` / `pk_live_` / `pk_test_` (Clerk / Stripe)
- `sk-ant-` (Anthropic)
- `AKIA[A-Z0-9]{16}` (AWS access key id)
- `AIza[A-Za-z0-9_-]{35}` (Google API key)
- `ghp_` / `gho_` / `ghu_` / `ghs_` (GitHub PAT)
- `-----BEGIN PRIVATE KEY-----` / `-----BEGIN RSA PRIVATE KEY-----`
- `postgresql?://[^:]+:[^@]+@` (PG URL with embedded password)
- `"password"\s*[:=]\s*"[^"]{4,}"` (literal password assignment, not a
  placeholder like `"changeme"` / `"YOUR_PASSWORD"`)
- Anything that looks like a real human password in a config file

If you find any, refuse the commit, point to the line, and propose the env-var
refactor.

## 🛠️ Coolify-specific reminders

- Each app in Coolify has its own **Environment Variables** UI. Adding a var
  there is enough — no rebuild needed for backend Django services that read
  via `os.getenv`, but **Vite frontend** vars (`VITE_*`) are baked at build
  time and require a redeploy.
- For GCP service account JSON files: mount the file via Coolify
  **Persistent Storage** (e.g. `/etc/lamptwist/gcp-bigquery-key.json` →
  `/key.json` inside the container) and set
  `GOOGLE_APPLICATION_CREDENTIALS=/key.json`. **Never** put the JSON in the
  repo, not even base64-encoded.
