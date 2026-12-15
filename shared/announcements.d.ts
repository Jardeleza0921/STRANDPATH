export type AnnouncementCategory =
  | 'system'
  | 'curriculum'
  | 'features'
  | 'maintenance'
  | 'reminders'
  | 'general';

export type AnnouncementAudience = 'all' | 'students' | 'admins' | 'grades';
export type AnnouncementStatus = 'draft' | 'published' | 'archived';

export interface AnnouncementLink {
  label: string;
  url: string;
}

export interface Announcement {
  id: number;
  title: string;
  category: AnnouncementCategory;
  categoryLabel: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  audience: AnnouncementAudience;
  audienceLabel: string;
  gradeLevels: string[];
  pinned: boolean;
  imageUrl: string | null;
  attachmentUrl: string | null;
  links: AnnouncementLink[];
  publishAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementInput {
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  status?: AnnouncementStatus;
  audience: AnnouncementAudience;
  gradeLevels?: string[];
  pinned?: boolean;
  imageUrl?: string | null;
  attachmentUrl?: string | null;
  links?: AnnouncementLink[];
  publishAt?: string | null;
}

export const ANNOUNCEMENT_CATEGORIES: { id: AnnouncementCategory; label: string }[];
export const ANNOUNCEMENT_AUDIENCES: { id: AnnouncementAudience; label: string }[];
export const ANNOUNCEMENT_STATUSES: AnnouncementStatus[];
export const ANNOUNCEMENT_GRADES: string[];
export const MAX_ANNOUNCEMENT_LINKS: number;

export function categoryLabel(id: string): string;
export function audienceLabel(id: string): string;
export function safeUrl(value: unknown): string | null;
export function validateAnnouncement(input: Record<string, unknown>): {
  errors: string[];
  value: {
    title: string;
    category: AnnouncementCategory;
    summary: string;
    body: string;
    status: AnnouncementStatus;
    audience: AnnouncementAudience;
    gradeLevels: string[];
    pinned: boolean;
    imageUrl: string | null;
    attachmentUrl: string | null;
    links: AnnouncementLink[];
    publishAt: string | null;
  };
};
export function effectiveDate(announcement: Partial<Announcement>): string | null;
export function isLive(announcement: Partial<Announcement>, nowIso?: string): boolean;
export function canViewAnnouncement(
  announcement: Partial<Announcement>,
  reader: { role: 'student' | 'admin'; gradeLevel?: string | null } | null,
  nowIso?: string
): boolean;
export function sortAnnouncements<T extends { pinned?: boolean; publishedAt?: string | null; createdAt?: string }>(
  list: T[],
  dateKey?: keyof T
): T[];
export function announcementPayload(row: Record<string, any>): Announcement | null;
