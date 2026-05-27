# Chill With DMS Closed Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone static page for `chillwithdms.io.vn` that says the site has stopped operating and gives visitors a few friendly local-only interactions.

**Architecture:** A plain static site with `index.html`, `styles.css`, and `script.js`, plus one local visual asset under `assets/`. JavaScript exposes small pure helpers for tests and initializes DOM interactions on load.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Node's built-in `node:test`, Cloudflare Pages-compatible static hosting.

---

### Task 1: Test Contract

**Files:**
- Create: `package.json`
- Create: `tests/page-contract.test.mjs`

- [x] **Step 1: Write the failing test**

The test checks that the page files exist, that the required user-facing message is present, that the generated hero asset is referenced, and that JavaScript helper functions behave safely.

- [x] **Step 2: Run test to verify it fails**

Run: `node --test tests/page-contract.test.mjs`
Expected: FAIL because `index.html` and `script.js` do not exist yet.

### Task 2: Static Page

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `script.js`
- Create: `assets/memory-lights.png`

- [ ] **Step 1: Generate the project visual asset**

Create a warm, non-text bitmap hero image suitable for the closed-page background and save it as `assets/memory-lights.png`.

- [ ] **Step 2: Implement the HTML/CSS/JS**

Build a responsive single-page experience with the required stopped-operation message, local-only memory form, light toggle, confetti, and easter egg.

- [ ] **Step 3: Run tests**

Run: `node --test tests/page-contract.test.mjs`
Expected: PASS.

### Task 3: Deployment Readiness

**Files:**
- Create: `README.md`

- [ ] **Step 1: Add deployment notes**

Document Cloudflare Pages settings and the custom domain DNS direction.

- [ ] **Step 2: Verify local rendering**

Run a static server and open the site locally or inspect HTTP output.

- [ ] **Step 3: Initialize Git repository**

Run `git init`, commit the static site, and prepare it for pushing to GitHub under `hungdz2001/chillwithdms-closed`.
