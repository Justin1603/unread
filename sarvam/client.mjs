import { readFile, stat } from "node:fs/promises";
import { basename, extname } from "node:path";
import { randomUUID } from "node:crypto";

const API = "https://api.sarvam.ai";
const MIME = {
  ".wav":"audio/wav", ".mp3":"audio/mpeg", ".m4a":"audio/mp4", ".mp4":"audio/mp4",
  ".ogg":"audio/ogg", ".webm":"audio/webm", ".flac":"audio/flac",
  ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".png":"image/png"
};
export class SarvamError extends Error {
  constructor(message, status) { super(message); this.name = "SarvamError"; this.status = status; }
}
export function makeClient({key = process.env.SARVAM_API_KEY, fetchImpl = fetch,
  timeout = 30000, sleep = ms => new Promise(r => setTimeout(r, ms))} = {}) {
  if (!key || !key.trim()) throw new SarvamError("Set SARVAM_API_KEY in local .env.local; never commit it.");
  async function request(path, {method="GET", body, headers={}} = {}) {
    // Fixed origin, no redirects: never send API key to another host.
    const response = await fetchImpl(API + path, {
      method, body, headers: {"api-subscription-key":key, ...headers},
      signal:AbortSignal.timeout(timeout), redirect:"error"
    });
    if (!response.ok) throw new SarvamError("Sarvam request failed (HTTP " + response.status + ")", response.status);
    return response.json();
  }
  async function upload(path, file, fields, kind, headers={}) {
    const type = MIME[extname(file).toLowerCase()];
    if (!type?.startsWith(kind + "/")) throw new SarvamError("Unsupported sample file type");
    const size = (await stat(file)).size;
    if (!size || size > 8*1024*1024) throw new SarvamError("Sample must be 1 byte to 8 MB");
    const fd = new FormData();
    fd.append("file",new Blob([await readFile(file)],{type}),basename(file));
    for (const [name, value] of Object.entries(fields)) fd.set(name,value);
    return request(path,{method:"POST",body:fd,headers});
  }
  return {
    async transcribe(file, language="en-IN") {
      const res = await upload("/speech-to-text",file,{model:"saaras:v4",mode:"transcribe",language_code:language},"audio");
      if (typeof res.transcript!=="string" || !res.transcript.trim()) throw new SarvamError("No usable transcript; retry or skip");
      return {transcript:res.transcript, needsReview:true};
    },
    async photo(file, language="en-IN", {attempts=12, interval=2500} = {}) {
      const job = await upload("/doc-ai/v1/job/parse",file,{language,output_format:"md"},"image",{"Idempotency-Key":randomUUID()});
      if (typeof job.job_id!=="string" || !job.job_id) throw new SarvamError("Photo job ID missing");
      const path = "/doc-ai/v1/job/" + encodeURIComponent(job.job_id);
      for (let i=0;i<attempts;i++) {
        const res = await request(path+"/status");
        if (res.status==="failed" || res.status==="rejected") throw new SarvamError("Photo extraction failed; retry or skip");
        if (res.status==="completed" || res.status==="partially_completed") {
          const result = await request(path+"/results");
          return extractText(result, res.status==="partially_completed");
        }
        if (i+1<attempts) await sleep(interval);
      }
      throw new SarvamError("Photo timeout; check the job in your account or skip");
    },
    async recap(messages, schema) {
      const res = await request("/v2/chat/completions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        model:"sarvam-105b", messages, max_tokens:1600, stream:false,
        response_format:{type:"json_schema",json_schema:{name:"unread_recap",strict:true,schema}}
      })});
      const content = res.choices?.[0]?.message?.content;
      if (typeof content!=="string") throw new SarvamError("No recap content");
      try { return JSON.parse(content); } catch { throw new SarvamError("Recap did not return valid JSON"); }
    }
  };
}
export function extractText(result, partial=false) {
  const text = (result.documents ?? []).flatMap(d => [...(d.pages ?? [])].sort((a,b)=>a.page_num-b.page_num)
    .flatMap(p=>[...(p.blocks ?? [])].sort((a,b)=>a.reading_order-b.reading_order)
    .map(b=>typeof b.text==="string"?b.text.trim():""))).filter(Boolean).join("\n");
  if (!text) throw new SarvamError("No readable text; retry or skip");
  return {text, partial:partial || result.status==="partially_completed", needsReview:true};
}
