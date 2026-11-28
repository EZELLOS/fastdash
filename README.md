# Agency OS — Digital Agency Management Platform

A modern, minimal **Pastel Purple & Clean White** SaaS internal management platform built for full-service Digital Agencies (Graphic Design, Video Production, Website Development, SEO, AEO, and Digital Marketing).

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, React Router
- **Styling**: Tailwind CSS v4 (custom pastel purple & lavender design tokens, IBM Plex Sans Thai + Inter)
- **Icons & Charts**: Lucide React, Recharts
- **Backend / Database**: Supabase (PostgreSQL, Auth, Storage, Row-Level Security) with built-in local persistent relational engine for instant out-of-the-box usage

## Modules Included (12 Modules)
1. **Dashboard** — Company KPIs, department/client/period filters, Work Overview tabs, Department Workload chart, Upcoming Schedule & Renewals, Live Activity Feed, Quick Actions
2. **Employee Management** — Directory CRUD, status tracking, Leave Requests & Approval workflow, Remaining Leave balance, Workload Capacity monitor
3. **Client Management** — Client directory, dedicated Client Profile (`/clients/:id`) with interactive Brand Guideline (HEX/RGB/CMYK copy, Thai/EN typography, design restrictions), linked Projects, Artworks, Content, Assets, Meetings, and Websites
4. **Graphic & Creative Management** — Gallery, 8-stage Workflow Board, Revision Quota & Version History tracker, Design Feedback with revision points, Version Comparison preview
5. **Planning & Content Management** — Content Calendar (Monthly / Weekly / Daily), 7-stage Workflow Pipeline, Duplicate Topic Prevention, Content Update Monitor, SEO & AEO AI Visibility Analytics
6. **Project & Task Management** — Project Dashboard, Task Kanban, Gantt Timeline, Subtasks, Task Dependencies, Comments, Approval Workflow & History
7. **Website Management** — Health Overview (Healthy/Warning/Critical/Offline), Live Status Ping, Domain & Hosting Expiry Tracker, Maintenance Checklist, 12-Step Website Launch Checklist, Content Collector
8. **Asset & Resource Center** — Central Asset Library, Agency File Naming Generator, Browser HTML5 Canvas Image Compressor & WebP Resizer, Brand Resources Hub, License Tracker
9. **Meeting & Communication** — Meeting Scheduler, AI Meeting Summary Generator, Discussion Points, Action Item Tracker with **1-click Convert to Task**
10. **Subscription Management** — Company & Client SaaS directory, Monthly/Annual Burn Rate, Category Expense Chart, Upcoming Renewals, Unused Services detector
11. **Notification Center** — Real-time centralized notification inbox & channel preferences (In-app, Web Push, Email, LINE)
12. **Settings & Administration** — Company Settings, RBAC User Roles & Permission Matrix, Supabase Status, JSON Backup/Reset, Audit Activity Logs

## Quick Start
```bash
npm install
npm run dev
```

## Connecting Supabase (Optional)
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Restart `npm run dev`.
