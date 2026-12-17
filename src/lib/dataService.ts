import type { MenuData, Bucket, Offering, Session } from '@/types/timetable';

const MENU_URL = '/menu.json';

let cached: MenuData | null = null;

export async function loadMenu(): Promise<MenuData> {
  if (cached) return cached;
  const res = await fetch(MENU_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load menu.json (HTTP ${res.status})`);
  }
  const data = (await res.json()) as MenuData;
  validateMenu(data);
  cached = data;
  return data;
}

export function validateMenu(data: unknown): data is MenuData {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid menu.json: expected a JSON object');
  }
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.buckets) || d.buckets.length === 0) {
    throw new Error('Invalid menu.json: missing buckets');
  }
  if (!d.sessions_by_offering_id || typeof d.sessions_by_offering_id !== 'object') {
    throw new Error('Invalid menu.json: missing sessions_by_offering_id');
  }
  if (!d.slot_definitions || typeof d.slot_definitions !== 'object') {
    throw new Error('Invalid menu.json: missing slot_definitions');
  }
  return true;
}

export function bucketById(data: MenuData): Map<string, Bucket> {
  const map = new Map<string, Bucket>();
  data.buckets.forEach((b) => map.set(b.id, b));
  return map;
}

export function offeringById(data: MenuData): Map<string, Offering> {
  const map = new Map<string, Offering>();
  data.buckets.forEach((b) => b.offerings.forEach((o) => map.set(o.id, o)));
  return map;
}

export function allOfferings(data: MenuData): Offering[] {
  return data.buckets.flatMap((b) => b.offerings);
}

export function getSessionsForOffering(data: MenuData, offeringId: string): Session[] {
  const direct = data.sessions_by_offering_id[offeringId] ?? [];
  const crossRef = Object.values(data.sessions_by_offering_id)
    .flat()
    .filter((s) => s.offering_id === offeringId);
  const seen = new Set<string>();
  return [...direct, ...crossRef].filter((s) => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

export function allSessions(data: MenuData): Session[] {
  return Object.values(data.sessions_by_offering_id).flat();
}

export function isOfferingSelectable(offering: Offering): boolean {
  return (offering.seats_remaining ?? 0) > 0 && !offering.is_frozen;
}

export function isOfferingFull(offering: Offering): boolean {
  return (offering.seats_remaining ?? 0) <= 0;
}

export function isBlocked(data: MenuData, offeringId: string): boolean {
  return new Set(data.blocked_offering_ids ?? []).has(offeringId);
}

export function requiredBucketIds(data: MenuData): string[] {
  return data.required_bucket_ids ?? [];
}

export function electiveBucketIds(data: MenuData): string[] {
  return data.elective_bucket_ids ?? [];
}

export function departments(data: MenuData): string[] {
  return [...new Set(data.buckets.map((b) => b.name.split(' · ')[0]))];
}

export function subjectColor(courseCode: string): string {
  const colors = [
    '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed',
    '#be185d', '#0891b2', '#65a30d', '#c2410c', '#4f46e5',
  ];
  let h = 0;
  for (let i = 0; i < courseCode.length; i++) {
    h = (h * 31 + courseCode.charCodeAt(i)) % colors.length;
  }
  return colors[h];
}
