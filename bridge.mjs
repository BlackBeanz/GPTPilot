// Dependency-free MCP stdio adapter for local Codex or Secure MCP Tunnel.
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
const definitions=JSON.parse(readFileSync(new URL('./tools.json',import.meta.url)));
const read=new Set('get_vessel_telemetry get_orbit_info get_delta_v get_resources get_available_bodies get_current_scene get_game_economy get_crew_info get_maneuver_node_info get_contracts get_tech_tree'.split(' '));
const allowed=new Set(read);
if(process.argv.includes('--control')){
  for(const name of 'set_target set_sas_mode create_maneuver_node stop_time_warp launch_to_orbit circularize execute_next_node land start_rendezvous start_docking wait_for_autopilot'.split(' ')) allowed.add(name);
}
const tools=definitions.filter(t=>allowed.has(t.name)).map(({name,description,parameters})=>({
  name,description,inputSchema:{...parameters,additionalProperties:false},
  annotations:{readOnlyHint:read.has(name),destructiveHint:!read.has(name),openWorldHint:false,idempotentHint:read.has(name)}
}));
async function call({name,arguments:args={}}){
  const tool=tools.find(t=>t.name===name);
  if(!tool || !args || typeof args!=='object'|| Array.isArray(args)) throw Error('Unavailable tool or invalid arguments');
  const {properties,required=[]}=tool.inputSchema;
  for(const k of required) if(!Object.hasOwn(args,k)) throw Error('Missing '+k);
  for(const [k,v] of Object.entries(args)){
    const spec=properties[k];
    if(!Object.hasOwn(properties,k) || (spec.type==='integer'?!Number.isSafeInteger(v):typeof v!==spec.type)
      || (typeof v==='number'&&!Number.isFinite(v)) || (spec.enum&&!spec.enum.includes(v))) throw Error('Invalid '+k);
  }
  try{
    const res=await fetch('http://127.0.0.1:8745/tool',{method:'POST',redirect:'error',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args}),signal:AbortSignal.timeout(32000)});
    const text=await res.text();
    if(!res.ok) throw Error('HTTP '+res.status);
    const value=JSON.parse(text.replace(/^\uFEFF/,''));
    return {content:[{type:'text',text}],isError:Boolean(value?.error||value?.success===false)};
  }catch(e){
    return {isError:true,content:[{type:'text',text:'Check KSP and MCP port 8745. Action status unknown. Verify before retry. '+e.message}]};
  }
}
async function dispatch({method,params={}}){
  switch(method){
    case 'initialize':return {protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(params.protocolVersion)?params.protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'GPTPilot',version:'0.1.0'}};
    case 'ping':return {};
    case 'tools/list':return {tools};
    case 'tools/call':return call(params);
    default:throw Object.assign(Error('Unknown method'),{code:-32601});
  }
}
if(process.argv.includes('--check')){
  const r=await call({name:'get_current_scene'});
  console.log(r.content[0].text);
  if(r.isError) process.exitCode=1;
}else{
  for await(const line of createInterface({input:process.stdin})){
    let id=null;
    try{
      const msg=JSON.parse(line);
      if(msg.jsonrpc!=='2.0'||typeof msg.method!=='string') throw Object.assign(Error('Invalid request'),{code:-32600});
      if(!Object.hasOwn(msg,'id')) continue;
      id=msg.id;
      console.log(JSON.stringify({jsonrpc:'2.0',id,result:await dispatch(msg)}));
    }catch(e){console.log(JSON.stringify({jsonrpc:'2.0',id,error:{code:e instanceof SyntaxError?-32700:e.code??-32602,message:e.message}}))}
  }
}
