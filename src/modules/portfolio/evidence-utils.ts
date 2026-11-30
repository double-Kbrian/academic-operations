import type { PortfolioEvidenceType } from "./types";

export const MAX_EVIDENCE_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_EVIDENCE_FILE_COUNT = 10;
export const MAX_EVIDENCE_BATCH_SIZE = 100 * 1024 * 1024;
export const ACCEPTED_EVIDENCE_FILES =
  ".jpg,.jpeg,.png,.gif,.webp,.avif,.mp3,.wav,.ogg,.m4a,.aac,.flac,.mp4,.webm,.mov,.m4v,.ogv,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv";

const EVIDENCE_TYPES_BY_EXTENSION: Record<
  string,
  { type: PortfolioEvidenceType; mimeTypes: readonly string[] }
> = {
  jpg: { type: "Image", mimeTypes: ["image/jpeg"] },
  jpeg: { type: "Image", mimeTypes: ["image/jpeg"] },
  png: { type: "Image", mimeTypes: ["image/png"] },
  gif: { type: "Image", mimeTypes: ["image/gif"] },
  webp: { type: "Image", mimeTypes: ["image/webp"] },
  avif: { type: "Image", mimeTypes: ["image/avif"] },
  mp3: { type: "Audio", mimeTypes: ["audio/mpeg", "audio/mp3"] },
  wav: { type: "Audio", mimeTypes: ["audio/wav", "audio/x-wav"] },
  ogg: { type: "Audio", mimeTypes: ["audio/ogg", "application/ogg"] },
  m4a: { type: "Audio", mimeTypes: ["audio/mp4", "audio/x-m4a"] },
  aac: { type: "Audio", mimeTypes: ["audio/aac", "audio/x-aac"] },
  flac: { type: "Audio", mimeTypes: ["audio/flac", "audio/x-flac"] },
  mp4: { type: "Video", mimeTypes: ["video/mp4"] },
  webm: { type: "Video", mimeTypes: ["video/webm"] },
  mov: { type: "Video", mimeTypes: ["video/quicktime"] },
  m4v: { type: "Video", mimeTypes: ["video/x-m4v", "video/mp4"] },
  ogv: { type: "Video", mimeTypes: ["video/ogg"] },
  pdf: { type: "Document", mimeTypes: ["application/pdf"] },
  doc: { type: "Document", mimeTypes: ["application/msword"] },
  docx: {
    type: "Document",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  xls: { type: "Document", mimeTypes: ["application/vnd.ms-excel"] },
  xlsx: {
    type: "Document",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  },
  ppt: {
    type: "Document",
    mimeTypes: ["application/vnd.ms-powerpoint"],
  },
  pptx: {
    type: "Document",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
  },
  txt: { type: "Document", mimeTypes: ["text/plain"] },
  csv: { type: "Document", mimeTypes: ["text/csv", "application/vnd.ms-excel"] },
};

export interface ValidatedEvidenceFile {
  file: File;
  type: PortfolioEvidenceType;
}

export interface EvidenceFileValidation {
  accepted: ValidatedEvidenceFile[];
  rejected: string[];
}

export function getEvidenceType(file: File): PortfolioEvidenceType | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const definition = EVIDENCE_TYPES_BY_EXTENSION[extension];
  if (!definition) return null;

  const mimeType = file.type.trim().toLowerCase();
  if (
    mimeType &&
    mimeType !== "application/octet-stream" &&
    !definition.mimeTypes.includes(mimeType)
  ) {
    return null;
  }

  return definition.type;
}

export function validateEvidenceFiles(
  files: readonly File[],
): EvidenceFileValidation {
  const accepted: ValidatedEvidenceFile[] = [];
  const rejected: string[] = [];
  let totalAcceptedBytes = 0;

  files.forEach((file, index) => {
    if (index >= MAX_EVIDENCE_FILE_COUNT) {
      rejected.push(`${file.name} exceeds the ${MAX_EVIDENCE_FILE_COUNT}-file limit`);
      return;
    }

    if (file.size <= 0) {
      rejected.push(`${file.name} is empty`);
      return;
    }

    if (file.size > MAX_EVIDENCE_FILE_SIZE) {
      rejected.push(`${file.name} exceeds the 50 MB per-file limit`);
      return;
    }

    const type = getEvidenceType(file);
    if (!type) {
      rejected.push(`${file.name} is not a supported evidence format`);
      return;
    }

    if (totalAcceptedBytes + file.size > MAX_EVIDENCE_BATCH_SIZE) {
      rejected.push(`${file.name} exceeds the 100 MB total upload limit`);
      return;
    }

    totalAcceptedBytes += file.size;
    accepted.push({ file, type });
  });

  return { accepted, rejected };
}

export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  }
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function clampPercentage(value: number | null): number {
  if (value === null || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function isSafeEvidenceUrl(
  value: string,
  origin =
    typeof window === "undefined"
      ? "https://portfolio.invalid"
      : window.location.origin,
): boolean {
  try {
    const url = new URL(value, origin);
    return (
      url.protocol === "https:" ||
      url.protocol === "blob:" ||
      url.origin === origin
    );
  } catch {
    return false;
  }
}
