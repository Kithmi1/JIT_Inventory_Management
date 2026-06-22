# JITMaster Frontend

This folder contains a Next.js + Tailwind CSS frontend scaffold for the Smart Inventory Management System (Admin role flow).

Quick start:

1. Install dependencies

```bash
cd JITMaster-frontend
npm install
```

2. Run dev server

```bash
npm run dev
```

Open http://localhost:3000 to view the role selection. Click a role to open the login page.

Notes:
- Pages: `/` role selection, `/login?role=Admin` login form.
- Tailwind is configured via `tailwind.config.js` and `postcss.config.js`.
