export type Role = "candidate" | "jury" | "admin";
export type CandidateStatus = "draft" | "submitted" | "approved" | "rejected";

export interface Profile {
  id: string;
  role: Role;
  full_name: string;
}

export interface CandidatePublic {
  id: string;
  slug: string;
  display_name: string;
  city: string;
  age: number | null;
  bio: string;
  height_cm: number | null;
  status: CandidateStatus;
  created_at: string;
  rejection_reason?: string | null;
}

export interface CandidatePrivate extends CandidatePublic {
  user_id: string;
}

export interface CandidateDetails {
  candidate_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  birth_date: string;
  address: string;
  instagram: string;
  motivation: string;
}

export interface CandidatePhoto {
  id: string;
  candidate_id: string;
  storage_path: string;
  position: number;
}

export interface Criterion {
  id: string;
  label: string;
  description: string;
  weight: number;
  position: number;
  active: boolean;
}

export interface ScoreRow {
  id: string;
  jury_id: string;
  candidate_id: string;
  criterion_id: string;
  score: number;
  comment: string;
}
