import {test} from 'node:test';
import assert from 'node:assert/strict';
import {progressFor,levelFor,GOAL_BONUS} from './rewards.mjs';
import {defaultPlan} from './guest.mjs';
const session=(id,day,minutes,extra={})=>({id,day,seconds:minutes*60,book:'Test book',...extra});
const plan=(dailyMinutes=20,days=[1,2,3,4,5],effectiveDay='2026-12-01')=>[{effectiveDay,plan:{...defaultPlan,dailyMinutes,days}}];
const date=(n)=>new Date(Date.UTC(2026,11,n)).toISOString().slice(0,10);
test('every locked goal awards exactly its scaled daily bonus',()=>{
  for(const [minutes,bonus] of Object.entries(GOAL_BONUS)){
    const g=Number(minutes),day='2026-12-28';const result=progressFor([session('a',day,g)],plan(g),[],day);
    assert.equal(result.xp,g+bonus);assert.equal(result.streak,1);
  }
});
test('cumulative sub-minute time, cap, one goal bonus and duplicate session defense',()=>{
  const day='2026-12-28';
  const records=[session('a',day,.5),session('b',day,.5),session('c',day,19),session('d',day,100),session('d',day,100)];
  const r=progressFor(records,plan(),[],day);assert.equal(r.xp,90);assert.equal(r.perSession.get('a').total,0);assert.equal(r.perSession.get('b').total,1);assert.equal(r.perSession.get('c').goalXP,30);assert.equal(r.perSession.get('d').timeXP,40);assert.equal(r.readingSeconds,7200);
});
test('weekend rest does not increment or reset streak, and an unfinished current day is not missed yet',()=>{
  const records=[session('f','2026-12-25',20),session('s','2026-12-26',20),session('m','2026-12-28',20)];
  assert.equal(progressFor(records,plan(),[],'2026-12-28').streak,2);
  assert.equal(progressFor(records,plan(),[],'2026-12-29').streak,2);
  assert.equal(progressFor(records,plan(),[],'2026-12-30').streak,0);
  assert.equal(progressFor(records,plan(),[],'2026-12-30').best,2);
});
test('goal and schedule changes affect future days only',()=>{
  const p=[...plan(20),{effectiveDay:'2026-12-29',plan:{...defaultPlan,dailyMinutes:30,days:[2,3,4,5]}}];
  const records=[session('a','2026-12-28',20),session('b','2026-12-29',20),session('c','2026-12-30',30)];
  const result=progressFor(records,p,[],'2026-12-30');
  assert.equal(result.perSession.get('a').goalXP,30);
  assert.equal(result.perSession.get('b').goalXP,0);
  assert.equal(result.perSession.get('c').goalXP,40);
  assert.equal(result.streak,1);
});
test('7 and 30 day milestone bonuses occur once even after streak resets',()=>{
  const p=plan(5,[0,1,2,3,4,5,6]);
  const records=Array.from({length:30},(_,i)=>session('a'+i,date(i+1),5));
  records.push(...Array.from({length:30},(_,i)=>session('b'+i,date(i+32),5)));
  const result=progressFor(records,p,[],date(61));
  assert.equal(result.best,30);assert.equal(result.xp,60*15+50+200);
  assert.equal(result.perSession.get('a6').milestoneXP,50);assert.equal(result.perSession.get('a29').milestoneXP,200);
  assert.equal(result.perSession.get('b6').milestoneXP,0);
});
test('books and badges are deduplicated; no XP from pages or future or ID-less rows',()=>{
  const day='2026-12-28';
  const b={title:'Example',author:'Author',catalogKey:'/works/OL123W',completedOn:day,completionRewardDay:day};
  const records=[session('a',day,1,{startHour:7,pages:{current:99999}}),session('b','2027-01-01',60),session(undefined,day,60)];
  const result=progressFor(records,plan(),[{...b,id:'b1'},{...b,id:'b2'},{id:'b3',title:'Other',author:'',status:'finished'}],day);
  assert.equal(result.xp,51);assert.equal(result.annualBooks,1);assert.equal(result.badges.find(b=>b.name==='Early Bird').earned,true);
  assert.equal(result.badges.find(b=>b.name==='Finisher').earned,true);assert.equal(result.badges.find(b=>b.name==='Night Owl').earned,false);
  assert.equal(levelFor(249).number,1);assert.equal(levelFor(250).title,'Explorer');assert.equal(levelFor(25000).next,null);
});
