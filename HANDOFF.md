# Fastflow — Project Handoff & AI Developer Guide

> **For the next AI / Developer:** Read this file completely before making any edits. It documents the architecture, live infrastructure, data sync model, design system, and critical constraints of **Fastflow (Digital Agency OS)**.

---

## 1. Project Overview
- **App Name:** Fastflow — Digital Agency Management Platform (for an 8-person Thai SEO/AEO & Web Agency team)
- **Primary Language:** Thai UI (`th`), English code/identifiers
- **GitHub Repo:** `https://github.com/EZELLOS/fastdash.git` (branch: `main`)
- **Production URL:** `https://fastflow-work.vercel.app/` (planned custom domain: `fastflow.fastclick.co.th`)
- **Auto-Deploy:** Pushing to `origin main` triggers automatic Vercel production deployment.

---

## 2. Tech Stack & Commands
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Lucide React
- **Backend / DB:** Supabase (PostgreSQL + Realtime + Supabase Auth)
- **Serverless APIs:** Vercel Functions in `/api/*.ts` (mirrored locally in `vite.config.ts` for dev)
- **Host OS Note (Windows PowerShell 5.1):**
  - PowerShell ExecutionPolicy blocks `npm.ps1`/`npx.ps1` → always use **`npm.cmd`** and **`npx.cmd`**.
  - Do NOT use `&&` in PowerShell 5.1 → use `;` and check `$LASTEXITCODE`.
  - **Build verification command:** `npm.cmd run build` (`tsc -b && vite build`)
  - **Dev server:** `npm.cmd run dev`

### Environment Variables (Never commit `.env.local`)
Configured locally in `.env.local` (gitignored) and in Vercel Production Environment Variables:
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase publishable/anon key

---

## 3. Data Architecture & Supabase Sync
All agency state lives in a single React Context (`src/store/AgencyContext.tsx`) backed by **Supabase Real-time** (`src/lib/supabaseSync.ts`) with `localStorage` fallback when offline.

### Database Tables (Migrations already applied in Supabase)
- `supabase/migrations/003_realtime_collections.sql`:
  - `public.agency_collections (collection_key text primary key, data jsonb, updated_at timestamptz)`
  - Stores collections as JSONB arrays/objects (`clients`, `websites`, `contentItems`, `keywords`, `credentials`, `reminders`, `settings`, `tasks`, `projects`, `employees`, `notifications`, `subscriptions`, `meetings`, `artworks`, etc.)
  - Real-time subscription syncs updates across all team browsers instantly.
  - Header displays a live sync status pill (`ซิงก์ออนไลน์แล้ว` / `กำลังบันทึก...`).
- `supabase/migrations/004_security_rls_and_vault.sql`:
  - Strict RLS policies + `public.encrypted_vault` table (legacy AES-256-GCM encrypted credentials backup; `CredentialsPage.tsx` includes a 1-click restore modal using `src/lib/vaultCrypto.ts`).

### Authentication & Live Login Gate
- `src/App.tsx` wraps routes inside `AgencyProvider` → `AppShell`.
- **Login Gate Toggle:** Controlled live without editing code via `db.settings.siteControl.requireLogin` (Settings → Site Builder → ตั้งค่าเว็บ & Login). Currently `false` for open team testing.
- **Public / Standalone Routes:**
  - `/portal/:clientId` (`ClientPortalPage.tsx`) — Client-facing view (always accessible without internal login).
  - `/login` (`LoginPage.tsx`) — Direct Supabase Auth login page.
  - `/builder/:pageId` (`PageBuilderEditor.tsx`) — Full-screen Elementor Pro visual page builder.

---

## 4. Serverless APIs (`/api`)
`vercel.json` excludes `/api/` from SPA rewrites (`"/((?!api/).*)"`). Local dev mirrors these in `vite.config.ts`.
1. `api/seo-audit.ts` — Fetches a live URL and runs On-Page SEO & AEO structural audit (used by `LiveUrlAuditModal.tsx`).
2. `api/keyword-ideas.ts` — Live Thai Google Autocomplete & question/modifier keyword ideation (used by `KeywordsPage.tsx`).
3. `api/check-uptime.ts` — Real batch HTTP status & response-time checker for client websites (used by `WebsitesPage.tsx`).

---

## 5. Key Features & File Map

### Core Active Pages (`src/pages/`)
- `DashboardPage.tsx` — **My Workspace**: Customizable widget grid with iOS-style FLIP pointer drag-and-drop (`src/lib/workspaceConfig.ts`), 4 Role Presets (default: `SEO / AEO Specialist`), and **Morning Briefing** summary strip.
- `ContentPage.tsx` — **บทความ AEO / SEO**: Brand cards with mini donut progress pies, independent `manageContent` flag, New vs. Rewrite sub-tabs, Bulk Paste from Google Sheets, and Rank Math-style SEO/AEO Analyzer modal (`src/components/ArticleSeoModal.tsx` + `src/lib/seoAnalyzer.ts`: Thai typo checker, E-E-A-T checks, Internal Link suggester, 1-click Article/FAQ Schema JSON-LD generator, English URL slug generator, auto-save).
- `KeywordsPage.tsx` — **Keyword Ideation & Quick Win Planner** (`src/lib/keywordPlanner.ts`, `api/keyword-ideas.ts`): Free live keyword ideas, nullable Vol/KD columns, Quick Win scoring, 1-click send to Content Planner.
- `WebsitesPage.tsx` — **จัดการเว็บไซต์ลูกค้า**: Hybrid Daily Website Status Matrix with multi-month persistence, Detail Modal (Domain/Host/SSL/Notes), 30/15/7-day expiry alerts (`src/lib/expiryAlerts.ts`), 30-day WordPress/CMS plugin update queue, and batch real HTTP Uptime Checker (`api/check-uptime.ts`).
- `TimelinePage.tsx` — Monthly content/project timeline (`src/components/MonthlyTimelinePlanner.tsx`).
- `ClientsPage.tsx` & `ClientDetailPage.tsx` — Client CRM & unified brand logo source (rendered across all pages via `src/components/BrandAvatar.tsx`).
- `CredentialsPage.tsx` — Team & client password manager synced to Supabase Real-time, with Star Pin (`⭐`) and Group by Client (2-column balanced layout).
- `SubscriptionsPage.tsx`, `MeetingsPage.tsx`, `AssetsPage.tsx`, `NotificationsPage.tsx`, `GuidePage.tsx` — Supporting agency tools.
- `CustomPageView.tsx` (`/p/:slug`) & `PageBuilderEditor.tsx` (`/builder/:pageId`) — **WordPress + Elementor Pro-style Site Builder**:
  - Live visual drag-and-drop canvas, 12-column grid (1/2/3 columns), Desktop/Tablet/Mobile preview, Undo/Redo, Templates Library.
  - 12 Widgets in `src/components/PageBlockRenderer.tsx`: `heading`, `text`, `image`, `button`, `divider`, `banner`, `stats`, `links`, `checklist`, `accordion`, `embed`, and **executable sandboxed `html` (HTML/CSS/JS via `<iframe srcDoc>` with auto-height)**.
- `SettingsPage.tsx` + `src/components/SiteBuilderPanel.tsx` — Site Builder control center: Pages manager, WP-style Sidebar Menu manager (rename/hide/move groups), Live Login ON/OFF switch, custom logo/brand name, WP plugin update cycle days.

### Beta Test Submenu (Collapsible in Sidebar)
- `CreativePage.tsx` (`/creative`), `ProjectsPage.tsx` (`/projects`), `ApprovalsPage.tsx` (`/approvals`), `TimeTrackingPage.tsx` (`/time-tracking`), `EmployeesPage.tsx` (`/employees`).

### Shared Layout & Components (`src/components/`)
- `layout/AppLayout.tsx` — Sticky desktop sidebar (with customizable menu overrides & custom pages), mobile bottom nav (`หน้าหลัก`, `บทความ`, `เว็บไซต์`, `Timeline`, `เมนู`), Header with Quick Reminder button (`QuickReminderModal.tsx` + 30s live watcher & Snooze in `AgencyContext.tsx`), and Supabase sync pill.
- `ui/index.tsx` — Reusable `Button`, `Card`, `Badge`, `Input`, `Select`, `Modal` (Portal-based with `closeOnBackdropClick` & `closeOnEscape`), `PageHeader`, `FieldLabel`.
- `FastflowLogo.tsx` — Supports custom uploaded logo/name from `siteControl` with Fastflow default fallback.
- `BrandAvatar.tsx` — Unified client logo/avatar across all modules.

---

## 6. Design System & Critical Rules
1. **Brand Theme:** Primary purple `#402D7F` (dark `#312166`, accent `#7A5AF8`), Liquid Glass cards, `.bg-ambient-mesh` soft lavender background. Do NOT replace the theme.
2. **Sticky Sidebar Fix:** Keep `overflow-x: clip` (NOT `overflow-x: hidden`) on `html, body` in `src/index.css` — `overflow-x: hidden` breaks `position: sticky` on desktop Sidebar.
3. **Modals:** Always use Portal-based `<Modal>` from `@/components/ui` instead of `fixed inset-0` inside `<main>` (prevents dark backdrop clipping bugs).
4. **Preserve Existing Data & Features:** Never delete existing modules or break backward compatibility with existing JSONB records in Supabase `agency_collections`.
5. **Git Safety:**
   - **Never commit** `.env.local` or `tsconfig.tsbuildinfo`.
   - **Never `git push`** until the user explicitly asks to push.
   - Always run `npm.cmd run build` and confirm exit code 0 before finishing any code change.

---

## 7. Known Pending / Optional Next Improvements
- **Wire `wpUpdateCycleDays`:** `db.settings.siteControl.wpUpdateCycleDays` (14/30/60) is saved in Settings; optionally wire `WebsitesPage.tsx` (`markPluginsUpdated` / `expiryAlerts.ts`) to read it instead of default `30`.
- **Enable Production Login:** When the team finishes open testing, flip `ตั้งค่าระบบ → Site Builder → ตั้งค่าเว็บ & Login → เปิดหน้า Login จริง` (and add team accounts in Supabase Dashboard → Authentication → Users).
- **Custom Domain:** Connect `fastflow.fastclick.co.th` in Vercel → Project Settings → Domains (CNAME → `cname.vercel-dns.com`).
- **Cloudflare R2:** Deferred until `/creative` exits Beta Test.

---

## 8. Quick Prompt to Start with Any New AI
Copy & paste this to any new AI coding assistant when opening `d:\fastflow`:

```text
Please read HANDOFF.md in the workspace root first to understand the Fastflow architecture, Supabase Real-time sync, Windows PowerShell rules (npm.cmd), and design constraints. Reply in concise Thai. Do not git push until I explicitly ask.
```
