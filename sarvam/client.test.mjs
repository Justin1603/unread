import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeClient, extractText, SarvamError } from "./client.mjs";
import { fixture } from "./fixture.mjs";
import { aggregate, generate, validate } from "./recap.mjs";
const valid = {identity:{title:"The Routine Builder",description:"You connect easier starts with protected attention.",evidenceIds:["n1","n2"]},
  insights:[{title:"Morning momentum",description:"Your morning sessions appear connected to consistent routines.",evidenceIds:["s1","s2","n3"]}]};
test("aggregate is deterministic and fictional",()=>assert.deepEqual(aggregate(fixture),{period:"2026-11",readingDays:6,readingMinutes:125,sessions:6,morningSessions:5,distinctBooks:3}));
test("recap rejects invented evidence",()=>assert.throws(()=>validate({...valid,identity:{...valid.identity,evidenceIds:["missing","n2"]}},fixture),/Invalid recap/));
test("sparse history avoids API calls",async()=>{const result=await generate({recap:()=>{throw Error("should not call")}}, {...fixture,notes:[]});assert.equal(result.status,"insufficient_data");});
test("model failure falls back to accurate stats",async()=>{const result=await generate({recap:async()=>{throw Error("unavailable")}},fixture);assert.equal(result.status,"ai_unavailable");assert.equal(result.stats.readingMinutes,125);});
test("valid output requires human review",async()=>{const result=await generate({recap:async()=>valid},fixture);assert.equal(result.status,"review_required");});
test("bad meta card is discarded without losing valid insights",()=>{
  const result=validate({...valid,insights:[...valid.insights,{title:":)",description:"Oops, I accidentally included a non-ASCII character.",evidenceIds:["s4","n1"]}]},fixture);
  assert.equal(result.insights.length,1);assert.equal(result.discardedInsights,1);
});
test("internal evidence IDs are forbidden in user-facing copy",()=>{
  const result=validate({...valid,insights:[...valid.insights,{title:"Attention arc",description:"n2 confirms the phone removal goal.",evidenceIds:["s3","n2"]}]},fixture);
  assert.equal(result.discardedInsights,1);
});
test("no publishable insights returns stats rather than a broken card",async()=>{
  const result=await generate({recap:async()=>({...valid,insights:[{title:":)",description:"Oops, I accidentally included a non-ASCII character.",evidenceIds:["s4","n1"]}]})},fixture);
  assert.equal(result.status,"ai_unavailable");assert.equal(result.stats.readingMinutes,125);assert.equal(result.diagnostic.code,"no_publishable_insights");
});
test("safe diagnostics distinguish invalid identity from provider HTTP error",async()=>{
  const bad=await generate({recap:async()=>({...valid,identity:{...valid.identity,evidenceIds:["wrong","n2"]}})},fixture);
  assert.deepEqual(bad.diagnostic,{code:"invalid_identity",reason:"unknown_evidence_id"});
  const unavailable=await generate({recap:async()=>{throw new SarvamError("secret must not appear",429)}},fixture);
  assert.deepEqual(unavailable.diagnostic,{code:"provider_http_error",httpStatus:429});
  assert.ok(!JSON.stringify(unavailable).includes("secret must not appear"));
});
test("over-target but bounded copy is kept for editorial review",()=>{
  const description="Your reading notes connect making it easier to begin with protecting your attention. You also reflected on calm routines that are easier to maintain when you prepare the space in advance, suggesting a recurring interest in reducing friction.";
  const result=validate({...valid,insights:[{...valid.insights[0],description}]},fixture);
  assert.equal(result.status,"review_required");assert.equal(result.insights[0].description,description);
  assert.deepEqual(result.editorialWarnings,[{card:"insight_1",field:"description",characters:description.length,target:180}]);
});
test("long copy does not bypass evidence leaks or hard caps",()=>{
  const description="Your reading reflections connect consistent routines with attention. ".repeat(4)+" n2 confirms the focus goal.";
  assert.equal(validate({...valid,insights:[...valid.insights,{...valid.insights[0],description}]},fixture).discardedInsights,1);
  assert.equal(validate({...valid,insights:[...valid.insights,{...valid.insights[0],description:"Long reading reflection. ".repeat(30)}]},fixture).discardedInsights,1);
});
test("JSON request uses correct host, auth, model and strict schema",async()=>{
  const c=makeClient({key:"TEST_ONLY",fetchImpl:async(url,options)=>{
    assert.equal(url,"https://api.sarvam.ai/v2/chat/completions");assert.equal(options.headers["api-subscription-key"],"TEST_ONLY");assert.equal(options.redirect,"error");
    const b=JSON.parse(options.body); assert.equal(b.model,"sarvam-105b");assert.equal(b.response_format.type,"json_schema");assert.equal(b.response_format.json_schema.strict,true);assert.equal(b.max_tokens,2400);
    return Response.json({choices:[{message:{content:JSON.stringify(valid)}}]});
  }}); assert.equal((await generate(c,fixture)).status,"review_required");
});
test("recap rejects the copied instructions seen in the live response",async()=>{
  const result=await generate({recap:async()=>({...valid,identity:{title:"The Curious Explorer",description:"You are a playful, non-clinical identity.",evidenceIds:["n1","n2","n3"]}})},fixture);
  assert.deepEqual(result.diagnostic,{code:"invalid_identity",reason:"description_prompt_echo"});
  const insights=await generate({recap:async()=>({...valid,insights:[{title:"Attention as a Ritual",description:"One or two surprising, distinct insights based on their real records.",evidenceIds:["n2","n3"]}]})},fixture);
  assert.deepEqual(insights.diagnostic,{code:"no_publishable_insights",reasons:["description_prompt_echo"]});
});
test("recap rejects unsupported pace labels",async()=>{
  const result=await generate({recap:async()=>({...valid,identity:{...valid.identity,title:"The Curious Slow-Reader"}})},fixture);
  assert.deepEqual(result.diagnostic,{code:"invalid_identity",reason:"title_unsupported_pace_label"});
});
test("recap rejects duplicate descriptions and headings",()=>{
  const result=validate({...valid,insights:[...valid.insights,{...valid.insights[0],title:"A Morning Habit",description:valid.insights[0].description.toUpperCase()},{...valid.insights[0],description:"Your reading sessions take place before the rest of your day."}]},fixture);
  assert.equal(result.insights.length,1);
  assert.equal(result.discardedInsights,2);
});
test("missing key fails closed",()=>assert.throws(()=>makeClient({key:""}),/SARVAM_API_KEY/));
test("OCR block ordering",()=>assert.deepEqual(extractText({documents:[{pages:[{page_num:1,blocks:[{text:"second",reading_order:2},{text:"first",reading_order:1}]}]}]}),{text:"first\nsecond",partial:false,needsReview:true}));
test("voice multipart and photo polling use documented endpoints",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"unread-test-"));
  try {
    const voice=join(dir,"test.wav"),photo=join(dir,"test.png"); await writeFile(voice,"mock audio");await writeFile(photo,"mock image");
    const calls=[];
    const c=makeClient({key:"TEST_ONLY",sleep:async()=>{},fetchImpl:async(url,opt)=>{
      calls.push(url); if(url.endsWith("/speech-to-text")) {assert.equal(opt.body.get("model"),"saaras:v4"); return Response.json({transcript:"An original test reflection."});}
      if(url.endsWith("/parse")) {assert.equal(opt.body.get("output_format"),"md");assert.ok(opt.headers["Idempotency-Key"]);return Response.json({job_id:"mock-job"});}
      if(url.endsWith("/status")) return Response.json({status:"completed"});
      return Response.json({documents:[{pages:[{page_num:1,blocks:[{text:"An original sample.",reading_order:1}]}]}]});
    }});
    assert.equal((await c.transcribe(voice)).transcript,"An original test reflection.");
    assert.equal((await c.photo(photo)).text,"An original sample.");
    assert.equal(calls.length,4);
  } finally {await rm(dir,{recursive:true,force:true});}
});

test("model response metadata is available before parsing, with no raw text or secrets",async()=>{
  let details;
  const c=makeClient({key:"TEST_ONLY",fetchImpl:async()=>Response.json({choices:[{finish_reason:"stop",message:{content:"not json",reasoning_content:"never log me"}}]})});
  const result=await generate({recap:messages=>c.recap(messages,{onDiagnostic:m=>{details=m;}})},fixture);
  assert.deepEqual(details,{finishReason:"stop",contentType:"string",contentCharacters:8});
  assert.deepEqual(result.diagnostic,{code:"invalid_model_json"});
});
test("truncated and missing provider output have separate diagnostic codes",async()=>{
  for (const [payload,code] of [
    [{choices:[{finish_reason:"length",message:{content:"{"}}]},"output_truncated"],
    [{choices:[{finish_reason:"stop",message:{content:null}}]},"missing_recap_content"],
    [{choices:[]},"missing_choice"]]) {
    const c=makeClient({key:"TEST_ONLY",fetchImpl:async()=>Response.json(payload)});
    assert.equal((await generate(c,fixture)).diagnostic.code,code);
  }
});
test("accepts a complete JSON fence but not arbitrary or truncated text",async()=>{
  const c=makeClient({key:"TEST_ONLY",fetchImpl:async()=>Response.json({choices:[{message:{content:"```json\n"+JSON.stringify(valid)+"\n```"}}]})});
  assert.equal((await generate(c,fixture)).status,"review_required");
});
test("non-JSON provider envelope yields an explicit diagnostic",async()=>{
  const c=makeClient({key:"TEST_ONLY",fetchImpl:async()=>new Response("not json")});
  assert.equal((await generate(c,fixture)).diagnostic.code,"invalid_provider_envelope");
});
