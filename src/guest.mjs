// Browser-local guest preferences. No identity, email, token or network call.
import {validChoice} from './catalogue.mjs';
export const guestKey = 'unread-guest-plan-v1';
export const goalOptions = [5,10,15,20,30,45,60];
export const defaultPlan = { days: [1,2,3,4,5,6,0], dailyMinutes:20, annualBooks:null, book:'' };
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function nextDay(date = new Date()) {
  const next = new Date(date); next.setDate(next.getDate()+1); return dateKey(next);
}
export function validPlan(plan) {
  return !!plan && Array.isArray(plan.days) && plan.days.length>=1 && plan.days.length<=7 &&
    plan.days.every(n=>Number.isInteger(n)&&n>=0&&n<=6) && new Set(plan.days).size===plan.days.length &&
    goalOptions.includes(plan.dailyMinutes) &&
    (plan.annualBooks===null || Number.isInteger(plan.annualBooks)&&plan.annualBooks>=1&&plan.annualBooks<=365) &&
    typeof plan.book==='string' && plan.book.length<=120 && (plan.bookChoice===undefined || validChoice(plan.bookChoice) && plan.bookChoice.title===plan.book);
}
const validEntry = entry => !!entry && typeof entry.effectiveDay==='string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.effectiveDay) && validPlan(entry.plan);
export function readGuest(storage) {
  try {
    const raw=storage.getItem(guestKey);
    if (raw===null) return {history:[],error:false};
    const parsed=JSON.parse(raw);
    if (!Array.isArray(parsed)||!parsed.length||!parsed.every(validEntry)||parsed.some((entry,i)=>i>0&&entry.effectiveDay<=parsed[i-1].effectiveDay)) throw Error();
    return {history:parsed,error:false};
  } catch {return {history:[],error:true};}
}
export function planForDay(history, day) {
  return [...history].reverse().find(entry=>entry.effectiveDay<=day)?.plan ?? defaultPlan;
}
export function saveGuest(storage,plan,date=new Date()) {
  if(!validPlan(plan)) return {ok:false,error:'Choose at least one day and a valid goal.'};
  const read=readGuest(storage);
  if(read.error) return {ok:false,error:'Your saved plan could not be read. It has not been replaced.'};
  const day=read.history.length?nextDay(date):dateKey(date);
  if(read.history.some(entry=>entry.effectiveDay>day)) return {ok:false,error:'Check your device date before changing the plan.'};
  const history=[...read.history.filter(entry=>entry.effectiveDay<day),{effectiveDay:day,plan:{...plan,days:[...plan.days],book:plan.book.trim()}}];
  try {storage.setItem(guestKey,JSON.stringify(history));return {ok:true,history,effectiveDay:day};}
  catch {return {ok:false,error:'Could not save your reading plan on this device.'};}
}
