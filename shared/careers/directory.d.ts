export interface CareerCategory {
  id: string;
  label: string;
  icon: string;
}

export interface CareerRecord {
  id: string;
  title: string;
  category: string;
  description: string;
  responsibilities: string[];
  skills: string[];
  interests: string[];
  academicClusters: string[];
  techProClusters: string[];
  legacyStrands: string[];
  collegePrograms: string[];
  tesda: string[];
  licenses: string[];
  entryRoutes: string[];
  alternatives: string[];
  specializations: string[];
  related: string[];
  settings: string[];
  entrepreneurship: string | null;
  sources: { id: string; title: string; agency: string; url: string }[];
  lastVerified: string;
  verification: string;
}

export const DIRECTORY_VERSION: string;
export const DIRECTORY_UPDATED: string;
export const CAREER_CATEGORIES: CareerCategory[];
export const CAREERS: CareerRecord[];
export const DIRECTORY_DISCLAIMER: string;
export const DIRECTORY_COUNTS: {
  careers: number;
  categories: number;
  withTesda: number;
  withLicence: number;
  withCollege: number;
};
export function careerById(id: string): CareerRecord | null;
export function categoryLabel(id: string): string;
export function searchCareers(options?: {
  query?: string;
  category?: string | null;
  cluster?: string | null;
  legacyStrand?: string | null;
}): CareerRecord[];
