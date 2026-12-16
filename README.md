# 🚨 Incident Tracker (MERN)

A small full-stack app for logging, triaging and resolving production incidents. Built for DevOps/SRE-style teams who otherwise track outages in chat threads and lose history.

## Features
- Report incidents (title, affected service, description, severity)
- Update status: `open → investigating → resolved` (resolution timestamp set/cleared automatically)
- Edit and delete incidents
- Filter by status / severity and search by title or service (debounced)
- Live summary counts (open, investigating, resolved, critical)
- Validation on client **and** server; consistent JSON error responses

## Tech stack
MongoDB + Mongoose · Express.js · React 18 (Vite) · Node.js · Jest + Supertest + mongodb-memory-server

## Architecture
```
client/ (React, Vite)                 server/ (Express)
  App.jsx  ── state, data loading        routes/       URL → controller
  components/ presentational UI          controllers/  request handling + business rules
  api.js   ── fetch wrapper              models/       Mongoose schema + validation + hooks
        │  /api proxy (dev)              middleware/   id validation, central error handler
        └────────────► REST API ───────► MongoDB
```
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/incidents?status=&severity=&q=` | List / filter / search |
| GET | `/api/incidents/stats` | Counts grouped by status and severity |
| GET | `/api/incidents/:id` | Fetch one |
| POST | `/api/incidents` | Create |
| PUT | `/api/incidents/:id` | Update |
| DELETE | `/api/incidents/:id` | Delete |

Design decisions: whitelisted fields on write (no mass-assignment), regex-escaped search, centralized error handling (400 validation / 404 / 500), compound index on `status, severity, createdAt`.

## Setup
Prerequisites: Node 18+, MongoDB running locally (or an Atlas URI).
```bash
# Server
cd server
cp .env.example .env      # edit MONGO_URI if needed
npm install

# Client
cd ../client
npm install
```

## Run
```bash
# terminal 1
cd server && npm run dev      # http://localhost:5001
# terminal 2
cd client && npm run dev      # http://localhost:5173
```

## Tests
```bash
cd server && npm test
```
Covers: create + defaults, validation errors, enum validation, field whitelisting, filters/search (incl. regex-literal search), `resolvedAt` lifecycle, 404/400 id handling, delete, stats, malformed JSON, unknown route. Tests use an in-memory MongoDB (the binary downloads on first run).

## Known limitations
- No authentication / multi-user ownership
- List capped at 200 items, no pagination
- No real-time updates (refresh on action only)
- No client-side automated tests (manual QA only)
- Frontend validation mirrors, but is not generated from, the server schema

## Screenshots
![Dashboard](screenshots/dashboard.png)
![Validation error](screenshots/validation.png)
![Filtered list](screenshots/filtered.png)
![Tests passing](screenshots/tests.png)

## AI development experience — Code0
> ⚠️ Fill this section with what you **actually** did. Replace every placeholder; keep only entries that are true.

**Overall:** _How you used Code0 (e.g. chat vs. inline edits), what worked, what didn't._

| # | Task | Prompt / how Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | Understand create-incident flow | Traced the request from the React form through the API, controller and Mongoose model to MongoDB | Read the referenced files, checked DevTools (POST returned 201, no `status` in payload, response had `status: "open"`), confirmed the document in Atlas | Explanation was accurate |
| 2 | Edge-case tests | Added two tests: title over 120 characters returns 400, and stats returns empty objects with no incidents. It matched the existing test style and ran the suite. | Reviewed the diff (only the test file changed, 10 lines added), ran `npm test` myself (13 passing), and temporarily raised the title `maxlength` to 500 to confirm the new test fails, then restored it | Tests went from 11 to 13 |
| 3 | Debug route order | Diagnosed why the stats endpoint returned 400: Express matches routes in declaration order, so /:id captured /stats | Temporarily moved /stats below /:id, reproduced both failing stats tests, confirmed the Invalid incident id error, restored the route order and verified all 13 tests passed. | Bug reproduced, understood and fixed |
| 4 | Add and review tests | Identified missing edge cases in the incidents API and added seven tests covering defaults, empty POST bodies, GET by ID, invalid update status, protected resolvedAt updates and missing DELETE records. | Reviewed all seven tests, checked that existing tests were preserved and only the test file changed. Ran the test suite and confirmed 20 passing. | Test coverage increased from 13 to 20 |


AUTHOR
===========================================================

Project Developed By:

Name       : P. Manikanta

Project    : Incident Tracker – Incident Management System
