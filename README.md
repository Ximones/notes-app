# Notes Manager

A full-stack text-based note management web application built with **Vue 3**, **Node.js / Express**, and **SQLite**, styled with a **Pressed Stationery** aesthetic inspired by Japanese Hobonichi planners and low-contrast soft neumorphism.

<!-- Replace with your deployed URL before submission -->
> **Live Demo:** _Coming soon (deploy frontend & backend to add live URL)_

---

## Features

- **Full CRUD Operations:** Create, view, update, and delete text-based notes persisted in SQLite.
- **Markdown Editor & Live Preview:** Built-in formatting toolbar supporting headings, **bold** (`Ctrl+B`), *italic* (`Ctrl+I`), fenced code blocks, interactive checklists, and sanitized links, paired with a `Write` / `Preview` segmented toggle.
- **Live Search:** Filter notes in real time by title or content.
- **Multiple Layout Views:** Switch between a 2-column **Grid** view and a 1-column **List** view (persisted in `localStorage`).
- **Delete Confirmation Dialog:** Accessible in-app confirmation modal displaying the note title, with Escape-key and backdrop cancel support.
- **Light & Dark Themes:** Toggle between **Tomoe Cream & Vermilion** (Light) and **Midnight Sumi** (Dark) with pre-paint theme loading to prevent flicker and contrasting hover states.
- **Docker Support (Bonus):** Multi-container `docker-compose.yml` running the Express API with a persistent SQLite volume behind an Nginx-served Vue frontend.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Vue.js 3 (JavaScript, `<script setup>`), Vite, Tailwind CSS v4 |
| **Markdown** | `marked` (GFM), `dompurify` (XSS sanitization) |
| **Backend** | Node.js, Express 5, `cors` (ES Modules) |
| **Database** | SQLite (`sqlite`, `sqlite3`) |
| **Containerization** | Docker, Docker Compose, Nginx |

---

## Project Structure

```text
notes-app/
├── backend/
│   ├── db.js                  # SQLite connection & schema initialization
│   ├── server.js              # Express RESTful API & validation middleware
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── NoteForm.vue       # Markdown editor, toolbar, Write/Preview
│   │   │   ├── NoteCard.vue       # Rendered Markdown preview & actions
│   │   │   └── ConfirmDialog.vue  # Accessible delete confirmation modal
│   │   ├── services/
│   │   │   └── api.js             # Async/await fetch client for REST API
│   │   ├── utils/
│   │   │   └── markdown.js        # Safe Markdown renderer & checklist helper
│   │   ├── App.vue                # Main planner shell, search, views, theme
│   │   ├── main.js
│   │   └── style.css              # Design tokens, neumorphic & Markdown CSS
│   ├── index.html
│   ├── nginx.conf
│   ├── vite.config.js
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js 22+ and npm (or Docker Desktop for containerized startup)

### Option 1: Run Locally

1. **Start the Backend API**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   The API runs at `http://localhost:3000` and automatically creates `backend/notes.db`.

2. **Start the Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open the local Vite URL (default `http://localhost:5173`).

### Option 2: Run with Docker Compose

```bash
docker compose up --build -d
```

- **App (Nginx + Vue frontend):** `http://localhost:8080`
- **API (Express backend):** `http://localhost:3000`
- SQLite data is persisted in the `notes-data` Docker volume.
- Stop containers while keeping saved notes: `docker compose down` (or `docker compose down -v` to also reset the database volume).

### Environment Variables

See `backend/.env.example` and `frontend/.env.example`:

- **Backend:** `PORT` (default `3000`), `DB_PATH` (default `./notes.db`), `CORS_ORIGIN` (optional comma-separated origins)
- **Frontend:** `VITE_API_URL` (default `http://localhost:3000/api/notes`)

---

## REST API Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Service health check | `200 OK` |
| `GET` | `/api/notes` | List all notes (newest updated first) | `200 OK` |
| `GET` | `/api/notes/:id` | Fetch a single note by ID | `200 OK` |
| `POST` | `/api/notes` | Create a new note (`title`, `content`) | `201 Created` |
| `PUT` | `/api/notes/:id` | Update an existing note | `200 OK` |
| `DELETE` | `/api/notes/:id` | Delete a note by ID | `204 No Content` |

Invalid IDs, missing/whitespace-only fields, or malformed JSON return `400 Bad Request`; missing records return `404 Not Found`.

---

## Development Process

AI tools were used throughout development to verify requirements, refine edge cases, and iterate on visual design decisions. Below are examples of how AI outputs were evaluated and refined.

### Example 1: Establishing the "Hobonichi + Neumorphism" Design System
* **Prompt:** *"What about the design, I wish for a Japanese Hobonichi feel + Neumorphism. But I don't have an idea for the color yet. I want to implement the design first for current functions without adding new features."*
* **AI Output:** Proposed three custom palettes tailored for low-contrast neumorphism (**Tomoe Cream & Vermilion**, **Matcha & Washi**, and **Midnight Sumi**) along with CSS tokens (`neu-raised`, `neu-inset`, `paper-grid`) and a strict UI-only redesign prompt.
* **How I Modified / Verified It:** I selected **Tomoe Cream & Vermilion** for Light Mode and **Midnight Sumi** for Dark Mode, applied the tokens to the existing app, and visually inspected both themes in the browser to verify contrast, shadow depth, and readability.
* **Why I Made Those Changes:** Pure white (`#FFFFFF`) and pure black (`#000000`) break neumorphic shadows and feel harsh. Warm, mid-tone paper and charcoal bases preserve both the calm analog stationery aesthetic and clear 3D depth in both light and dark modes.

---

### Example 2: Diagnosing & Fixing Visual Clutter in the Editor Card
* **Prompt:** *(Shared a screenshot of the updated "New Note" card with the Markdown toolbar)* *"It seems weird about the buttons on the card."*
* **AI Output:** Identified three visual clashes causing the card to feel busy:
  1. The paper grid extended behind the entire card, clashing with the 3D shadows of the inputs and buttons.
  2. Six separate raised circular toolbar buttons plus two raised `Write`/`Preview` pills created competing shadows ("shadow soup").
  3. The long Markdown cheat-sheet placeholder cluttered the writing canvas.
* **How I Modified / Verified It:** I isolated the `.paper-grid` background strictly to the writing area, flattened the six formatting icons so they only show tactile feedback on hover, merged `Write` and `Preview` into a single inset segmented control, and shortened the placeholder back to *"Write your note here..."*. I then re-verified the layout in both themes.
* **Why I Made Those Changes:** Neumorphism relies on smooth, uncluttered surfaces to look natural. Removing unnecessary 3D elevation from secondary toolbar icons restored visual hierarchy and brought back the calm Hobonichi stationery feel.

---

### Example 3: Auditing Core Functionality & Component Architecture Before Styling
* **Prompt:** *"Proceed each one by one. Ask me to test and request to proceed when done (tell me how it works and how to test). Ignoring the UI design, focus on functionality first: 1. Verify each requirement, 2. Verify each feature, 3. Verify the tech stack."*
* **AI Output:** Audited the existing codebase step by step and flagged concrete issues—including a working-directory-dependent SQLite path (`./notes.db`), SQLite UTC timestamps parsing as local time, `window.confirm()` reliability limitations, missing `req.body`/ID validation on the Express API, and a monolithic `App.vue`.
* **How I Modified / Verified It:** I verified each fix stage by stage locally (CRUD smoke tests, restart persistence checks, invalid payload `400`/`404` checks, and `vite build`), splitting the frontend into modular Vue 3 components (`NoteForm.vue`, `NoteCard.vue`, `ConfirmDialog.vue`) and adding a compact view removal pass later when 3 columns proved too cramped.
* **Why I Made Those Changes:** Locking down reliable CRUD operations, clean API error handling, and modular Vue components before investing in visual design prevented regressions and made later UI iterations fast and safe.
