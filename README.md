# Construction Master by Spanwork

A React construction-management dashboard for tracking project schedules, RFIs,
submittals, daily logs, budgets, safety, punch items, and subcontractors.

## Run locally

Requirements:

- Node.js 20 or newer
- npm

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Commands

```bash
npm run lint   # TypeScript validation
npm run build  # Production build
npm run preview # Preview the production build
```

Project data is stored in browser `localStorage`. Use **Export Full Project** to
download a JSON backup and **Import Project Backup** to restore it.
