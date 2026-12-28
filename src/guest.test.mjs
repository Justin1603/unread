import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultPlan,readGuest,saveGuest,planForDay,guestKey,validPlan} from './guest.mjs';
const storage=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}};
const today=new Date(2026,11,28,12);
test('new guest can save a weekday plan immediately with no account',()=>{
  const s=storage();const plan={days:[1,2,3,4,5],dailyMinutes:30,annualBooks:12,book:'Example book'};
  assert.deepEqual(readGuest(s),{history:[],error:false});
  assert.equal(saveGuest(s,plan,today).ok,true);
  assert.deepEqual(planForDay(readGuest(s).history,'2026-12-28'),plan);
  assert.deepEqual(planForDay(readGuest(s).history,'2026-12-27'),defaultPlan);
});
test('goal edits start tomorrow, and repeat edits replace only the pending plan',()=>{
  const s=storage();saveGuest(s,defaultPlan,today);
  saveGuest(s,{...defaultPlan,dailyMinutes:30},today);
  saveGuest(s,{...defaultPlan,dailyMinutes:45},today);
  const {history}=readGuest(s);
  assert.equal(history.length,2);
  assert.equal(planForDay(history,'2026-12-28').dailyMinutes,20);
  assert.equal(planForDay(history,'2026-12-29').dailyMinutes,45);
});
test('bad values and corrupt or blocked storage do not overwrite a plan',()=>{
  const s=storage();assert.equal(validPlan({...defaultPlan,days:[]}),false);
  assert.equal(validPlan({...defaultPlan,days:[1,1]}),false);
  assert.equal(validPlan({...defaultPlan,dailyMinutes:17}),false);
  assert.equal(validPlan({...defaultPlan,annualBooks:0}),false);
  s.setItem(guestKey,'malformed');assert.equal(saveGuest(s,defaultPlan,today).ok,false);
  assert.equal(s.getItem(guestKey),'malformed');
  const blocked=storage();blocked.setItem=()=>{throw new Error()};assert.equal(saveGuest(blocked,defaultPlan,today).ok,false);
});
