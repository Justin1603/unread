import {coverUrl} from './catalogue.mjs';
import {formatTime} from './reading.mjs';
export const CARD_FORMATS=Object.freeze({square:{width:1080,height:1080},story:{width:1080,height:1920}});
const clean=(value,max=120)=>typeof value==='string'?value.replace(/\s+/gu,' ').trim().slice(0,max):'';
const safeCount=value=>Number.isSafeInteger(value)&&value>=0?value:0;
// Deliberate allowlist: no notes, images of passages, user IDs or private capture data.
export function sessionCardData(session,reward){
  const page=session.pageStatus==='logged'&&session.pages?.current;
  const previous=session.pages?.previous;
  return {title:clean(session.book)||'Untitled book',author:clean(session.bookMeta?.author),cover:coverUrl(session.bookMeta),
    duration:formatTime(safeCount(session.seconds)),xp:safeCount(reward?.total),streak:safeCount(reward?.streak),
    day:/^\d{4}-\d{2}-\d{2}$/.test(session.day)?session.day:'',
    pages:Number.isSafeInteger(page)&&page>=0&&Number.isSafeInteger(previous)&&previous>=0&&page>=previous?page-previous:null,
    milestone:reward?.milestoneXP===200?'30-DAY STREAK':reward?.milestoneXP===50?'7-DAY STREAK':reward?.goalReached?'DAILY GOAL MET':''};
}
// Split long words as well as normal sentences; ellipsis is measured, not character-count guessed.
export function wrapText(ctx,text,maxWidth,maxLines){
  const lines=[]; let line='';
  for(const word of text.split(' ').filter(Boolean)){
    if(line&&ctx.measureText(line+' '+word).width<=maxWidth){line+=' '+word;continue;}
    if(line){lines.push(line);line='';}
    for(const char of Array.from(word)){
      if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line='';}
      line+=char;
    }
  }
  if(line)lines.push(line);
  if(lines.length<=maxLines)return lines;
  const clipped=lines.slice(0,maxLines);let last=clipped[maxLines-1];
  while(last&&ctx.measureText(last+'…').width>maxWidth)last=Array.from(last).slice(0,-1).join('');
  clipped[maxLines-1]=last+'…';return clipped;
}
function label(ctx,value,x,y,size=24,color='#A3A3A3',weight=650){ctx.font=`${weight} ${size}px Geist, Inter, Arial, sans-serif`;ctx.fillStyle=color;ctx.fillText(value,x,y);}
function block(ctx,value,x,y,maxWidth,size,lines,leading,color='#fff',weight=600){ctx.font=`${weight} ${size}px Geist, Inter, Arial, sans-serif`;ctx.fillStyle=color;const wrapped=wrapText(ctx,value,maxWidth,lines);wrapped.forEach((s,i)=>ctx.fillText(s,x,y+i*leading));return wrapped.length;}
function box(ctx,x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
function imageWithin(ctx,image,x,y,w,h){const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);const iw=image.naturalWidth*scale,ih=image.naturalHeight*scale;ctx.drawImage(image,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
export function drawSessionCard(canvas,data,format,image=null){
  const {width:W,height:H}=CARD_FORMATS[format]??CARD_FORMATS.square;canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');if(!c)throw Error('Image rendering is unavailable');const story=format==='story';
  c.fillStyle='#111111';c.fillRect(0,0,W,H);c.textBaseline='alphabetic';
  const pad=76,coverY=story?386:216,coverH=story?525:292,coverW=story?350:198;
  // Original editorial composition: restrained brand accent, generous margins, large numeric metrics.
  label(c,'unread',pad,story?214:106,54,'#fff',750);const brandWidth=c.measureText('unread').width;label(c,'.',pad+brandWidth,story?214:106,54,'#EE5A2B',750);
  label(c,'READING SESSION',pad,story?314:169,23,'#F28B66');
  box(c,pad,coverY,coverW,coverH,12,'#2A2A2A');
  if(image)imageWithin(c,image,pad,coverY,coverW,coverH);
  else {box(c,pad,coverY,coverW,coverH,12,'#E6CFB0');label(c,'U',pad+coverW*.29,coverY+coverH*.59,story?155:96,'#514332',750);}
  const tx=pad+coverW+40,tw=W-pad-tx;
  const titleTop=coverY+(story?70:47);const n=block(c,data.title,tx,titleTop,tw,story?49:48,story?6:4,story?55:51);
  if(data.author)block(c,data.author,tx,titleTop+n*(story?55:51)+13,tw,26,story?3:2,31,'#A3A3A3',400);
  const metricY=story?1028:581;
  c.fillStyle='#333';c.fillRect(pad,metricY-36,W-pad*2,2);
  label(c,'READING TIME',pad,metricY+12,25);block(c,data.duration,pad,metricY+(story?158:115),W-2*pad,story?144:114,1,120,'#fff',650);
  const secondY=story?1310:774;const left=pad,right=565;
  label(c,'XP EARNED',left,secondY,25);block(c,`+${data.xp}`,left,secondY+(story?102:82),435,story?90:76,1,90,'#F28B66');
  label(c,'DAY STREAK',right,secondY,25);block(c,String(data.streak),right,secondY+(story?102:82),W-pad-right,story?90:76,1,90,'#fff');
  const footerY=story?1598:957;const extras=[data.milestone,data.pages===null?'':`${data.pages} PAGES READ`].filter(Boolean).join('  ·  ');
  if(extras)block(c,extras,pad,footerY-25,W-pad*2,24,1,28,'#F28B66',650);
  c.fillStyle='#333';c.fillRect(pad,footerY+1,W-pad*2,2);
  label(c,'Read more. One day at a time.',pad,footerY+52,25,'#A3A3A3',400);
  if(data.day){c.font='500 20px Geist, Inter, Arial, sans-serif';const ww=c.measureText(data.day).width;label(c,data.day,W-pad-ww,footerY+52,20,'#A3A3A3',500);}
  return canvas;
}
// Use anonymous CORS; a blocked or missing cover must never taint the exported image.
export function loadCardCover(url,timeout=3500){
  if(!url)return Promise.resolve(null);
  return new Promise(resolve=>{const img=new Image();let settled=false;const done=value=>{if(settled)return;settled=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(value);};const timer=setTimeout(()=>done(null),timeout);img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.onload=()=>done(img.naturalWidth>1&&img.naturalHeight>1?img:null);img.onerror=()=>done(null);img.src=url;});
}
export function pngBlob(canvas){return new Promise((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not create image')),'image/png');}catch(error){reject(error);}});}
export async function renderSessionCard(data,format){
  const image=await loadCardCover(data.cover);const canvas=document.createElement('canvas');
  try{return {blob:await pngBlob(drawSessionCard(canvas,data,format,image)),fallback:!image&&!!data.cover};}
  catch(error){if(!image)throw error;return {blob:await pngBlob(drawSessionCard(canvas,data,format)),fallback:true};}
}
export function fileNameForCard(day,format){return `unread-session${/^\d{4}-\d{2}-\d{2}$/.test(day)?'-'+day:''}-${format==='story'?'story':'square'}.png`;}
