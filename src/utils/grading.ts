import { MeasurementRow } from '../types/techPack';

export function formatMeasurement(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  if (Object.is(rounded, -0) || rounded === 0) return '0';
  return Number(rounded.toFixed(2)).toString();
}

export function getBaseSizeIndex(sizeRange: string[], baseSize: string): number {
  const normalizedBase = baseSize.trim().toLowerCase();
  const idx = sizeRange.findIndex((s) => s.trim().toLowerCase() === normalizedBase);
  return idx >= 0 ? idx : 0;
}

export function calculateGradedValue(
  base: number,
  grade: number,
  sizeIndex: number,
  baseIndex: number
): number {
  const diff = sizeIndex - baseIndex;
  const raw = base + diff * grade;
  return Math.round(raw * 100) / 100;
}

export function calculateRowSizes(
  row: MeasurementRow,
  sizeRange: string[],
  baseSize: string
): number[] {
  const baseIdx = getBaseSizeIndex(sizeRange, baseSize);
  return sizeRange.map((_, idx) => calculateGradedValue(row.base, row.grade, idx, baseIdx));
}

export function bumpVersion(currentVersion: string): string {
  const parsed = parseFloat(currentVersion);
  if (Number.isNaN(parsed)) return '1.1';
  const nextTenths = Math.round(parsed * 10) + 1;
  return (nextTenths / 10).toFixed(1);
}

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function cleanDefaultText(raw: string): { text: string; hasDefaultMarker: boolean } {
  const regex = /\s*\(Default,\s*confirm with factory\)\s*/gi;
  const hasDefaultMarker = regex.test(raw);
  const cleaned = raw.replace(regex, ' ').replace(/\s{2,}/g, ' ').trim();
  return { text: cleaned, hasDefaultMarker };
}

export function isToBeSpecified(raw: string): boolean {
  return raw.trim().toLowerCase() === 'to be specified';
}
