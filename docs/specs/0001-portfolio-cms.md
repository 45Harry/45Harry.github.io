# 0001 · Portfolio CMS

**Status**: Assumed  
**Date**: 2026-12-15  
**Authorized by**: Harry, during /develop; updated per Supabase instruction

## Owed decision

Whether the owner wants the CMS hosted separately from the portfolio and whether saving should publish through a repository workflow.

## Assumption built on

Build a separately branded CMS backed by Supabase Auth and Postgres. The portfolio page body is stored as one published HTML fragment; the public site reads it through the Supabase publishable key and row level security. The editor permits writes only for an authenticated user listed in `cms_admins`. On localhost, saves also sync the full page into `index.html`; remote edits are immediately reflected through the database. The CMS edits existing portfolio content and does not import projects from GitHub or GitLab.

## Code area

`index.html`, `admin.html`, `admin.css`, `admin.js`, `cms-server.mjs`, `package.json`, `supabase-config.js`, `supabase/schema.sql`, `CMS.md`.

## Requirements

- Open a separately branded CMS and preview the existing portfolio.
- Edit text, links, images, and project entries from the preview.
- Authenticate with Supabase Auth and enforce write access with database row level security.
- Store published portfolio content in Supabase; keep a static HTML fallback.
- Do not add repository projects to the portfolio automatically.
- Never expose a Supabase secret or service role key in browser code.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect Portfolio CMS: ratify Supabase backed editing and publishing` to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking `done`.
