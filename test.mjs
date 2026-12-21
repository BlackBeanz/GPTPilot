import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
const defs=[...readFileSync('src/claude/ToolDefinitions.cs','utf8').matchAll(/@"(\{.*)"/g)].map(m=>JSON.parse(m[1].replaceAll('""','"')));
assert.deepEqual(defs,JSON.parse(readFileSync('tools.json')));
assert.equal(new Set(defs.map(t=>t.name)).size,81);
const calls=[];
const server=createServer(async(req,res)=>{
  assert.equal(req.headers.origin,undefined);
  let data=''; for await(const chunk of req)data+=chunk;
  calls.push([req.method,req.url,JSON.parse(data)]);
  res.end('{"scene":"FLIGHT"}');
});
server.listen(8745,'127.0.0.1');
await once(server,'listening');
try {
  for(const control of [false,true]){
    const child=spawn(process.execPath,['bridge.mjs',...(control?['--control']:[])]);
    let out='';child.stdout.on('data',x=>out+=x);child.stderr.pipe(process.stderr);
    const messages=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list'],['tools/call',{name:'get_current_scene'}],['tools/call',{name:'activate_stage'}],['tools/call',{name:'get_current_scene',arguments:{extra:true}}],['tools/call',{name:'stop_time_warp'}]];
    child.stdin.end(messages.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n');
    assert.equal((await once(child,'close'))[0],0);
    const replies=out.trim().split('\n').map(x=>JSON.parse(x));
    assert.equal(replies[0].result.protocolVersion,'2025-06-18');
    assert.equal(replies[1].result.tools.length,control?22:11);
    assert.equal(replies[2].result.isError,false);
    assert.ok(replies[3].error&&replies[4].error);
    assert.equal(!!replies[5].result,control);
  }
  assert.deepEqual(calls,['get_current_scene','get_current_scene','stop_time_warp'].map(name=>['POST','/tool',{name,arguments:{}}]));
  console.log('PASS: 81 schemas, MCP negotiation, tool lists, validation, mock telemetry and control gates');
}finally{server.close()}
