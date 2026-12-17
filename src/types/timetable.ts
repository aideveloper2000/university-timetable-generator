export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export const DAY_LABELS: Record<string, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
};

export const DAY_SHORT: Record<string, string> = {
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
};

export interface SlotDef {
  slot_code: string;
  day: string;
  start: string;
  end: string;
  period: string;
  type: 'theory' | 'lab';
  slot_index?: number;
  session_name?: string;
}

export interface Session {
  id: string;
  scenario_id: string;
  session_id: string;
  course_id: string;
  faculty_id: string;
  room_id: string;
  slot_code: string;
  offering_id: string;
  created_at: string;
  is_pinned: boolean;
  original_room_id: string | null;
  original_slot_code: string | null;
  original_faculty_id: string | null;
  course_code: string;
  course_name: string;
  department_id: string | null;
  department_name: string | null;
  department_code: string | null;
  faculty_name: string;
  faculty_department_id: string | null;
  room_name: string;
  room_code: string;
  day_of_week: string;
  batch_name: string | null;
  bucket_name: string | null;
  group_number: number | null;
  section_label: string | null;
  study_semester: number | null;
}

export interface Offering {
  id: string;
  course_id: string;
  course_code: string;
  course_name: string;
  faculty_id: string;
  faculty_name: string;
  group_number: number;
  batch_number: number | null;
  max_seats: number;
  booked_seats: number;
  seats_remaining: number;
  is_frozen: boolean;
  slot_code: string | null;
  room_name: string | null;
}

export interface Bucket {
  id: string;
  name: string;
  selection_policy: 'CHOOSE_COURSE' | 'CHOOSE_FACULTY';
  min_selection: number;
  max_selection: number;
  course_id: string;
  parallel_group_number: number | null;
  offerings: Offering[];
}

export interface WindowInfo {
  id: string;
  institution_id: string;
  academic_term_id: string;
  department_id: string;
  study_semester: number;
  status: string;
  effective_phase: string;
  preview_opens_at: string | null;
  registration_opens_at: string;
  registration_closes_at: string | null;
  allow_changes_until: string | null;
  timezone: string;
  published_scenario_id: string;
  max_selections_per_student: number;
  selection_kind: string;
  created_at: string;
  updated_at: string;
}

export interface MenuData {
  academic_term_id: string;
  department_id: string;
  study_year: number;
  study_semester: number;
  cohort_id: string;
  window: WindowInfo;
  buckets: Bucket[];
  required_bucket_ids: string[];
  selection_mode: string;
  elective_bucket_ids: string[];
  sessions_by_offering_id: Record<string, Session[]>;
  slot_definitions: Record<string, SlotDef>;
  current_selection: any;
  blocked_offering_ids: string[];
  allow_additional_selections: boolean;
  selection_reset_reason: string | null;
}

export interface TimetableSession extends Session {
  startMinutes: number;
  endMinutes: number;
}

export interface Selection {
  bucketId: string;
  offeringId: string;
}

export interface SavedTimetable {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  departmentId: string;
  studyYear: number;
  studySemester: number;
  selections: Record<string, string>;
}

export interface Conflict {
  type: 'duplicate' | 'overlap' | 'faculty' | 'missing-session';
  severity: 'error' | 'warning';
  message: string;
  sessions: Session[];
}

export interface TimetableStats {
  totalSessions: number;
  totalHours: number;
  subjects: number;
  faculty: number;
  freeSlots: number;
  earliest: { slot: string; label: string } | null;
  latest: { slot: string; label: string } | null;
  dailySummary: Record<string, { sessions: number; hours: number; label: string }>;
}

export interface AppTheme {
  mode: 'light' | 'dark';
}
