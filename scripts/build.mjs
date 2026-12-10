import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {deflateSync} from 'node:zlib';
const test=process.argv.includes('--test');
const config=JSON.parse(fs.readFileSync(test?'.openai/hosting.example.json':'.openai/hosting.json','utf8'));
if(!test&&!/^appgprj_[a-f0-9]{32}$/.test(config.project_id))throw Error('Set the new private Site project ID before building.');
if(config.d1!=='DB'||!config.capabilities?.includes('mcp'))throw Error('Expected D1 DB and MCP bindings.');
const zone=process.env.PM_TIME_ZONE||'UTC';
new Intl.DateTimeFormat('en',{timeZone:zone});
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml',png:'image/png',webp:'image/webp'};
const assets={},snapshots={};
const maps=['body','space','vehicle','project','system','architecture'];
for(const name of fs.readdirSync('web')){
 const ext=name.split('.').at(-1);if(!types[ext])throw Error('Unsupported asset: '+name);
 const binary=['png','webp'].includes(ext);
 const source=fs.readFileSync('web/'+name,binary?'base64':'utf8');
 assets['/'+name]=[types[ext],binary?source:source.replaceAll('UTC',zone),binary];
}
for(const map of maps){
 const png=execFileSync("inkscape",["web/"+map+"-map.svg","--export-type=png","--export-width=640","--export-height=480","--export-filename=-"],{maxBuffer:2_000_000});
 const rgb=execFileSync("convert",["png:-","-alpha","remove","-depth","8","rgb:-"],{input:png,maxBuffer:2_000_000});
 if(rgb.length!==640*480*3)throw Error('Unexpected image dimensions: '+map);
 const h=Buffer.alloc(4);h.writeUInt16BE(640);h.writeUInt16BE(480,2);
 snapshots[map]=Buffer.concat([h,deflateSync(rgb)]).toString('base64');
}
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/.openai/hosting.json',JSON.stringify(config));
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
fs.writeFileSync('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\nconst MAP_SNAPSHOTS='+JSON.stringify(snapshots)+';\n'+fs.readFileSync('worker/map-snapshot.js','utf8')+'\n'+fs.readFileSync('worker/index.js','utf8').replaceAll('UTC',zone));
