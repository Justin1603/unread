import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBook, moveBook, loadLibrary, libraryKey, bookPage, finishTimer, savePages, loadSessions } from './reading.mjs';
function storage() { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k,v) => m.set(k,v), removeItem: k => m.delete(k) }; }
const book = (id, status = 'reading') => ({ id, title: 'Same title', author: '', status });
test('duplicate titles stay separate across reload and status moves', () => { const s = storage(); assert.ok(addBook(s, book('1')).ok); assert.ok(addBook(s, book('2', 'up-next')).ok); assert.equal(addBook(s, book('1')).ok, false); assert.ok(moveBook(s, '2', 'finished').ok); assert.ok(moveBook(s, '2', 'reading').ok); assert.deepEqual(loadLibrary(s).books.map(b => b.status), ['reading','reading']); });
test('linked pages use only logged sessions with matching IDs, never legacy titles or skips', () => { const records = [{book:'Same title',pageStatus:'logged',pages:{current:99}}, {bookId:'1',pageStatus:'logged',pages:{current:12}}, {bookId:'2',pageStatus:'logged',pages:{current:40}}, {bookId:'1',pageStatus:'skipped'}]; assert.equal(bookPage(records,'1'),12); assert.equal(bookPage(records,'2'),40); assert.equal(bookPage(records,'3'),null); });
test('new timer keeps its book ID and snapshot through page save; old sessions survive', () => { const s = storage(); s.setItem('unread-demo-sessions-v1', JSON.stringify([{day:'2026-01-01', seconds:1, book:'Same title'}])); const result = finishTimer(s,{id:'timer',bookId:'1',book:'Same title',goal:15,accumulated:1000,startedAt:null},Date.now()); assert.equal(result.record.bookId,'1'); assert.ok(savePages(s,'timer','20','',false).ok); assert.equal(loadSessions(s).sessions.length,2); assert.equal(bookPage(loadSessions(s).sessions,'1'),20); });
test('bad reads and failed writes never replace library data', () => { const s = storage(); s.setItem(libraryKey,'broken'); assert.equal(addBook(s,book('1')).ok,false); assert.equal(s.getItem(libraryKey),'broken'); const good = storage(); addBook(good,book('1')); const before = good.getItem(libraryKey); good.setItem = () => { throw Error(); }; assert.equal(moveBook(good,'1','finished').ok,false); assert.equal(good.getItem(libraryKey),before); });
import { readFileSync } from 'node:fs';
import { loadActive, saveActive, selectedLibraryBookId, libraryReadState } from './reading.mjs';
test('restored linked timer keeps its identity through finish and a following session', () => {
  const s = storage(); addBook(s, book('1')); addBook(s, book('2'));
  const timer = {id:'first',bookId:'2',book:'Same title',goal:15,accumulated:1000,startedAt:null};
  assert.ok(saveActive(s, timer));
  const restored = loadActive(s).active;
  const selected = selectedLibraryBookId(restored.bookId, loadLibrary(s));
  assert.equal(finishTimer(s, restored, Date.now()).record.bookId, '2');
  assert.ok(savePages(s, 'first', '10', '', false).ok);
  const next = {...timer, id:'second', bookId:selected};
  assert.equal(finishTimer(s, next, Date.now()).record.bookId, '2');
  assert.ok(savePages(s, 'second', '25', '', false).ok);
  assert.equal(bookPage(loadSessions(s).sessions, '2'), 25);
  assert.equal(bookPage(loadSessions(s).sessions, '1'), null);
});
test('only a successful read can establish that a selected book is missing', () => {
  assert.equal(selectedLibraryBookId('2', {books:[], error:true}), '2');
  assert.equal(selectedLibraryBookId('2', {books:[book('1')], error:false}), undefined);
  assert.equal(selectedLibraryBookId(undefined, {books:[book('2')], error:false}), undefined);
});
test('library read errors retain known books until a successful retry', () => {
  const prior = {books:[book('1')], error:false};
  const failed = libraryReadState(prior, {books:[], error:true});
  assert.deepEqual(failed, {books:[book('1')], error:true});
  const unrelatedTimerSuccess = finishTimer(storage(), {id:'t',book:'A',goal:15,accumulated:0,startedAt:null}, Date.now());
  assert.ok(unrelatedTimerSuccess.ok);
  assert.equal(failed.error, true);
  assert.deepEqual(libraryReadState(failed, {books:[book('2')], error:false}), {books:[book('2')], error:false});
});
test('library status controls use pressed buttons and picker changes resolve explicit identity', () => {
  const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(source, /aria-pressed=\{libraryTab === value\}/);
  assert.doesNotMatch(source, /role="tab(?:list)?"/);
  assert.match(source, /setSelectedBookId\(choice\?\.localId\?\?/);
  assert.match(source, /Retry library/);
});


test("book completion eligibility persists across status changes",()=>{const s=storage();addBook(s,book("a"));addBook(s,book("b"));const now=new Date(2026,11,28,12).getTime();finishTimer(s,{id:"read-a",bookId:"a",book:"Same title",goal:5,accumulated:60000,startedAt:null,startHour:9},now);assert.equal(loadSessions(s).sessions[0].startHour,9);assert.ok(moveBook(s,"a","finished",now).ok);assert.equal(loadLibrary(s).books[0].completionRewardDay,"2026-12-28");assert.ok(moveBook(s,"a","reading",now).ok);assert.ok(moveBook(s,"a","finished",now+86400000).ok);assert.equal(loadLibrary(s).books[0].completionRewardDay,"2026-12-28");assert.ok(moveBook(s,"b","finished",now).ok);assert.equal(loadLibrary(s).books[1].completionRewardDay,undefined);});
