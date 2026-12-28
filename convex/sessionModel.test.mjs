import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { transitionSession as transition } from './sessionModel.mjs';
const start = (now = 1000) => transition({ session: null, action: 'start', bookTitle: 'Example', now });
test('pause and resume preserve elapsed milliseconds; finish excludes pauses', () => {
  let s = start().session;
  s = transition({ session: s, action: 'pause', now: 1500 }).session;
  s = transition({ session: s, action: 'resume', now: 5000 }).session;
  s = transition({ session: s, action: 'finish', now: 5250 }).session;
  assert.equal(s.elapsedMs, 750); assert.equal(s.finishedAt, 5250);
});
test('finish while paused and same-clock transitions are valid', () => {
  const paused = transition({ session: start(0).session, action: 'pause', now: 0 }).session;
  assert.equal(transition({ session: paused, action: 'finish', now: 1 }).session.elapsedMs, 0);
});
test('receipts replay the original result even after later transitions', () => {
  const first = start(); const paused = transition({ session: first.session, action: 'pause', now: 1200 });
  const resumed = transition({ session: paused.session, action: 'resume', now: 1400 });
  assert.deepEqual(transition({ session: resumed.session, action: 'pause', now: 9000, receipt: paused.receipt }).session, paused.session);
  assert.deepEqual(transition({ session: resumed.session, action: 'start', bookTitle: 'Example', receipt: first.receipt }).session, first.session);
  assert.throws(() => transition({ session: null, action: 'start', bookTitle: 'Different', receipt: first.receipt }));
  assert.throws(() => transition({ session: resumed.session, action: 'finish', receipt: paused.receipt }));
});
test('reject invalid state changes, input and backwards clocks', () => {
  const s = start().session; const paused = transition({ session: s, action: 'pause', now: 1000 }).session;
  for (const args of [
    {session:s,action:'start',bookTitle:'Example',now:1000}, {session:s,action:'resume',now:1000},
    {session:paused,action:'pause',now:1000}, {session:s,action:'pause',now:999},
    {session:null,action:'start',bookTitle:' ',now:0}, {session:null,action:'start',bookTitle:'x'.repeat(121),now:0},
    {session:null,action:'start',bookTitle:'Example',now:NaN}, {session:s,action:'finish',now:1.5},
    {session:{...s,source:'demo'},action:'finish',now:1000},
  ]) assert.throws(() => transition(args));
  const finished = transition({session:s,action:'finish',now:1000}).session;
  assert.throws(() => transition({session:finished,action:'finish',now:1000}));
});
test('safe integer clock boundary is accepted without rounding', () => {
  const s = start(Number.MAX_SAFE_INTEGER - 1).session;
  assert.equal(transition({session:s,action:'finish',now:Number.MAX_SAFE_INTEGER}).session.elapsedMs, 1);
  assert.throws(() => transition({session:s,action:'finish',now:Number.MAX_SAFE_INTEGER + 1}));
});
