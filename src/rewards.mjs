// Pure guest-preview reward rules. Never use browser-derived totals in real leaderboards.
import {planForDay} from './guest.mjs';
export const GOAL_BONUS={5:10,10:18,15:25,20:30,30:40,45:45,60:50};
export const LEVELS=[
  {title:'Beginner',xp:0},{title:'Explorer',xp:250},{title:'Regular',xp:750},
  {title:'Enthusiast',xp:1500},{title:'Bibliophile',xp:3000},{title:'Scholar',xp:6000},
  {title:'Master',xp:12000},{title:'Legend',xp:25000}
];
const DAY=86400000;
export function dayNumber(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const ms=Date.parse(day+'T00:00:00Z');
  return Number.isFinite(ms)&&ms>=Date.UTC(1970,0,1)&&new Date(ms).toISOString().slice(0,10)===day?Math.floor(ms/DAY):null;
}
const dayLabel=n=>new Date(n*DAY).toISOString().slice(0,10);
export const bookRewardKey=b=>b.catalogKey||('manual:'+b.title.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')+'|'+b.author.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '));
export function uniqueSessions(sessions,today){
  const todayN=dayNumber(today);const ids=new Set();
  return sessions.filter(s=>{
    const d=dayNumber(s.day);
    if(!s.id||typeof s.id!=='string'||ids.has(s.id)||d===null||todayN===null||d>todayN||!Number.isSafeInteger(s.seconds)||s.seconds<0)return false;
    ids.add(s.id);return true;
  });
}
export function levelFor(xp){
  const index=LEVELS.findLastIndex(level=>xp>=level.xp);
  const level=LEVELS[Math.max(index,0)],next=LEVELS[index+1];
  return {number:Math.max(index,0)+1,title:level.title,threshold:level.xp,next:next?.xp??null,progress:next?Math.min(1,(xp-level.xp)/(next.xp-level.xp)):1};
}
export function progressFor(sessions,plans,books,today){
  const valid=uniqueSessions(sessions,today);
  const dayN=dayNumber(today);
  const byDay=new Map(), perSession=new Map(), days=new Map();
  for(const s of valid){if(!byDay.has(s.day))byDay.set(s.day,[]);byDay.get(s.day).push(s);}
  let xp=0,streak=0,best=0,goalDays=0,readingDays=0,readingSeconds=0;
  const awarded=new Set();
  const first=valid.reduce((min,s)=>Math.min(min,dayNumber(s.day)),dayN??0);
  for(let n=first;dayN!==null&&n<=dayN;n++){
    const day=dayLabel(n), plan=planForDay(plans,day), scheduled=plan.days.includes(new Date(n*DAY).getUTCDay());
    let seconds=0,dayXP=0,reached=false;
    for(const s of byDay.get(day)??[]){
      const prior=seconds;
      // Exact seconds are accumulated; cap only XP, never logged reading minutes.
      seconds+=s.seconds;
      const timeXP=Math.min(60,Math.floor(seconds/60))-Math.min(60,Math.floor(prior/60));
      const goalXP=!reached&&seconds>=plan.dailyMinutes*60?GOAL_BONUS[plan.dailyMinutes]??0:0;
      let milestoneXP=0;
      if(!reached&&seconds>=plan.dailyMinutes*60){
        reached=true;goalDays++;
        if(scheduled){
          streak++;best=Math.max(best,streak);
          for(const [milestone,bonus] of [[7,50],[30,200]])if(streak>=milestone&&!awarded.has(milestone)){awarded.add(milestone);milestoneXP+=bonus;}
        }
      }
      const total=timeXP+goalXP+milestoneXP;
      perSession.set(s.id,{timeXP,goalXP,milestoneXP,total,streak,goalReached:!!goalXP});
      dayXP+=total;
    }
    // A scheduled day has until midnight to qualify; rest days never break or increment.
    if(scheduled&&!reached&&n<dayN)streak=0;
    if(seconds>0)readingDays++;
    readingSeconds+=seconds;xp+=dayXP;
    if(byDay.has(day)||n===dayN)days.set(day,{seconds,xp:dayXP,reached,scheduled,streak});
  }
  const completions=new Set(),annualCompletions=new Set(),rewardedBooks=new Set();
  let bookXP=0;
  let todayBookXP=0;
  for(const book of books){
    const key=bookRewardKey(book),completed=dayNumber(book.completedOn),rewarded=dayNumber(book.completionRewardDay);
    if(completed!==null&&dayN!==null&&completed<=dayN){
      completions.add(key);
      if(book.completedOn.slice(0,4)===today.slice(0,4))annualCompletions.add(key);
    }
    // Stored completion eligibility was captured when the user marked the book finished.
    if(rewarded!==null&&dayN!==null&&rewarded<=dayN&&!rewardedBooks.has(key)){
      rewardedBooks.add(key);bookXP+=50;if(book.completionRewardDay===today)todayBookXP+=50;
    }
  }
  xp+=bookXP;
  const level=levelFor(xp);
  const badges=[
    {name:'First Chapter',mark:'✦',rule:'Read for one minute',earned:readingSeconds>=60},
    {name:'On Fire',mark:'♨',rule:'7-day reading streak',earned:best>=7},
    {name:'Unstoppable',mark:'↗',rule:'30-day reading streak',earned:best>=30},
    {name:'Early Bird',mark:'☀',rule:'Read from 5–10 AM',earned:valid.some(s=>s.seconds>=60&&s.startHour>=5&&s.startHour<10)},
    {name:'Night Owl',mark:'☾',rule:'Read after 8 PM or before 2 AM',earned:valid.some(s=>s.seconds>=60&&Number.isInteger(s.startHour)&&(s.startHour>=20||s.startHour<2))},
    {name:'Finisher',mark:'✓',rule:'Finish your first book',earned:rewardedBooks.size>=1},
    {name:'Bookworm',mark:'▤',rule:'Finish 5 books',earned:rewardedBooks.size>=5},
    {name:'Dedicated',mark:'◎',rule:'Meet 30 daily goals',earned:goalDays>=30},
    {name:'Champion',mark:'★',rule:'365-day reading streak',earned:best>=365},
  ];
  return {xp,todayXP:(days.get(today)?.xp??0)+todayBookXP,streak,best,goalDays,readingDays,readingSeconds,bookXP,completedBooks:completions.size,annualBooks:annualCompletions.size,days,perSession,level,badges};
}
