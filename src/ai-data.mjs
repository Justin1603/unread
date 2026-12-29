export const notesKey='unread-private-notes-v1';
const valid=n=>n&&typeof n.sessionId==='string'&&n.sessionId.length<=160&&['reflection','highlight'].includes(n.kind)&&typeof n.text==='string'&&n.text.trim()&&n.text.length<=1500;
export function loadNotes(storage){try{const raw=storage.getItem(notesKey);const notes=raw===null?[]:JSON.parse(raw);if(!Array.isArray(notes)||!notes.every(valid))throw Error();return {notes,error:false};}catch{return {notes:[],error:true};}}
export function saveNote(storage,note){const old=loadNotes(storage);if(old.error||!valid(note))return {ok:false,notes:old.notes};const notes=[...old.notes.filter(n=>n.sessionId!==note.sessionId||n.kind!==note.kind),{sessionId:note.sessionId,kind:note.kind,text:note.text.trim()}];try{storage.setItem(notesKey,JSON.stringify(notes));return {ok:true,notes};}catch{return {ok:false,notes:old.notes};}}
export function removeNote(storage,sessionId,kind){const old=loadNotes(storage);if(old.error)return {ok:false,notes:old.notes};const notes=old.notes.filter(n=>n.sessionId!==sessionId||n.kind!==kind);try{storage.setItem(notesKey,JSON.stringify(notes));return {ok:true,notes};}catch{return {ok:false,notes:old.notes};}}
export function monthData(sessions,notes,period){
  const unique=new Set(),idMap=new Map();const eligible=sessions.filter(s=>s.id&&s.day?.startsWith(period+'-')&&Number.isSafeInteger(s.seconds)&&s.seconds>0&&s.seconds<=86400&&!unique.has(s.id)&&unique.add(s.id));
  const records=eligible.slice(-100).map((s,i)=>{const id='s'+(i+1);idMap.set(s.id,id);const h=s.startHour;return {id,day:s.day,minutes:s.seconds/60,bucket:!Number.isInteger(h)?'unknown':h>=5&&h<12?'morning':h>=12&&h<17?'afternoon':h>=17&&h<21?'evening':'night',book:s.book};});
  const reviewed=notes.filter(n=>valid(n)&&idMap.has(n.sessionId)).slice(-50).map((n,i)=>({id:'n'+(i+1),sessionId:idMap.get(n.sessionId),text:n.text}));
  const stats={period,readingDays:new Set(eligible.map(s=>s.day)).size,readingMinutes:Math.floor(eligible.reduce((n,s)=>n+s.seconds,0)/60),sessions:eligible.length,morningSessions:eligible.filter(s=>s.startHour>=5&&s.startHour<12).length,distinctBooks:new Set(eligible.map(s=>s.book)).size};
  return {data:{period,sessions:records,notes:reviewed},stats,limited:eligible.length>100||notes.filter(n=>valid(n)&&idMap.has(n.sessionId)).length>50};
}
