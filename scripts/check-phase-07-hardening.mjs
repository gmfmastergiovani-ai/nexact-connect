import assert from "node:assert/strict";
import { readdirSync,readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { DatabaseSync } from "node:sqlite";

const root=new URL("../",import.meta.url),read=path=>readFileSync(new URL(path,root),"utf8");
const walk=path=>readdirSync(new URL(path,root),{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(`${path}/${entry.name}`):[`${path}/${entry.name}`]);
const routes=walk("app/api/v1/cad").filter(path=>path.endsWith("/route.ts"));
for(const route of routes){const source=read(route);assert.match(source,/withApiHandler/,`${route} must use the API envelope`);assert.match(source,/enforceRateLimit/,`${route} must enforce an explicit CAD rate limit`);if(!route.endsWith("session/route.ts"))assert.match(source,/requireCadSession/,`${route} must revalidate the CAD session`);}

const client=read("app/modules/cad-integration/client/nexactcad-connect-client.ts"),panel=read("app/modules/cad-integration/client/NexactConnectPanel.tsx"),cloud=read("app/modules/cad-integration/application/cad-cloud-service.ts"),technical=read("app/modules/cad-integration/application/cad-technical-context-service.ts"),collaboration=read("app/modules/cad-integration/application/cad-collaboration-service.ts"),deepLink=read("app/modules/cad-integration/application/cad-deep-link-service.ts"),json=read("app/modules/cad-integration/api/read-cad-json.ts");
assert.match(client,/invalidateRemoteSession/);assert.match(client,/credentials\.clear\(\)/);assert.match(client,/cachedContext=null/);assert.match(client,/this\.state!=="AUTH_REQUIRED"/);assert.match(client,/intent\.action==="open-version"/);assert.match(panel,/state!=="AUTH_REQUIRED"/);assert.match(panel,/arquivo CAD local permanece preservado/);
assert.match(client,/CHECKSUM_MISMATCH/);assert.match(client,/writeTemporary/);assert.match(client,/createBackup/);assert.match(client,/replaceAtomically/);assert.match(client,/removeTemporary/);assert.match(client,/deepLinkQueue/);
assert.match(cloud,/requireContextForBinding/);assert.match(cloud,/confirmRemoteOverride/);assert.match(cloud,/CAD_SYNC_CONFLICT/);assert.match(technical,/Unsupported or protected CAD technical fields/);assert.match(collaboration,/server-controlled or unsupported fields/);assert.match(deepLink,/fileBelongsToProject/);assert.match(json,/CAD request body must be a JSON object/);
for(const source of [client,cloud,technical,collaboration,deepLink]){assert.doesNotMatch(source,/console\.(?:log|warn|error)/);assert.doesNotMatch(source,/refreshToken|hardwareFingerprint|macAddress|keystroke|mouseMovement|screenCapture/i);}

const db=new DatabaseSync(":memory:");
db.exec(`CREATE TABLE auth_sessions(id TEXT PRIMARY KEY,user_id TEXT,status TEXT,expires_at TEXT);
CREATE TABLE cad_integration_sessions(id TEXT PRIMARY KEY,auth_session_id TEXT,user_id TEXT,application_instance_id TEXT,status TEXT);
CREATE TABLE cad_project_contexts(auth_session_id TEXT PRIMARY KEY,user_id TEXT,workspace_id TEXT,project_id TEXT);
CREATE TABLE cad_cloud_bindings(id TEXT PRIMARY KEY,user_id TEXT,application_instance_id TEXT,project_id TEXT,workspace_id TEXT,cloud_file_id TEXT,status TEXT);
CREATE TABLE cad_presence_sessions(id TEXT PRIMARY KEY,user_id TEXT,project_id TEXT,status TEXT,expires_at TEXT);
CREATE TABLE technical_items(id TEXT PRIMARY KEY,project_id TEXT,resource_id TEXT,status TEXT);
CREATE INDEX idx_hardening_cad_session ON cad_integration_sessions(auth_session_id,status);
CREATE INDEX idx_hardening_cad_binding ON cad_cloud_bindings(user_id,application_instance_id,id,status);
CREATE INDEX idx_hardening_presence ON cad_presence_sessions(project_id,status,expires_at);
CREATE INDEX idx_hardening_technical ON technical_items(project_id,resource_id,status);
INSERT INTO auth_sessions VALUES('auth','user','active','2099-01-01T00:00:00.000Z');
INSERT INTO cad_integration_sessions VALUES('cad','auth','user','instance','connected');
INSERT INTO cad_project_contexts VALUES('auth','user','workspace','project');
INSERT INTO cad_cloud_bindings VALUES('binding','user','instance','project','workspace','file','active');
INSERT INTO cad_presence_sessions VALUES('presence','user','project','ACTIVE_IN_PROJECT','2099-01-01T00:00:00.000Z');
INSERT INTO technical_items VALUES('item','project','file','open');`);
const queries={handshake:db.prepare("SELECT c.id FROM cad_integration_sessions c JOIN auth_sessions a ON a.id=c.auth_session_id AND a.user_id=c.user_id WHERE c.auth_session_id=? AND c.status='connected' AND a.status='active'"),project:db.prepare("SELECT project_id FROM cad_project_contexts WHERE auth_session_id=? AND user_id=?"),sync:db.prepare("SELECT cloud_file_id FROM cad_cloud_bindings WHERE id=? AND user_id=? AND application_instance_id=? AND status='active'"),technical:db.prepare("SELECT id FROM technical_items WHERE project_id=? AND resource_id=? AND status='open'"),presence:db.prepare("SELECT id FROM cad_presence_sessions WHERE project_id=? AND status='ACTIVE_IN_PROJECT' AND expires_at>?")};
const args={handshake:["auth"],project:["auth","user"],sync:["binding","user","instance"],technical:["project","file"],presence:["project","2026-01-01T00:00:00.000Z"]};
const percentile=(values,p)=>Number(values[Math.ceil(values.length*p)-1].toFixed(4)),metrics={};
for(const [name,query] of Object.entries(queries)){for(let warm=0;warm<20;warm+=1)query.get(...args[name]);const samples=[];for(let index=0;index<300;index+=1){const started=performance.now();query.get(...args[name]);samples.push(performance.now()-started);}samples.sort((a,b)=>a-b);metrics[name]={samples:samples.length,p50:percentile(samples,.5),p95:percentile(samples,.95),p99:percentile(samples,.99)};assert.ok(metrics[name].p99<25,`${name} local p99 must remain below 25 ms`);}
db.close();

const representativeDnx=new Uint8Array(16*1024*1024);representativeDnx.set(new TextEncoder().encode('{"format":"DNX","version":1,"entities":['));
const checksumSamples=[];for(let index=0;index<7;index+=1){const started=performance.now();await crypto.subtle.digest("SHA-256",representativeDnx);if(index>0)checksumSamples.push(performance.now()-started);}checksumSamples.sort((a,b)=>a-b);metrics.largeDnxChecksum={bytes:representativeDnx.byteLength,samples:checksumSamples.length,p50:percentile(checksumSamples,.5),p95:percentile(checksumSamples,.95),p99:percentile(checksumSamples,.99)};assert.ok(metrics.largeDnxChecksum.p95<1000,"16 MiB DNX checksum p95 must remain below one second locally");

console.log(JSON.stringify({gate:"NEX-CON-39A",environment:"Node SQLite in-memory / D1-compatible lookup + WebCrypto; no network or R2 latency",routesAudited:routes.length,metrics},null,2));
console.log("NEX-CON-39A hardening: session invalidation, zero-silent-loss guards, route limits, trust boundary, tenant revalidation, mass-assignment rejection and resilience contracts OK.");
