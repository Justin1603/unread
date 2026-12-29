export type AIStatus={available:boolean;token?:string;remaining?:number};
export async function aiStatus():Promise<AIStatus>{
  if(location.hostname.endsWith('.github.io'))return {available:false};
  try{const res=await fetch('/api/unread/status',{signal:AbortSignal.timeout(3500),cache:'no-store'});if(!res.ok)return {available:false};const s=await res.json();return s.available===true&&typeof s.token==='string'?s:{available:false};}catch{return {available:false};}
}
export async function aiRequest(kind:string,body:Blob|string,contentType:string,signal?:AbortSignal){
  const status=await aiStatus();if(!status.available||!status.token)throw Error('AI is unavailable on this host. You can still type a note.');
  const timeout=AbortSignal.timeout(110000);
  const response=await fetch('/api/unread/'+kind,{method:'POST',headers:{'Content-Type':contentType,'X-Unread-Token':status.token},body,signal:signal?AbortSignal.any([signal,timeout]):timeout});
  const result=await response.json();if(!response.ok)throw Error(typeof result.error==='string'?result.error:'AI not available. Try again or skip.');return result;
}
// Decode locally and send only a bounded, canonical 16 kHz mono PCM WAV.
export async function toWav(file:Blob){
  if(file.size>8*1024*1024)throw Error('Choose an audio clip under 8 MB.');
  const context=new AudioContext();let audio:AudioBuffer;
  try{audio=await context.decodeAudioData(await file.arrayBuffer());}finally{await context.close();}
  if(audio.duration<=0||audio.duration>30)throw Error('Choose a voice clip of 30 seconds or less.');
  const offline=new OfflineAudioContext(1,Math.max(1,Math.floor(audio.duration*16000)),16000);
  const source=offline.createBufferSource();source.buffer=audio;source.connect(offline.destination);source.start();
  const rendered=await offline.startRendering(),samples=rendered.getChannelData(0);const out=new ArrayBuffer(44+samples.length*2),v=new DataView(out);
  const str=(at:number,s:string)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
  str(0,'RIFF');v.setUint32(4,out.byteLength-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples.length*2,true);samples.forEach((n,i)=>v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,n))*32767),true));return new Blob([out],{type:'audio/wav'});
}
export async function toPhoto(file:File){
  if(file.size>12*1024*1024||!file.type.startsWith('image/'))throw Error('Choose a photo under 12 MB.');
  const bitmap=await createImageBitmap(file);try{const ratio=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image unavailable');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);return await new Promise<Blob>((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('Image unavailable')),'image/jpeg',.82));}finally{bitmap.close();}
}
