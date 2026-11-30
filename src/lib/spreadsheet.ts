import type { Allocation } from "../modules/timetable";
import {
  downloadAllocationTemplate,
  parsePeriodList,
  parseUnavailableSpec,
  rosterEntriesFromRows,
  parseRosterFile,
} from "../modules/roster-import";

export { downloadAllocationTemplate, parsePeriodList, parseUnavailableSpec };

function toAllocations(entries: Awaited<ReturnType<typeof parseRosterFile>>["entries"]): Allocation[] {
  return entries.map((entry) => ({
    id: entry.id,
    teacher: entry.teacher,
    tscNo: entry.tscNo,
    department: entry.department,
    subject: entry.subject,
    className: entry.className,
    perWeek: entry.perWeek,
    doubles: entry.doubles,
    room: entry.room,
    periods: entry.periods,
    unavailable: entry.unavailable,
    prefer: entry.prefer,
  }));
}

export function allocationsFromRows(
  rows: string[][],
  makeId?: () => string,
): { allocations: Allocation[]; errors: string[] } {
  const result = rosterEntriesFromRows(rows, makeId);
  return { allocations: toAllocations(result.entries), errors: result.errors };
}

export async function parseAllocationFile(
  file: File,
): Promise<{ allocations: Allocation[]; errors: string[] }> {
  const result = await parseRosterFile(file);
  return { allocations: toAllocations(result.entries), errors: result.errors };
}
