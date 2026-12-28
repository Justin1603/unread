export const sessionsKey = 'unread-demo-sessions-v1';
export const activeKey = 'unread-demo-active-v1';
export const dailyTarget = 20;
export function elapsedSeconds(accumulated, startedAt, now) {
  return Math.max(0, Math.floor((accumulated + (startedAt === null ? 0 : Math.max(0, now - startedAt))) / 1000));
}
export function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60), remainder = seconds % 60;
  return hours > 0 ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}` : `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}
export function localDay(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
const validSession = s => s && typeof s.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.day) && Number.isSafeInteger(s.seconds) && s.seconds >= 0 && typeof s.book === 'string' && s.book.length <= 120 && (s.id === undefined || typeof s.id === 'string');
export function loadSessions(storage) {
  try { const raw = storage.getItem(sessionsKey); if (raw === null) return { sessions: [], error: false }; const data = JSON.parse(raw); if (!Array.isArray(data) || !data.every(validSession)) throw Error(); return { sessions: data, error: false }; } catch { return { sessions: [], error: true }; }
}
export function validActive(a) { return !!a && typeof a.id === 'string' && a.id.length > 0 && a.id.length <= 100 && typeof a.book === 'string' && a.book.trim().length > 0 && a.book.length <= 120 && [5,10,15,20,30,45,60].includes(a.goal) && Number.isSafeInteger(a.accumulated) && a.accumulated >= 0 && (a.startedAt === null || (Number.isSafeInteger(a.startedAt) && a.startedAt >= 0)); }
export function loadActive(storage) { try { const raw = storage.getItem(activeKey); if (raw === null) return { active: null, error: false }; const active = JSON.parse(raw); if (!validActive(active)) throw Error(); return { active, error: false }; } catch { return { active: null, error: true }; } }
export function saveActive(storage, active) { try { if (!validActive(active)) throw Error(); storage.setItem(activeKey, JSON.stringify(active)); return true; } catch { return false; } }
export function pauseTimer(active, now) { return active.startedAt === null ? active : { ...active, accumulated: active.accumulated + Math.max(0, now - active.startedAt), startedAt: null }; }
export function resumeTimer(active, now) { return active.startedAt !== null ? active : { ...active, startedAt: now }; }
export function finishTimer(storage, active, now) {
  const loaded = loadSessions(storage);
  if (loaded.error) return { ok: false, sessions: loaded.sessions };
  const existing = loaded.sessions.find(s => s.id === active.id);
  const record = existing ?? { id: active.id, day: localDay(new Date(now)), seconds: elapsedSeconds(active.accumulated, active.startedAt, now), book: active.book };
  const sessions = existing ? loaded.sessions : [...loaded.sessions, record];
  try { storage.setItem(sessionsKey, JSON.stringify(sessions)); storage.removeItem(activeKey); return { ok: true, sessions, record }; } catch { return { ok: false, sessions, record }; }
}
