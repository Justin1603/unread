import { makeClient } from "./client.mjs";
import { fixture } from "./fixture.mjs";
import { generate } from "./recap.mjs";
const [command,file,language="en-IN"]=process.argv.slice(2);
try {
  if (!["recap","voice","photo"].includes(command) || (command!=="recap" && !file)) throw new Error("Usage: recap | voice FILE [LANG] | photo FILE [LANG]");
  const client=makeClient();
  let output;
  if(command==="recap") output=await generate(client,fixture);
  else if(command==="voice") output=await client.transcribe(file,language);
  else output=await client.photo(file,language);
  console.log(JSON.stringify(output,null,2));
  if(output.status==="ai_unavailable") { console.error("AI unavailable, inspect account/API access or validation before retrying."); process.exitCode=1; }
} catch(error) {
  console.error(error.name==="SarvamError" ? error.message : "Spike failed; check local input, connectivity and configuration.");
  process.exitCode=1;
}
