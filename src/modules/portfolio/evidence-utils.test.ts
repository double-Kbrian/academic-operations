import { describe, expect, it } from "vitest";
import {
  clampPercentage,
  getEvidenceType,
  isSafeEvidenceUrl,
  validateEvidenceFiles,
} from "./evidence-utils";

function makeFile(
  name: string,
  type: string,
  size = 1,
): File {
  const file = new File(["evidence"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("portfolio evidence validation", () => {
  it("accepts supported extension and matching MIME type", () => {
    expect(getEvidenceType(makeFile("study.pdf", "application/pdf"))).toBe(
      "Document",
    );
    expect(getEvidenceType(makeFile("photo.jpg", "image/jpeg"))).toBe("Image");
  });

  it("rejects unsupported extensions and mismatched MIME types", () => {
    expect(getEvidenceType(makeFile("vector.svg", "image/svg+xml"))).toBeNull();
    expect(getEvidenceType(makeFile("report.pdf", "text/html"))).toBeNull();
    expect(getEvidenceType(makeFile("notes.exe", "application/octet-stream"))).toBeNull();
  });

  it("rejects empty files and enforces the total file-count limit", () => {
    const files = [
      makeFile("empty.txt", "text/plain", 0),
      ...Array.from({ length: 11 }, (_, index) =>
        makeFile(`notes-${index}.txt`, "text/plain"),
      ),
    ];

    const result = validateEvidenceFiles(files);

    expect(result.accepted).toHaveLength(9);
    expect(result.rejected).toHaveLength(3);
    expect(result.rejected[0]).toContain("empty");
    expect(result.rejected[1]).toContain("10-file limit");
  });

  it("enforces both the per-file and aggregate upload-size limits", () => {
    const result = validateEvidenceFiles([
      makeFile("oversized.txt", "text/plain", 50 * 1024 * 1024 + 1),
      makeFile("first.txt", "text/plain", 50 * 1024 * 1024),
      makeFile("second.txt", "text/plain", 50 * 1024 * 1024),
      makeFile("third.txt", "text/plain", 1),
    ]);

    expect(result.accepted.map(({ file }) => file.name)).toEqual([
      "first.txt",
      "second.txt",
    ]);
    expect(result.rejected).toHaveLength(2);
    expect(result.rejected[0]).toContain("50 MB per-file limit");
    expect(result.rejected[1]).toContain("100 MB total upload limit");
  });

  it("rejects unsafe evidence URL schemes while allowing safe local and HTTPS URLs", () => {
    expect(isSafeEvidenceUrl("javascript:alert(1)", "https://school.example")).toBe(
      false,
    );
    expect(isSafeEvidenceUrl("data:text/html,unsafe", "https://school.example")).toBe(
      false,
    );
    expect(isSafeEvidenceUrl("/evidence/report.pdf", "https://school.example")).toBe(
      true,
    );
    expect(isSafeEvidenceUrl("https://cdn.example/report.pdf")).toBe(true);
    expect(isSafeEvidenceUrl("blob:https://school.example/id")).toBe(true);
  });

  it("keeps progress values within the accessible 0–100 range", () => {
    expect(clampPercentage(-2)).toBe(0);
    expect(clampPercentage(125)).toBe(100);
    expect(clampPercentage(Number.NaN)).toBe(0);
    expect(clampPercentage(null)).toBe(0);
  });
});
