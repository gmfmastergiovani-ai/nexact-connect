import assert from "node:assert/strict";
import test from "node:test";
import { NexactCadConnectClient,type AtomicDnxStorage,type CadDeepLinkDesktopAdapter } from "../app/modules/cad-integration/client/nexactcad-connect-client.ts";

const configuration={apiBaseUrl:"https://connect.example.test",environment:"preview" as const,applicationVersion:"1.4.0",platform:"windows" as const,timeoutMs:1_000};
const projectId="11111111-1111-4111-8111-111111111111",fileId="22222222-2222-4222-8222-222222222222",bindingId="33333333-3333-4333-8333-333333333333";
const json=(data:unknown,status=200)=>Response.json(status<400?{data,meta:{correlationId:"hardening"}}:{error:data,meta:{correlationId:"hardening"}},{status});
const stores=()=>{let token:string|null="opaque-session";return{credentials:{read:async()=>token,write:async(value:string)=>{token=value;},clear:async()=>{token=null;}},instances:{read:async()=>null,write:async()=>undefined},token:()=>token};};
const storage=(events:string[]):AtomicDnxStorage=>({writeTemporary:async()=>{events.push("temporary");return"C:/temp/document.dnx";},createBackup:async()=>{events.push("backup");return"C:/backup/document.dnx";},replaceAtomically:async()=>{events.push("replace");},removeTemporary:async()=>{events.push("cleanup");}});

test("revoked CAD session hides remote context and cache without deleting local drafts",async()=>{
  const secure=stores(),events:string[]=[],cache={read:async()=>null,write:async()=>undefined,clearAll:async()=>{events.push("cache-cleared");}},drafts={put:async()=>undefined,clearAll:async()=>{events.push("drafts-cleared");}};
  const fetcher:typeof fetch=async(input,init)=>{const path=new URL(String(input)).pathname;if(path.endsWith("/project-context")&&init?.method==="PUT")return json({context:{workspaceId:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",projectId,projectName:"Alpha",projectStatus:"active",remoteWritesAllowed:true,selectedAt:"now"}});return json({code:"UNAUTHORIZED",message:"Session revoked"},401);};
  const client=new NexactCadConnectClient(configuration,secure.credentials,secure.instances,fetcher,cache,drafts);await client.selectProject(projectId);assert.equal(client.currentProjectContext()?.projectId,projectId);
  await assert.rejects(()=>client.workspaces());assert.equal(client.currentState(),"AUTH_REQUIRED");assert.equal(client.currentProjectContext(),null);assert.equal(secure.token(),null);assert.deepEqual(events,["cache-cleared"]);
});

test("revoked download cannot write, back up or replace the local DNX",async()=>{
  const secure=stores(),events:string[]=[],client=new NexactCadConnectClient(configuration,secure.credentials,secure.instances,async()=>json({code:"UNAUTHORIZED",message:"Session revoked"},401));
  await assert.rejects(()=>client.downloadDnx(bindingId,storage(events),"C:/work/current.dnx"),/NEXACT ID/i);assert.deepEqual(events,[]);assert.equal(secure.token(),null);assert.equal(client.currentState(),"AUTH_REQUIRED");
});

test("corrupted download is rejected before touching the valid local DNX",async()=>{
  const secure=stores(),events:string[]=[],bytes=new TextEncoder().encode("corrupted"),client=new NexactCadConnectClient(configuration,secure.credentials,secure.instances,async()=>new Response(bytes,{headers:{"x-nexact-checksum-sha256":"a".repeat(64),"content-disposition":"attachment; filename*=UTF-8''..%2Fcurrent.dnx"}}));
  await assert.rejects(()=>client.downloadDnx(bindingId,storage(events),"C:/work/current.dnx"),/integridade/i);assert.deepEqual(events,[]);assert.equal(secure.token(),"opaque-session");
});

test("trusted historical resource remains read-only when opened offline",async()=>{
  const secure=stores();let opened:{readOnly:boolean;remoteValidated:boolean}|null=null;
  const client=new NexactCadConnectClient(configuration,secure.credentials,secure.instances,async()=>{throw new Error("network must not be used offline");});client.markOffline();
  const adapter:CadDeepLinkDesktopAdapter={storage:storage([]),findBinding:async()=>null,localIdentityFor:async()=>fileId,inspectLocal:async()=>({target:"",changed:false}),chooseDestination:async()=>null,historicalTarget:async()=>"",trustedOfflineResource:async()=>({target:"C:/trusted/v12.dnx",banner:"Cópia histórica local validada."}),openProject:async()=>undefined,openFile:async(_target,options)=>{opened=options;},showConflict:async()=>undefined};
  const versionId="44444444-4444-4444-8444-444444444444";assert.equal((await client.handleDeepLink(`nexactcad://open-version/${projectId}/${fileId}/${versionId}`,adapter)).status,"OFFLINE_LOCAL");assert.deepEqual(opened,{readOnly:true,banner:"Cópia histórica local validada.",remoteValidated:false});
});

test("failed reconnect retains the offline publish intent and local bytes",async()=>{
  const secure=stores(),removed:string[]=[],intent={id:"intent-a",bindingId,localFileIdentity:"55555555-5555-4555-8555-555555555555",baseRevisionId:"revision-v12",idempotencyKey:"retry-safe",createdAt:"now"},store={list:async()=>[intent],put:async()=>undefined,remove:async(id:string)=>{removed.push(id);}},local=new File(["local-work"],"current.dnx",{type:"application/vnd.nexact.dnx+json"});
  const client=new NexactCadConnectClient(configuration,secure.credentials,secure.instances,async()=>json({code:"UNAUTHORIZED",message:"Access revoked"},401));await assert.rejects(()=>client.resumeOfflinePublish(store,intent,local));assert.deepEqual(removed,[]);assert.equal(await local.text(),"local-work");assert.equal(client.currentState(),"AUTH_REQUIRED");
});
