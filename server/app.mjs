// Same-origin private hackathon server. Not a public multi-user API.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {makeClient} from '../sarvam/client.mjs';
import {generate,prepare} from '../sarvam/recap.mjs';
const DIST=fileURLToPath(new URL('../dist/',import.meta.url));
const LIMIT=2*1024*1024;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const safeText=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const day=/^\d{4}-\d{2}-\d{2}$/;
export function validateWav(b){
  return Buffer.isBuffer(b)&&b.length>44&&b.length<=44+16000*2*30&&b.toString('ascii',0,4)==='RIFF'&&b.readUInt32LE(4)===b.length-8&&b.toString('ascii',8,16)==='WAVEfmt '&&b.readUInt32LE(16)===16&&b.readUInt16LE(20)===1&&b.readUInt16LE(22)===1&&b.readUInt32LE(24)===16000&&b.readUInt32LE(28)===32000&&b.readUInt16LE(32)===2&&b.readUInt16LE(34)===16&&b.toString('ascii',36,40)==='data'&&b.readUInt32LE(40)===b.length-44&&(b.length-44)%2===0;
}
export function validateJpeg(b){return Buffer.isBuffer(b)&&b.length>=32&&b.length<=LIMIT&&b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217;}
export function validateRecapInput(d){
  if(!d||!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.period)||!Array.isArray(d.sessions)||!Array.isArray(d.notes)||d.sessions.length>100||d.notes.length>50)throw Error('Invalid recap input');
  const sessions=d.sessions.map(s=>{if(!s||!/^s[1-9]\d{0,2}$/.test(s.id)||!day.test(s.day)||!s.day.startsWith(d.period+'-')||!Number.isFinite(s.minutes)||s.minutes<=0||s.minutes>1440||!['morning','afternoon','evening','night','unknown'].includes(s.bucket)||!safeText(s.book,120))throw Error('Invalid session');return {id:s.id,day:s.day,minutes:s.minutes,bucket:s.bucket,book:s.book};});
  const notes=d.notes.map(n=>{if(!n||!/^n[1-9]\d{0,2}$/.test(n.id)||!safeText(n.text,1500)||!sessions.some(s=>s.id===n.sessionId))throw Error('Invalid note');return {id:n.id,sessionId:n.sessionId,text:n.text};});
  const result={period:d.period,sessions,notes};prepare(result);return result;
}
function reply(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
async function body(req,max){
  if(Number(req.headers['content-length'])>max)throw Error('oversized');
  const chunks=[];let count=0;for await(const chunk of req){count+=chunk.length;if(count>max)throw Error('oversized');chunks.push(chunk);}return Buffer.concat(chunks);
}
const isLocalHost=(host)=>/^(localhost|127\.0\.0\.1|\[::1\]|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d{1,5})?$/.test(host??'');
export function createApp({client,dist=DIST,maxCalls=20}={}){
  const nonce=randomBytes(32).toString('hex');let used=0,busy=false;
  return createServer(async(req,res)=>{
    if(!isLocalHost(req.headers.host))return reply(res,403,{error:'Private local server only.'});
    const url=new URL(req.url,'http://localhost');const path=url.pathname;
    if(path==='/api/unread/status'&&req.method==='GET')return reply(res,200,{available:!!client,remaining:Math.max(0,maxCalls-used),...(client?{token:nonce}:{})});
    if(path.startsWith('/api/unread/')){
      if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||req.headers['x-unread-token']!==nonce)return reply(res,403,{error:'Open Unread directly from the local server.'});
      if(!client)return reply(res,503,{error:'Sarvam is not configured on this server.'});
      if(busy||used>=maxCalls)return reply(res,429,{error:'AI demo limit reached or another request is running.'});
      busy=true;
      try{
        const input=await body(req,LIMIT);const type=req.headers['content-type']?.split(';')[0];let result;
        if(path==='/api/unread/voice'&&type==='audio/wav'&&validateWav(input)){
          used++;const out=await client.transcribe({bytes:input,name:'reflection.wav',type:'audio/wav'},'en-IN');result={text:out.transcript.slice(0,1500),needsReview:true};
        }else if(path==='/api/unread/photo'&&type==='image/jpeg'&&validateJpeg(input)){
          used++;const out=await client.photo({bytes:input,name:'highlight.jpg',type:'image/jpeg'},'en-IN',{attempts:12,interval:2500});result={text:out.text.slice(0,1500),partial:out.partial||out.text.length>1500,needsReview:true};
        }else if(path==='/api/unread/recap'&&type==='application/json'){
          const data=validateRecapInput(JSON.parse(input.toString('utf8')));if(prepare(data).status==='ready')used++;result=await generate(client,data);
          // Only reviewed candidate copy and derived stats go back; no provider metadata or evidence IDs.
          if(result.status==='review_required')result={stats:result.stats,status:result.status,identity:{title:result.identity.title,description:result.identity.description},insights:result.insights.map(({title,description})=>({title,description}))};
          else result={stats:result.stats,status:result.status};
        }else return reply(res,400,{error:'Unsupported or invalid AI input.'});
        return reply(res,200,result);
      }catch(error){return reply(res,400,{error:'Could not complete AI request. Check input, server configuration or try again later.'});}finally{busy=false;}
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return reply(res,405,{error:'Method not allowed'});
    if(path==='/'||path==='/unread'){res.writeHead(302,{Location:'/unread/'});return res.end();}
    // Serve only build entry and hashed assets, never env files or arbitrary filesystem paths.
    if(path!=='/unread/'&&!/^\/unread\/assets\/[A-Za-z0-9_.-]+\.(js|css|png|svg|ico)$/.test(path))return reply(res,404,{error:'Not found'});
    const rel=path==='/unread/'?'index.html':path.slice('/unread/'.length);
    try{const content=await readFile(resolve(dist,rel));res.writeHead(200,{'Content-Type':MIME[extname(rel)]??'application/octet-stream','Cache-Control':rel==='index.html'?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:content);}catch{return reply(res,404,{error:'Build missing. Run npm run build -- --base=/unread/.'});}
  });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const lan=process.argv.includes('--lan');const client=process.env.SARVAM_API_KEY?.trim()?makeClient({timeout:15000}):undefined;
  const server=createApp({client});server.requestTimeout=120000;server.headersTimeout=10000;server.maxConnections=24;
  server.listen(4173,lan?'0.0.0.0':'127.0.0.1',()=>console.log('Unread: http://localhost:4173/unread/ | Sarvam '+(client?'configured':'not configured')+(lan?' | Trusted LAN only; do not port-forward.':'')));
}
