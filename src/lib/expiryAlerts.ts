import { daysUntil, formatDate, generateId } from '@/lib/utils';
import type { AgencyDatabase } from '@/data/seedData';
import type { AppNotification, NotificationPriority, NotificationType } from '@/types/agency';

type ExpiryStage = '30d' | '15d' | '7d';

function getExpiryStage(daysLeft: number): { stage: ExpiryStage; priority: NotificationPriority; stageLabel: string } | null {
  if (daysLeft > 30) return null;
  if (daysLeft <= 7) {
    return {
      stage: '7d',
      priority: 'Urgent',
      stageLabel: daysLeft < 0 ? `หมดอายุแล้ว ${Math.abs(daysLeft)} วัน` : daysLeft === 0 ? 'หมดอายุวันนี้!' : `เตือนรอบ 7 วัน (เหลือ ${daysLeft} วัน)`,
    };
  }
  if (daysLeft <= 15) {
    return {
      stage: '15d',
      priority: 'High',
      stageLabel: `เตือนรอบ 15 วัน (เหลือ ${daysLeft} วัน)`,
    };
  }
  return {
    stage: '30d',
    priority: 'Normal',
    stageLabel: `เตือนรอบ 30 วัน (เหลือ ${daysLeft} วัน)`,
  };
}

interface ExpiryCandidate {
  kind: 'domain' | 'hosting' | 'ssl' | 'subscription' | 'license';
  entityId: string;
  expirationDate: string;
  type: NotificationType;
  titlePrefix: string;
  targetName: string;
  link: string;
  clientId?: string;
  sourceModule: string;
}

/**
 * Generates deduplicated 30 / 15 / 7-day expiry notifications across
 * Website Domains, Hostings, SSLs, Subscriptions, and Licenses.
 * Each (entity + expirationDate + stage) fires at most once.
 */
export function buildMissingExpiryNotifications(
  db: AgencyDatabase,
  nowStamp: string
): AppNotification[] {
  const existingKeys = new Set(
    db.notifications.map((n) => n.dedupeKey).filter((k): k is string => Boolean(k))
  );

  const candidates: ExpiryCandidate[] = [];

  // 1. Websites: Domain, Hosting (unless managed by client), SSL (only for websites we actually maintain)
  for (const site of db.websites) {
    if (site.manageWebsite === false) continue;
    const label = site.domain.domainName || site.name;
    if (site.domain.expirationDate) {
      candidates.push({
        kind: 'domain',
        entityId: site.id,
        expirationDate: site.domain.expirationDate,
        type: 'Domain Expiration',
        titlePrefix: 'โดเมนใกล้หมดอายุ',
        targetName: `${label} (${site.name})`,
        link: '/websites',
        clientId: site.clientId,
        sourceModule: 'Websites',
      });
    }
    if (!site.hostingManagedByClient && site.hosting.expirationDate) {
      candidates.push({
        kind: 'hosting',
        entityId: site.id,
        expirationDate: site.hosting.expirationDate,
        type: 'Hosting Expiration',
        titlePrefix: 'โฮสติ้งใกล้หมดอายุ',
        targetName: `${label} · ${site.hosting.provider}`,
        link: '/websites',
        clientId: site.clientId,
        sourceModule: 'Websites',
      });
    }
    if (site.monitor.sslValidUntil) {
      candidates.push({
        kind: 'ssl',
        entityId: site.id,
        expirationDate: site.monitor.sslValidUntil,
        type: 'Domain Expiration',
        titlePrefix: 'SSL ใกล้หมดอายุ',
        targetName: `${label}`,
        link: '/websites',
        clientId: site.clientId,
        sourceModule: 'Websites',
      });
    }
  }

  // 2. Subscriptions
  for (const sub of db.subscriptions) {
    const expDate = sub.expirationDate || sub.renewalDate;
    if (sub.status === 'Cancelled' || !expDate) continue;
    candidates.push({
      kind: 'subscription',
      entityId: sub.id,
      expirationDate: expDate,
      type: 'Subscription Renewal',
      titlePrefix: 'แพ็กเกจใกล้ครบกำหนดต่ออายุ',
      targetName: `${sub.serviceName} (${sub.provider})`,
      link: '/subscriptions',
      clientId: sub.clientId,
      sourceModule: 'Subscriptions',
    });
  }

  // 3. Resource Licenses
  for (const lic of db.licenses) {
    if (!lic.expirationDate) continue;
    candidates.push({
      kind: 'license',
      entityId: lic.id,
      expirationDate: lic.expirationDate,
      type: 'Subscription Renewal',
      titlePrefix: 'ไลเซนส์เครื่องมือใกล้หมดอายุ',
      targetName: lic.name,
      link: '/assets',
      sourceModule: 'Assets',
    });
  }

  const created: AppNotification[] = [];

  // 4. WordPress / CMS Monthly Plugin Update Reminders (fires when nextInspection is <= 3 days away or overdue)
  for (const site of db.websites) {
    if (site.manageWebsite === false) continue;
    const nextDate = site.maintenance?.nextInspection;
    if (!nextDate) continue;
    const daysLeft = daysUntil(nextDate);
    if (Number.isNaN(daysLeft) || daysLeft > 3) continue;

    const dedupeKey = `exp-wp-maint-${site.id}-${nextDate}`;
    if (existingKeys.has(dedupeKey)) continue;
    existingKeys.add(dedupeKey);

    const label = site.domain.domainName || site.name;
    created.push({
      id: generateId('ntf'),
      type: 'System Alert',
      priority: daysLeft < 0 ? 'High' : 'Normal',
      title: `ถึงรอบอัปเดตปลั๊กอิน (${site.cms || 'WP'}): ${label}`,
      message:
        daysLeft < 0
          ? `เลยรอบอัปเดตปลั๊กอินมาแล้ว ${Math.abs(daysLeft)} วัน (รอบวันที่ ${formatDate(nextDate)})`
          : daysLeft === 0
          ? `ถึงรอบอัปเดตปลั๊กอินวันนี้ (${formatDate(nextDate)})`
          : `ใกล้ถึงรอบอัปเดตปลั๊กอินในอีก ${daysLeft} วัน (${formatDate(nextDate)})`,
      channel: 'In-app',
      isRead: false,
      isArchived: false,
      dedupeKey,
      clientId: site.clientId,
      sourceModule: 'Websites',
      sourceId: site.id,
      link: '/websites',
      createdAt: nowStamp,
    });
  }

  for (const c of candidates) {
    const daysLeft = daysUntil(c.expirationDate);
    if (Number.isNaN(daysLeft)) continue;
    const match = getExpiryStage(daysLeft);
    if (!match) continue;

    const dedupeKey = `exp-${c.kind}-${c.entityId}-${c.expirationDate}-${match.stage}`;
    if (existingKeys.has(dedupeKey)) continue;
    existingKeys.add(dedupeKey);

    created.push({
      id: generateId('ntf'),
      type: c.type,
      priority: match.priority,
      title: `${c.titlePrefix}: ${c.targetName}`,
      message: `${match.stageLabel} — วันหมดอายุ ${formatDate(c.expirationDate)}`,
      channel: 'In-app',
      isRead: false,
      isArchived: false,
      dedupeKey,
      clientId: c.clientId,
      sourceModule: c.sourceModule,
      sourceId: c.entityId,
      link: c.link,
      createdAt: nowStamp,
    });
  }

  return created;
}
