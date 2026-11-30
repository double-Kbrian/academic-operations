import ExcelJS from "exceljs";
import type { RosterImportRecord } from "./types";

const DAY_ALIASES = ["mon", "tue", "wed", "thu", "fri"];

function cellToText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("result" in value && (value as { result?: unknown }).result !== undefined) {
      return String((value as { result?: unknown }).result ?? "").trim();
    }
    if ("text" in value && (value as { text?: unknown }).text !== undefined) {
      return String((value as { text?: unknown }).text ?? "").trim();
    }
  }
  return String(value).trim();
}

/** Parses expressions like "P1, P2, P8-P9" into normalized slot IDs ["p1", "p2", "p8", "p9"]. */
export function parsePeriodList(input: string): string[] {
  const result: string[] = [];
  for (const token of input
    .toLowerCase()
    .split(/[,;\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)) {
    const match = token.match(/^p?(\d+)(?:-p?(\d+))?$/);
    if (!match) continue;
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    for (let i = lo; i <= hi; i++) {
      result.push(`p${i}`);
    }
  }
  return Array.from(new Set(result));
}

/** Parses expressions like "Mon P1-P3; Fri" into ["0|p1", "0|p2", "0|p3", "4|*"]. */
export function parseUnavailableSpec(input: string): string[] {
  const keys: string[] = [];
  for (const chunk of input
    .split(/[;\n]+/)
    .map((c) => c.trim())
    .filter(Boolean)) {
    const dayIdx = DAY_ALIASES.findIndex((alias) => chunk.toLowerCase().startsWith(alias));
    if (dayIdx < 0) continue;
    const remainder = chunk.replace(/^[a-z]+/i, "").trim();
    const periods = parsePeriodList(remainder);
    if (periods.length > 0) {
      for (const p of periods) {
        keys.push(`${dayIdx}|${p}`);
      }
    } else {
      keys.push(`${dayIdx}|*`);
    }
  }
  return Array.from(new Set(keys));
}

export function rosterEntriesFromRows(
  rows: string[][],
  makeId: () => string = () => `roster-${crypto.randomUUID()}`,
): { entries: RosterImportRecord[]; errors: string[] } {
  const entries: RosterImportRecord[] = [];
  const errors: string[] = [];

  if (!rows.length) {
    return { entries, errors: ["Spreadsheet is empty."] };
  }

  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => /teacher/i.test(String(cell ?? ""))),
  );
  const startRow = headerIndex >= 0 ? headerIndex : 0;
  const headers = (rows[startRow] ?? []).map((h) => String(h ?? "").trim().toLowerCase());

  const findCol = (pattern: RegExp, fallback: number) => {
    const idx = headers.findIndex((h) => pattern.test(h));
    return idx >= 0 ? idx : fallback;
  };

  const col = {
    teacher: findCol(/teacher/, 0),
    tscNo: findCol(/tsc|staff/, 1),
    department: findCol(/dep/, 2),
    subject: findCol(/subject/, 3),
    className: findCol(/class|stream|grade|form/, 4),
    perWeek: findCol(/lesson|per ?week|periods?/, 5),
    doubles: findCol(/double/, 6),
    room: findCol(/room|lab/, 7),
    periods: findCol(/only|allowed|periods?/, -1),
    unavailable: findCol(/unavail|not available|off/, -1),
    prefer: findCol(/prefer/, -1),
  };

  const dataRows = headerIndex >= 0 ? rows.slice(headerIndex + 1) : rows;

  dataRows.forEach((rawRow, idx) => {
    const rowNumber = startRow + idx + 2;
    const get = (colIdx: number) =>
      colIdx < 0 ? "" : String(rawRow[colIdx] ?? "").trim();

    const teacher = get(col.teacher);
    const subject = get(col.subject);
    const className = get(col.className);
    const rawPerWeek = get(col.perWeek);
    const rawDoubles = get(col.doubles);

    // Skip completely blank rows
    if (!teacher && !subject && !className && !rawPerWeek) return;

    const perWeek = Number.parseInt(rawPerWeek, 10);
    const doubles = rawDoubles ? Number.parseInt(rawDoubles, 10) : 0;

    if (!teacher || !subject || !className || Number.isNaN(perWeek) || perWeek <= 0) {
      errors.push(
        `Row ${rowNumber}: requires Teacher, Subject, Class, and positive Lessons/Week.`,
      );
      return;
    }

    const periodSpec = get(col.periods);
    const invalidToken = periodSpec
      ? periodSpec
          .toLowerCase()
          .split(/[,;\s]+/)
          .filter(Boolean)
          .find((tok) => !/^p?[1-9]\d*(?:-p?[1-9]\d*)?$/.test(tok))
      : undefined;

    if (invalidToken) {
      errors.push(
        `Row ${rowNumber}: invalid period token "${invalidToken}" (use e.g. P2, P3 or P8-P9).`,
      );
      return;
    }

    const prefRaw = get(col.prefer).toLowerCase();
    const prefer: RosterImportRecord["prefer"] = /morn|am/i.test(prefRaw)
      ? "morning"
      : /after|pm/i.test(prefRaw)
        ? "afternoon"
        : undefined;

    entries.push({
      id: makeId(),
      teacher,
      tscNo: get(col.tscNo) || undefined,
      department: get(col.department) || undefined,
      subject,
      className,
      perWeek,
      doubles: Number.isNaN(doubles) ? 0 : Math.max(0, doubles),
      room: get(col.room) || undefined,
      periods: periodSpec ? parsePeriodList(periodSpec) : undefined,
      unavailable: get(col.unavailable) ? parseUnavailableSpec(get(col.unavailable)) : undefined,
      prefer,
    });
  });

  return { entries, errors };
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentCell.trim());
      currentCell = "";
    } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
      if (ch === "\r") i++;
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else if (ch !== "\r") {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows;
}

export async function parseRosterFile(
  file: File,
): Promise<{ entries: RosterImportRecord[]; errors: string[] }> {
  if (/\.xlsx$/i.test(file.name)) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await file.arrayBuffer());
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return { entries: [], errors: ["No worksheet found in .xlsx file."] };
    }
    const rows: string[][] = [];
    sheet.eachRow((row) => {
      const values = Array.isArray(row.values) ? row.values.slice(1) : [];
      rows.push(values.map(cellToText));
    });
    return rosterEntriesFromRows(rows);
  }

  const text = await file.text();
  return rosterEntriesFromRows(parseCsvRows(text));
}

export async function downloadAllocationTemplate(filename = "allocations-template.xlsx"): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Allocations");

  const headers = [
    "Teacher",
    "TSC No",
    "Department",
    "Subject",
    "Class",
    "Lessons/Week",
    "Doubles",
    "Room",
    "Only Periods",
    "Teacher Unavailable",
    "Teacher Prefers",
  ];
  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true };

  const sampleRows: Array<(string | number)[]> = [
    ["Mr. J. Kamau", "482910", "Sciences", "Chemistry", "Form 3 East", 5, 1, "Chem Lab", "", "", "Morning"],
    ["Mr. J. Kamau", "482910", "Sciences", "Chemistry", "Form 3 West", 5, 1, "Chem Lab", "", "", "Morning"],
    ["Ms. A. Achieng", "511203", "Mathematics", "Mathematics", "Form 3 East", 6, 0, "", "", "", ""],
    ["Ms. A. Achieng", "511203", "Mathematics", "Mathematics", "Form 3 West", 6, 0, "", "", "", ""],
    ["Mrs. M. Wanjiru", "530011", "Sciences", "Biology", "Form 3 East", 5, 1, "Bio Lab", "", "Mon P1-P3", "Morning"],
    ["Mr. D. Mutua", "540022", "Sports", "PE", "Form 3 East", 2, 0, "Field", "P8-P9", "", "Afternoon"],
  ];

  for (const r of sampleRows) {
    sheet.addRow(r);
  }

  sheet.columns.forEach((col) => {
    col.width = 18;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}