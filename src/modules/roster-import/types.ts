export interface RosterImportRecord {
  id: string;
  teacher: string;
  tscNo?: string;
  department?: string;
  subject: string;
  className: string;
  perWeek: number;
  doubles: number;
  room?: string;
  periods?: string[];
  unavailable?: string[];
  prefer?: "morning" | "afternoon";
}

export interface RosterImportResult {
  entries: RosterImportRecord[];
  errors: string[];
}
