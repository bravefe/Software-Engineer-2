export function parseDateFilter(
  value: unknown,
  endDate = false,
): Date | undefined | null {
  if (value === undefined) return undefined;
  if (typeof value !== "string") return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
    if (endDate) date.setUTCDate(date.getUTCDate() + 1);
    return date;
  }

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.toISOString() !== value ? null : date;
}
