# Farewell Counter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old confetti greeting with a polished farewell effect and store a global click total.

**Architecture:** Keep GitHub Pages as the static frontend. Add a Cloudflare Worker backed by D1 for `GET /count` and `POST /count`; frontend calls it when configured and degrades gracefully when it is not.

**Tech Stack:** Plain HTML/CSS/JS, Node `node:test`, Cloudflare Workers, Cloudflare D1, Wrangler.

---

### Task 1: Frontend Contract Tests

**Files:**
- Modify: `tests/page-contract.test.mjs`

- [ ] Add tests that require the counter elements in `index.html`, new farewell-effect CSS classes in `styles.css`, and JS helpers `formatGlobalCount`, `generateFarewellPieces`, and `createFarewellBurst`.
- [ ] Run `node --test tests/page-contract.test.mjs` and confirm the new tests fail because the feature is not implemented.

### Task 2: Worker Contract Tests

**Files:**
- Create: `tests/worker-contract.test.mjs`
- Create: `worker/src/index.js`

- [ ] Add tests that import `worker/src/index.js` and use a mock D1 database.
- [ ] Cover `GET /count`, `POST /count`, `OPTIONS`, disallowed methods, and unknown routes.
- [ ] Run `node --test tests/worker-contract.test.mjs` and confirm it fails because the Worker is not implemented.

### Task 3: Frontend Implementation

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `script.js`
- Modify: `package.json`

- [ ] Add a counter block near the hero actions and a `<meta name="dms-count-api">` placeholder.
- [ ] Replace the confetti layer with a farewell layer and implement animated notes, ribbons, and rings.
- [ ] Add resilient API calls for `GET /count` and `POST /count`.
- [ ] Export JS helpers used by tests.
- [ ] Run `node --test tests/page-contract.test.mjs` and confirm the frontend tests pass.

### Task 4: Worker Implementation

**Files:**
- Modify: `worker/src/index.js`
- Create: `worker/schema.sql`
- Create: `worker/package.json`
- Create: `worker/wrangler.toml`
- Modify: `package.json`

- [ ] Implement CORS, JSON responses, D1 row initialization, `GET /count`, and atomic-ish `POST /count`.
- [ ] Add D1 schema for the `counters` table and seed row.
- [ ] Add npm scripts for frontend tests and Worker tests.
- [ ] Run `node --test tests/worker-contract.test.mjs` and confirm the Worker tests pass.

### Task 5: Deploy And Wire API

**Files:**
- Modify: `worker/wrangler.toml`
- Modify: `index.html`

- [ ] Install Wrangler if needed.
- [ ] Log in to Cloudflare if needed.
- [ ] Create the D1 database, patch `database_id`, run the schema remotely, and deploy the Worker.
- [ ] Put the Worker URL into `index.html`.
- [ ] Run all tests, commit, push, and verify GitHub Pages plus the Worker endpoint.
