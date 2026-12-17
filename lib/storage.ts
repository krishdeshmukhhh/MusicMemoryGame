// lib/storage.ts: localStorage helpers that never throw. Storage can be unavailable
// (private mode, blocked site data); every game must keep working without it.

export function readString(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch { /* storage unavailable */ }
}

export function readNumber(key: string, fallback = 0): number {
  const raw = readString(key);
  if (raw === null || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function readJSON<T>(key: string, fallback: T): T {
  const raw = readString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  writeString(key, JSON.stringify(value));
}

/** Anonymous device id shared by both games (created on first use). */
export function getDeviceId(): string {
  const existing = readString('pitchd_device_id');
  if (existing) return existing;
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
    : Math.random().toString(36).slice(2, 15);
  const id = `anon-${random}`;
  writeString('pitchd_device_id', id);
  return id;
}
