export function canonicalTeacherKey(teacher: string, tscNo?: string): string {
  const cleanTsc = (tscNo ?? "").trim().toLowerCase();
  const cleanName = teacher.trim().toLowerCase().replace(/\s+/g, " ");
  return cleanTsc ? `tsc:${cleanTsc}` : `name:${cleanName}`;
}
