import { useState } from "react";
import { AlertTriangle, Printer } from "lucide-react";
import type { Allocation, BellSlot, TimetableResult } from "../types/workload";
import { DAYS } from "../storage";

interface PrintableTimetableSheetsProps {
  schoolName: string;
  bell: BellSlot[];
  allocations: Allocation[];
  timetable: TimetableResult | null;
  needsRegeneration: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function PrintableTimetableSheets({
  schoolName,
  bell,
  allocations,
  timetable,
  needsRegeneration,
}: PrintableTimetableSheetsProps) {
  const [printError, setPrintError] = useState<string | null>(null);
  const canPrint = Boolean(timetable) && !needsRegeneration;
  const allocMap = new Map(allocations.map((a) => [a.id, a]));
  const lessonSlots = bell.filter((s) => s.kind === "lesson");

  const classes = Array.from(new Set(allocations.map((a) => a.className.trim()).filter(Boolean))).sort();
  const teachers = Array.from(new Set(allocations.map((a) => a.teacher.trim()).filter(Boolean))).sort();

  function getCellEntries(
    dayIdx: number,
    slotId: string,
    predicate: (alloc: Allocation) => boolean,
  ): Allocation[] {
    if (!timetable) return [];
    return timetable.placed.flatMap((p) => {
      if (p.day !== dayIdx || p.slot !== slotId) return [];
      const alloc = allocMap.get(p.allocId);
      return alloc && predicate(alloc) ? [alloc] : [];
    });
  }

  function openPrintWindow(mode: "master" | "classes" | "slips") {
    if (!canPrint || !timetable) return;

    const generatedDateForFooter = new Date(
      timetable.generatedAt ?? Date.now(),
    ).toISOString().slice(0, 10);
    let pageCss = "A4 landscape";
    let bodyHtml = "";

    if (mode === "master") {
      pageCss = "A3 landscape";
      const headerCells = [
        "<th>Day</th>",
        ...lessonSlots.map(
          (s) =>
            `<th>P${escapeHtml(s.label)}<br><span class="time">${escapeHtml(s.start)}–${escapeHtml(s.end)}</span></th>`,
        ),
      ].join("");

      const rowsHtml = DAYS.map((day, dIdx) => {
        const tds = lessonSlots
          .map((slot) => {
            const entries = getCellEntries(dIdx, slot.id, () => true);
            const content = entries
              .map(
                (a) =>
                  `<div class="entry"><b>${escapeHtml(a.className)}:</b> ${escapeHtml(a.subject)} <span class="sub">(${escapeHtml(a.teacher)})</span></div>`,
              )
              .join("");
            return `<td>${content || "—"}</td>`;
          })
          .join("");
        return `<tr><th>${escapeHtml(day)}</th>${tds}</tr>`;
      }).join("");

      bodyHtml = `
        <h1>${escapeHtml(schoolName)} — Master Timetable</h1>
        <table><thead><tr>${headerCells}</tr></thead><tbody>${rowsHtml}</tbody></table>
      `;
    } else if (mode === "classes") {
      const headerCells = [
        "<th>Day</th>",
        ...bell.map((s) =>
          s.kind === "break"
            ? `<th class="br" aria-label="${escapeHtml(s.label)}">${escapeHtml(s.start)}–${escapeHtml(s.end)}</th>`
            : `<th>P${escapeHtml(s.label)}<br><span class="time">${escapeHtml(s.start)}–${escapeHtml(s.end)}</span></th>`,
        ),
      ].join("");

      bodyHtml = classes
        .map((cls, classIndex) => {
          const rowsHtml = DAYS.map((day, dIdx) => {
            const tds = bell
              .map((slot) => {
                if (slot.kind === "break") {
                  if (dIdx > 0) return "";
                  return `<td class="br break-span" rowspan="${DAYS.length}"><span>${escapeHtml(slot.label.toUpperCase())}</span></td>`;
                }
                const entries = getCellEntries(
                  dIdx,
                  slot.id,
                  (a) => a.className.trim().toLowerCase() === cls.toLowerCase(),
                );
                const content = entries
                  .map(
                    (a) =>
                      `<div class="entry"><b>${escapeHtml(a.subject)}</b><br><span class="sub">${escapeHtml(a.teacher)}${a.room ? ` · ${escapeHtml(a.room)}` : ""}</span></div>`,
                  )
                  .join("");
                return `<td>${content}</td>`;
              })
              .join("");
            return `<tr><th>${escapeHtml(day)}</th>${tds}</tr>`;
          }).join("");

          return `
            <section class="page-break${classIndex === classes.length - 1 ? " last-page" : ""}">
              <h1>${escapeHtml(schoolName)} — ${escapeHtml(cls)} Timetable</h1>
              <table><thead><tr>${headerCells}</tr></thead><tbody>${rowsHtml}</tbody></table>
            </section>
          `;
        })
        .join("");
    } else {
      const headerCells = [
        "<th>Day</th>",
        ...bell.map((slot) =>
          slot.kind === "break"
            ? `<th class="br" aria-label="${escapeHtml(slot.label)}">${escapeHtml(slot.start)}–${escapeHtml(slot.end)}</th>`
            : `<th>P${escapeHtml(slot.label)}<br><span class="time">${escapeHtml(slot.start)}–${escapeHtml(slot.end)}</span></th>`,
        ),
      ].join("");

      const teacherPages = teachers
        .map((teacher, teacherIndex) => {
          const rowsHtml = DAYS.map((day, dIdx) => {
            const cells = bell
              .map((slot) => {
                if (slot.kind === "break") {
                  if (dIdx > 0) return "";
                  return `<td class="br break-span" rowspan="${DAYS.length}"><span>${escapeHtml(slot.label.toUpperCase())}</span></td>`;
                }

                const entries = getCellEntries(
                  dIdx,
                  slot.id,
                  (a) => a.teacher.trim().toLowerCase() === teacher.toLowerCase(),
                );
                const content = entries
                  .map(
                    (a) =>
                      `<div class="entry"><b>${escapeHtml(a.subject)}</b><br><span class="sub">${escapeHtml(a.className)}${a.room ? ` · ${escapeHtml(a.room)}` : ""}</span></div>`,
                  )
                  .join("");
                return `<td>${content || "—"}</td>`;
              })
              .join("");
            return `<tr><th>${escapeHtml(day)}</th>${cells}</tr>`;
          }).join("");

          return `
            <section class="teacher-page${teacherIndex === teachers.length - 1 ? " last-page" : ""}">
              <h1>${escapeHtml(schoolName)} — ${escapeHtml(teacher)} Timetable</h1>
              <table><thead><tr>${headerCells}</tr></thead><tbody>${rowsHtml}</tbody></table>
            </section>
          `;
        })
        .join("");

      bodyHtml = teacherPages;
    }

    setPrintError(null);
    const printWin = window.open("", "_blank");
    if (!printWin) {
      setPrintError(
        "The print preview was blocked. Allow pop-ups for this site and try again.",
      );
      return;
    }
    printWin.opener = null;

    printWin.document.open();
    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(schoolName)} Timetable</title>
          <style>
            @page {
              size: ${pageCss};
              margin: 10mm 10mm 14mm;
              @bottom-left {
                content: "Timetable generated on ${generatedDateForFooter}";
                font: 8px Arial, sans-serif;
                color: #4b5563;
              }
            }
            body { font-family: Arial, sans-serif; font-size: 10px; color: #111; margin: 0; }
            h1 { font-size: 15px; margin: 0 0 8px; }
            table { border-collapse: collapse; width: 100%; table-layout: fixed; }
            th, td { border: 1px solid #444; padding: 4px; vertical-align: top; word-wrap: break-word; }
            th { background: #f3f4f6; text-align: left; }
            .time { font-weight: normal; font-size: 8px; color: #555; }
            .br { background: #e5e7eb; text-align: center; vertical-align: middle; font-size: 9px; }
            .break-span span { display: inline-block; writing-mode: vertical-rl; transform: rotate(180deg); font-weight: bold; letter-spacing: 0.08em; }
            .entry { margin-bottom: 3px; line-height: 1.25; }
            .sub { color: #4b5563; font-size: 9px; }
            .page-break { page-break-after: always; }
            .last-page { page-break-after: auto; break-after: auto; }
            .teacher-page { box-sizing: border-box; height: 184mm; display: flex; flex-direction: column; page-break-after: always; break-after: page; padding-bottom: 6mm; }
            .teacher-page table { flex: 1; height: 0; }
            .teacher-page th, .teacher-page td { vertical-align: middle; }
          </style>
        </head>
        <body>${bodyHtml}</body>
      </html>
    `);
    printWin.document.close();
    window.setTimeout(() => {
      if (printWin.closed) return;
      printWin.focus();
      printWin.print();
    }, 250);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold">Print &amp; Distribution Sheets</h2>
          <p className="text-xs text-muted-foreground">
            Preview and print clean sheets for staffrooms, class noticeboards, and individual teacher slips.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canPrint}
            onClick={() => openPrintWindow("master")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted/50 disabled:opacity-45 px-3 text-xs font-semibold"
          >
            <Printer className="size-3.5 text-primary" />
            A3 Master Grid
          </button>
          <button
            type="button"
            disabled={!canPrint}
            onClick={() => openPrintWindow("classes")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted/50 disabled:opacity-45 px-3 text-xs font-semibold"
          >
            <Printer className="size-3.5 text-blue-600" />
            Class Sheets ({classes.length})
          </button>
          <button
            type="button"
            disabled={!canPrint}
            onClick={() => openPrintWindow("slips")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted/50 disabled:opacity-45 px-3 text-xs font-semibold"
          >
            <Printer className="size-3.5 text-emerald-600" />
            Teacher Slips ({teachers.length})
          </button>
        </div>
      </div>

      {printError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {printError}
        </div>
      )}

      {!timetable && (
        <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-muted/20 p-3 text-xs text-muted-foreground">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" />
          <span>Generate a timetable first before printing master grids, class sheets, or slips.</span>
        </div>
      )}

      {timetable && needsRegeneration && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            Printing is paused while changes are pending regeneration so outdated sheets are not issued.
          </span>
        </div>
      )}
    </div>
  );
}