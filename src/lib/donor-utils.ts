export function normalizeSearchDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function bangladeshDialDigits(value: string): string {
  const digits = normalizeSearchDigits(value);
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  if (digits.length === 10 && digits.startsWith("1")) return `880${digits}`;
  return digits;
}

export function localTodayISO(reference = new Date()): string {
  const year = reference.getFullYear();
  const month = String(reference.getMonth() + 1).padStart(2, "0");
  const day = String(reference.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fourMonthCutoff(dateISO: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO);
  if (!match) throw new Error("Expected a YYYY-MM-DD date.");

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const source = new Date(Date.UTC(year, monthIndex, day));
  if (
    source.getUTCFullYear() !== year ||
    source.getUTCMonth() !== monthIndex ||
    source.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date.");
  }

  const absoluteMonth = year * 12 + monthIndex - 4;
  const targetYear = Math.floor(absoluteMonth / 12);
  const targetMonth = ((absoluteMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}

export function pageRange(pageOneBased: number, pageSize: number): { from: number; to: number } {
  const page = Number.isFinite(pageOneBased) ? Math.max(1, Math.floor(pageOneBased)) : 1;
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10;
  return { from: (page - 1) * size, to: page * size - 1 };
}
