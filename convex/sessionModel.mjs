// Pure rules only: the caller must supply a trusted server clock and enforce ownership.
const timestamp = (value) => Number.isSafeInteger(value) && value >= 0;
const text = (value, max) => typeof value === 'string' && value.length <= max && value.trim() === value && value.length > 0;
const fail = () => { throw new Error('Invalid session transition or input'); };

function validateSession(s) {
  if (!s || !text(s.bookTitle, 120) || s.source !== 'server_timer' ||
      !['running', 'paused', 'finished'].includes(s.status) ||
      !timestamp(s.startedAt) || !timestamp(s.updatedAt) || s.updatedAt < s.startedAt ||
      !timestamp(s.elapsedMs) || s.elapsedMs > s.updatedAt - s.startedAt ||
      (s.status === 'running' ? !timestamp(s.runningSince) || s.runningSince !== s.updatedAt || s.finishedAt !== null : s.runningSince !== null) ||
      (s.status === 'finished' ? s.finishedAt !== s.updatedAt : s.finishedAt !== null)) fail();
}

// A receipt is the persisted original request and result, looked up by owner + operation ID.
export function transitionSession({ session, action, now, bookTitle, receipt }) {
  if (!['start', 'pause', 'resume', 'finish'].includes(action)) fail();
  if (action === 'start' ? !text(bookTitle, 120) : bookTitle !== undefined) fail();
  if (receipt !== undefined && receipt !== null) {
    if (!receipt || receipt.action !== action || receipt.bookTitle !== (bookTitle ?? null)) fail();
    validateSession(receipt.result);
    return { session: receipt.result, receipt, replayed: true };
  }
  if (!timestamp(now)) fail();
  let next;
  if (action === 'start') {
    if (session !== null) fail();
    next = { bookTitle, status: 'running', startedAt: now, updatedAt: now, runningSince: now, elapsedMs: 0, finishedAt: null, source: 'server_timer' };
  } else {
    validateSession(session);
    if (now < session.updatedAt || session.status === 'finished') fail();
    if ((action === 'pause' && session.status !== 'running') || (action === 'resume' && session.status !== 'paused')) fail();
    const elapsedMs = session.elapsedMs + (session.status === 'running' ? now - session.runningSince : 0);
    if (!Number.isSafeInteger(elapsedMs)) fail();
    next = { ...session, status: action === 'pause' ? 'paused' : action === 'resume' ? 'running' : 'finished', updatedAt: now, elapsedMs, runningSince: action === 'resume' ? now : null, finishedAt: action === 'finish' ? now : null };
  }
  const savedReceipt = { action, bookTitle: bookTitle ?? null, result: next };
  return { session: next, receipt: savedReceipt, replayed: false };
}
