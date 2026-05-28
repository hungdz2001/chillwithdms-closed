# Shared Memories Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make pinned memory messages visible to every visitor instead of only the current browser.

**Architecture:** Reuse the existing Cloudflare Worker and D1 database. Add a `memories` table plus `GET /memories` and `POST /memories`; the static frontend reads from and writes to those endpoints, with localStorage only as a graceful fallback.

**Tech Stack:** Plain HTML/CSS/JS, Node `node:test`, Cloudflare Workers, Cloudflare D1, Wrangler.

---

### Task 1: Contract Tests

**Files:**
- Modify: `tests/page-contract.test.mjs`
- Modify: `tests/worker-contract.test.mjs`

- [ ] Add frontend tests that require `requestSharedMemories`, `submitSharedMemory`, and normalized memory sorting/limits.
- [ ] Add Worker tests for `GET /memories`, `POST /memories`, invalid payload rejection, and newest-first output.
- [ ] Run `npm test` and confirm the new tests fail because the endpoints/helpers are missing.

### Task 2: Worker Routes And Schema

**Files:**
- Modify: `worker/src/index.js`
- Modify: `worker/schema.sql`

- [ ] Add `memories` table with `id`, `name`, `message`, `mood`, and `created_at`.
- [ ] Implement `GET /memories` returning at most 20 newest valid entries.
- [ ] Implement `POST /memories` with sanitization, allowed moods, message required, and max lengths.
- [ ] Preserve the existing `/count` routes.
- [ ] Run Worker contract tests until they pass.

### Task 3: Frontend Shared Memory Flow

**Files:**
- Modify: `script.js`
- Modify: `index.html`
- Modify: `tests/page-contract.test.mjs`

- [ ] Change the copy so the memory section no longer says messages only live in the current browser.
- [ ] On load, fetch shared memories and render them; if the API fails, render local memories with an offline status.
- [ ] On submit, post to `/memories`; on success render the shared response and clear the form; on failure keep the local fallback.
- [ ] Export frontend helpers used by tests.
- [ ] Run page contract tests until they pass.

### Task 4: Deploy And Verify

**Files:**
- Modify: `worker/schema.sql`
- Commit all changed files.

- [ ] Run `npm test`.
- [ ] Run `wrangler d1 execute chillwithdms-counter-db --remote --file=./schema.sql`.
- [ ] Deploy Worker with `wrangler deploy`.
- [ ] Push the frontend commit to GitHub.
- [ ] Verify `POST /memories` and `GET /memories` on the live Worker, then verify `https://chillwithdms.io.vn/` contains the new shared-memory code.
