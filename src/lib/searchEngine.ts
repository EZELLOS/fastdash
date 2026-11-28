import type { AgencyDatabase } from '@/data/seedData';
import { thLabel } from '@/lib/utils';

export type SearchCategory =
  | 'ลูกค้า'
  | 'โปรเจกต์'
  | 'งาน (Task)'
  | 'บทความ'
  | 'งานกราฟิก'
  | 'เว็บไซต์'
  | 'โน้ตคุยงาน'
  | 'ไฟล์และเอกสาร'
  | 'พนักงาน';

export interface GlobalSearchResult {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  to: string;
  badge?: string;
}

export interface SearchOptions {
  query: string;
  canAccessClient: (clientId?: string) => boolean;
  canSeeAllClients: boolean;
  currentUserId: string;
  limitPerCategory?: number;
}

/**
 * Pure, permission-aware Global Search engine over the live AgencyDatabase.
 * Never exposes records belonging to clients the current user cannot access.
 */
export function runGlobalSearch(db: AgencyDatabase, opts: SearchOptions): GlobalSearchResult[] {
  const q = opts.query.trim().toLowerCase();
  if (!q) return [];

  const limit = opts.limitPerCategory ?? 5;
  const results: GlobalSearchResult[] = [];
  const matches = (...fields: (string | undefined | null)[]) =>
    fields.some((f) => Boolean(f && f.toLowerCase().includes(q)));

  // 1. Clients (scoped by canAccessClient)
  db.clients
    .filter((c) => opts.canAccessClient(c.id) && matches(c.brandName, c.companyName, c.contactPerson, c.website))
    .slice(0, limit)
    .forEach((c) =>
      results.push({
        id: `client-${c.id}`,
        category: 'ลูกค้า',
        title: c.brandName,
        subtitle: `${c.companyName} · ${c.contactPerson}`,
        to: `/clients/${c.id}`,
        badge: thLabel(c.status),
      })
    );

  // 2. Projects (scoped by client)
  db.projects
    .filter((p) => opts.canAccessClient(p.clientId) && matches(p.name, p.projectType, p.description))
    .slice(0, limit)
    .forEach((p) =>
      results.push({
        id: `project-${p.id}`,
        category: 'โปรเจกต์',
        title: p.name,
        subtitle: `${p.projectType} · คืบหน้า ${p.progress}%`,
        to: '/projects',
        badge: thLabel(p.status),
      })
    );

  // 3. Tasks (scoped by client)
  db.tasks
    .filter((t) => opts.canAccessClient(t.clientId) && matches(t.title, t.description, t.department, ...(t.labels ?? [])))
    .slice(0, limit)
    .forEach((t) =>
      results.push({
        id: `task-${t.id}`,
        category: 'งาน (Task)',
        title: t.title,
        subtitle: `${thLabel(t.department)} · กำหนดส่ง ${t.deadline}`,
        to: '/projects',
        badge: thLabel(t.status),
      })
    );

  // 4. Content / Articles (scoped by client)
  db.contentItems
    .filter((c) => opts.canAccessClient(c.clientId) && matches(c.topic, c.docTitle, c.targetKeyword, c.category))
    .slice(0, limit)
    .forEach((c) =>
      results.push({
        id: `content-${c.id}`,
        category: 'บทความ',
        title: c.topic,
        subtitle: `${c.category}${c.targetKeyword ? ` · ${c.targetKeyword}` : ''}`,
        to: c.websiteId ? `/content/${c.websiteId}` : '/content/all',
        badge: thLabel(c.status),
      })
    );

  // 5. Artworks (scoped by client)
  db.artworks
    .filter((a) => opts.canAccessClient(a.clientId) && matches(a.name, a.artworkType, a.description, a.textDesign))
    .slice(0, limit)
    .forEach((a) =>
      results.push({
        id: `art-${a.id}`,
        category: 'งานกราฟิก',
        title: a.name,
        subtitle: `${a.artworkType} · ${a.dimensions}`,
        to: '/creative',
        badge: thLabel(a.status),
      })
    );

  // 6. Websites (scoped by client)
  db.websites
    .filter((w) => opts.canAccessClient(w.clientId) && matches(w.name, w.url, w.domain.domainName, w.cms))
    .slice(0, limit)
    .forEach((w) =>
      results.push({
        id: `web-${w.id}`,
        category: 'เว็บไซต์',
        title: w.name,
        subtitle: `${w.domain.domainName} · ${w.cms}`,
        to: '/websites',
        badge: thLabel(w.health),
      })
    );

  // 7. Call & Planning Notes (scoped by client, allow internal notes)
  db.meetings
    .filter(
      (m) =>
        (!m.clientId || m.clientId === 'internal' || opts.canAccessClient(m.clientId)) &&
        matches(m.topic, m.notes, m.location, m.aiSummary)
    )
    .slice(0, limit)
    .forEach((m) =>
      results.push({
        id: `mtg-${m.id}`,
        category: 'โน้ตคุยงาน',
        title: m.topic,
        subtitle: `${m.dateTime.slice(0, 10)} · ${m.location}`,
        to: '/meetings',
      })
    );

  // 8. Assets & Files (scoped by client, and respect Restricted access)
  db.assets
    .filter(
      (a) =>
        opts.canAccessClient(a.clientId) &&
        (a.accessLevel !== 'Restricted' || opts.canSeeAllClients) &&
        matches(a.name, a.folder, a.category, a.fileType)
    )
    .slice(0, limit)
    .forEach((a) =>
      results.push({
        id: `asset-${a.id}`,
        category: 'ไฟล์และเอกสาร',
        title: a.name,
        subtitle: `${a.folder} · ${a.fileSize}`,
        to: '/assets',
        badge: a.fileType,
      })
    );

  // 9. Employees (directory visible to internal users, hide sensitive personal data)
  db.employees
    .filter((e) => e.isActive && matches(e.fullName, e.nickname, e.position, e.department, thLabel(e.department)))
    .slice(0, limit)
    .forEach((e) =>
      results.push({
        id: `emp-${e.id}`,
        category: 'พนักงาน',
        title: `${e.fullName} (${e.nickname})`,
        subtitle: `${e.position} · ${thLabel(e.department)}`,
        to: '/employees',
        badge: thLabel(e.status),
      })
    );

  return results;
}
