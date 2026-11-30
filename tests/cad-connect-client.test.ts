import assert from "node:assert/strict";
import test from "node:test";
import { NexactCadConnectClient } from "../app/modules/cad-integration/client/nexactcad-connect-client.ts";

const configuration={apiBaseUrl:"https://connect.example.test",environment:"preview" as const,applicationVersion:"1.4.0",platform:"windows" as const,timeoutMs:1_000};
function stores(){let token:string|null=null;let instance:string|null=null;return {credentials:{read:async()=>token,write:async(value:string)=>{token=value;},clear:async()=>{token=null;}},instances:{read:async()=>instance,write:async(value:string)=>{instance=value;}},token:()=>token,instance:()=>instance};}
function json(data:unknown,status=200){return Response.json(status<400?{data,meta:{correlationId:"test"}}:{error:data,meta:{correlationId:"test"}},{status});}

test("production refuses insecure or local API targets",()=>{
  const storage=stores();
  assert.throws(()=>new NexactCadConnectClient({...configuration,environment:"production",apiBaseUrl:"http://connect.test"},storage.credentials,storage.instances));
  assert.throws(()=>new NexactCadConnectClient({...configuration,environment:"production",apiBaseUrl:"https://localhost"},storage.credentials,storage.instances));
});

test("handshake uses a random persistent instance and only implemented capability",async()=>{
  const storage=stores();let body:Record<string,unknown>|undefined;
  const fetcher:typeof fetch=async(_input,init)=>{body=JSON.parse(String(init?.body)) as Record<string,unknown>;return json({accessToken:"opaque-session",session:{},capabilityNegotiation:{capabilities:{projectContext:true,cloudSync:false}}});};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher);
  await client.connect("test-identity-credential");
  assert.equal(client.currentState(),"CONNECTED");assert.equal(storage.token(),"opaque-session");assert.match(storage.instance()??"",/^[0-9a-f-]{36}$/i);
  assert.deepEqual(Object.keys(body??{}),["client"]);assert.deepEqual((body?.client as {requestedCapabilities:string[]}).requestedCapabilities,["projectContext","cloudSync","technicalContext","activity","deepLinks"]);
});

test("GET retries with backoff but mutation is never retried blindly",async()=>{
  const storage=stores();await storage.credentials.write("session");let calls=0;
  const retrying:typeof fetch=async()=>{calls+=1;return calls<3?json({code:"TEMPORARY",message:"temporary"},503):json({workspaces:[]});};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,retrying);
  assert.deepEqual(await client.workspaces(),[]);assert.equal(calls,3);
  calls=0;const mutation:typeof fetch=async()=>{calls+=1;return json({code:"TEMPORARY",message:"temporary"},503);};
  const mutatingClient=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,mutation);
  await assert.rejects(()=>mutatingClient.selectProject("project-a"));assert.equal(calls,1);
});

test("offline keeps local Project Context and reconnect revalidates remotely",async()=>{
  const storage=stores();await storage.credentials.write("session");let allowed=true;
  const fetcher:typeof fetch=async(input,init)=>{const path=new URL(String(input)).pathname;if(path.endsWith("project-context")&&init?.method==="PUT")return json({context:{workspaceId:"workspace-a",projectId:"project-a",projectName:"A",projectStatus:"active",remoteWritesAllowed:true,selectedAt:"now"}});if(path.endsWith("project-context"))return allowed?json({context:{workspaceId:"workspace-a",projectId:"project-a",projectName:"A",projectStatus:"active",remoteWritesAllowed:true,selectedAt:"now"}}):json({code:"NOT_FOUND",message:"Project was not found"},404);return json({healthy:true});};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher);
  await client.selectProject("project-a");client.markOffline();assert.equal(client.currentState(),"OFFLINE");assert.equal(client.currentProjectContext()?.projectId,"project-a");
  allowed=false;await assert.rejects(()=>client.projectContext());assert.equal(client.currentProjectContext()?.projectId,"project-a");assert.equal(client.currentState(),"DEGRADED");
});

test("expired session becomes AUTH_REQUIRED without exposing the token",async()=>{
  const storage=stores();await storage.credentials.write("test-session-credential");
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async()=>json({code:"UNAUTHORIZED",message:"Session expired"},401));
  await client.restore();assert.equal(client.currentState(),"AUTH_REQUIRED");
});

test("offline publish intent stores only binding metadata and never credentials or bytes",async()=>{
  const storage=stores(),queued:Record<string,unknown>[]=[];
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async()=>{throw new Error("network must not be used while queueing");});
  const intent=await client.queueOfflinePublish({list:async()=>[],put:async value=>{queued.push(value as unknown as Record<string,unknown>);},remove:async()=>undefined},{id:"binding-a",localFileIdentity:"local-a",workspaceId:"workspace-a",projectId:"project-a",cloudFileId:"file-a",baseVersionId:"version-a",baseRevisionId:"revision-a",baseChecksumSha256:"a".repeat(64),state:"LOCAL_AHEAD"});
  assert.equal(queued.length,1);assert.equal(intent.baseRevisionId,"revision-a");assert.deepEqual(Object.keys(queued[0]!).sort(),["baseRevisionId","bindingId","createdAt","id","idempotencyKey","localFileIdentity"]);assert.doesNotMatch(JSON.stringify(queued),/token|authorization|bytes|path/i);
});

test("technical cache is identity scoped, stale only on transport failure, and cleared on logout",async()=>{
  const storage=stores(),records=new Map<string,{value:never;expiresAt:string}>(),cache={read:async(scope:string)=>records.get(scope)??null,write:async(scope:string,value:never,expiresAt:string)=>{records.set(scope,{value,expiresAt});},clearAll:async()=>{records.clear();}};let offline=false;
  const overview={binding:{id:"binding-a"},file:{},project:{},contexts:[],participants:[],items:[],reviews:[],decisions:[],currentDecision:null,previousDecisions:[],summary:{openItems:0,changesRequested:0,reviews:0,currentVersionDecision:null},links:{project:"/projects/a",technical:"/projects/a#project-technical"},cache:{authoritative:false,ttlSeconds:60,scope:"server"}};
  const fetcher:typeof fetch=async(input,init)=>{const path=new URL(String(input)).pathname;if(path.endsWith("/session")&&init?.method==="POST")return json({accessToken:"session",session:{userId:"user-a"},capabilityNegotiation:{}});if(path.endsWith("/session")&&init?.method==="DELETE")return json({revoked:true});if(path.endsWith("/technical/overview")){if(offline)throw new Error("offline");return json(overview);}return json({});};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher,cache);
  await client.connect("identity");assert.equal((await client.technicalOverview("binding-a")).stale,undefined);assert.equal(records.has("user-a:binding-a"),true);offline=true;assert.equal((await client.technicalOverview("binding-a")).stale,true);await client.logout();assert.equal(records.size,0);
});

test("CAD item creation sends only contextual form fields and idempotency key",async()=>{
  const storage=stores();await storage.credentials.write("session");let body:Record<string,unknown>|null=null,headers:HeadersInit|undefined,calls=0;
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async(_input,init)=>{calls+=1;body=JSON.parse(String(init?.body)) as Record<string,unknown>;headers=init?.headers;return json({item:{id:"item-a"}});});
  await client.createTechnicalItem("binding-a",{technicalContextId:"context-a",type:"issue",title:"Compatibilizar estrutura",description:"Revisar interferência",priority:"high",reference:"current_version"},"technical-item-key-1");
  assert.equal(calls,1);assert.deepEqual(Object.keys(body??{}).sort(),["bindingId","description","priority","reference","technicalContextId","title","type"]);assert.doesNotMatch(JSON.stringify(body),/actor|author|workspace|project|status|timestamp/i);assert.equal(new Headers(headers).get("idempotency-key"),"technical-item-key-1");
});

test("presence uses a bounded heartbeat and stops on offline without identity fields",async()=>{
  const storage=stores();await storage.credentials.write("session");const requests:{path:string;method:string;body:Record<string,unknown>}[]=[];
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async(input,init)=>{requests.push({path:new URL(String(input)).pathname,method:init?.method??"GET",body:init?.body?JSON.parse(String(init.body)) as Record<string,unknown>: {}});return json(init?.method==="GET"?{collaborators:[],count:0,productivityInference:false}:{presence:{status:"ACTIVE_IN_PROJECT",expiresAt:"later",recommendedHeartbeatSeconds:30}});});
  await client.startPresence("11111111-1111-4111-8111-111111111111");assert.deepEqual(requests[0]?.body,{bindingId:"11111111-1111-4111-8111-111111111111",status:"ACTIVE_IN_PROJECT"});assert.doesNotMatch(JSON.stringify(requests),/userId|actorId|projectId|workspaceId|localPath/);client.markOffline();assert.equal(client.currentState(),"OFFLINE");
});

test("CAD operational event is explicit, idempotent at the contract and never retried blindly",async()=>{
  const storage=stores();await storage.credentials.write("session");let calls=0,body:Record<string,unknown>={};let key:string|null=null;
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async(_input,init)=>{calls+=1;body=JSON.parse(String(init?.body)) as Record<string,unknown>;key=new Headers(init?.headers).get("idempotency-key");return json({event:{id:"event-a",classification:"EPHEMERAL",replayed:false}},202);});
  await client.publishCadEvent("cad.file.opened",{bindingId:"binding-a",metadata:{transport:"desktop"}},"event-key-1");assert.equal(calls,1);assert.equal(key,"event-key-1");assert.deepEqual(body,{eventType:"cad.file.opened",bindingId:"binding-a",metadata:{transport:"desktop"}});assert.doesNotMatch(JSON.stringify(body),/actorId|userId|projectId|workspaceId|decision\.approved/);
});

test("deep link preserves a locally advanced DNX instead of replacing it",async()=>{
  const storage=stores();await storage.credentials.write("session");const projectId="11111111-1111-4111-8111-111111111111",fileId="22222222-2222-4222-8222-222222222222",binding={id:"33333333-3333-4333-8333-333333333333",localFileIdentity:"44444444-4444-4444-8444-444444444444",workspaceId:"55555555-5555-4555-8555-555555555555",projectId,cloudFileId:fileId,baseVersionId:"66666666-6666-4666-8666-666666666666",baseRevisionId:"revision-a",baseChecksumSha256:"a".repeat(64),state:"LOCAL_AHEAD" as const};let opened:unknown=null,downloads=0;
  const resolution={intent:{action:"open-file",projectId,fileId},mode:"CURRENT_FILE",project:{id:projectId,workspaceId:binding.workspaceId,name:"Alpha",status:"active",remoteWritesAllowed:true},file:{id:fileId,name:"estrutura.dnx",currentVersionId:binding.baseVersionId,currentRevisionId:"revision-a",currentVersionNumber:13},version:null,readOnly:false,banner:null,links:{connect:`/projects/${projectId}`},revalidatedAt:"now"};
  const fetcher:typeof fetch=async(input)=>{const url=new URL(String(input));if(url.pathname.endsWith("/deep-links/resolve"))return json({resolution});if(url.pathname.endsWith("/project-context"))return json({context:{projectId}});if(url.pathname.includes("/cloud/bindings/")){downloads+=url.pathname.endsWith("/content")?1:0;return json({binding,state:"LOCAL_AHEAD",currentVersionId:binding.baseVersionId,currentRevisionId:"revision-a",currentVersionNumber:13,currentChecksumSha256:"a".repeat(64),safeActions:[]});}return json({event:{id:"event",classification:"EPHEMERAL",replayed:false}},202);};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher),adapter={storage:{writeTemporary:async()=>"temp",createBackup:async()=>null,replaceAtomically:async()=>undefined,removeTemporary:async()=>undefined},findBinding:async()=>binding,localIdentityFor:async()=>binding.localFileIdentity,inspectLocal:async()=>({target:"C:/safe/estrutura.dnx",checksumSha256:"b".repeat(64),changed:true}),chooseDestination:async()=>null,historicalTarget:async()=>"temp",trustedOfflineResource:async()=>null,openProject:async()=>undefined,openFile:async(target:string,options:unknown)=>{opened={target,options};},showConflict:async()=>undefined};
  const result=await client.handleDeepLink(`nexactcad://open-file/${projectId}/${fileId}`,adapter);assert.equal(result.status,"OPENED");assert.equal(downloads,0);assert.match(JSON.stringify(opened),/Alterações locais preservadas/);
});

test("review/version deep link downloads the exact historical version into read-only temporary target",async()=>{
  const storage=stores();await storage.credentials.write("session");const projectId="11111111-1111-4111-8111-111111111111",fileId="22222222-2222-4222-8222-222222222222",versionId="33333333-3333-4333-8333-333333333333",binding={id:"44444444-4444-4444-8444-444444444444",localFileIdentity:"55555555-5555-4555-8555-555555555555",workspaceId:"66666666-6666-4666-8666-666666666666",projectId,cloudFileId:fileId,baseVersionId:"77777777-7777-4777-8777-777777777777",baseRevisionId:"revision-current",baseChecksumSha256:"a".repeat(64),state:"SYNCED" as const},bytes=new TextEncoder().encode("historical-v12"),checksum=await crypto.subtle.digest("SHA-256",bytes).then(value=>Array.from(new Uint8Array(value),b=>b.toString(16).padStart(2,"0")).join(""));let contentUrl="",opened:unknown=null,replaced="";
  const resolution={intent:{action:"open-version",projectId,fileId,versionId},mode:"HISTORICAL_READ_ONLY",project:{id:projectId,workspaceId:binding.workspaceId,name:"Alpha",status:"active",remoteWritesAllowed:true},file:{id:fileId,name:"estrutura.dnx",currentVersionId:binding.baseVersionId,currentRevisionId:"revision-current",currentVersionNumber:14},version:{id:versionId,versionNumber:12,revisionId:"revision-v12",isCurrent:false},readOnly:true,banner:"Visualizando versão histórica V12.",links:{connect:`/projects/${projectId}`},revalidatedAt:"now"};
  const fetcher:typeof fetch=async(input)=>{const url=new URL(String(input));if(url.pathname.endsWith("/deep-links/resolve"))return json({resolution});if(url.pathname.endsWith("/project-context"))return json({context:{projectId}});if(url.pathname.endsWith("/bindings/import"))return json({binding,replayed:false},201);if(url.pathname.endsWith("/content")){contentUrl=url.toString();return new Response(bytes,{headers:{"x-nexact-checksum-sha256":checksum,"content-disposition":"attachment; filename*=UTF-8''estrutura.dnx"}});}return json({event:{id:"event",classification:"EPHEMERAL",replayed:false}},202);};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher),adapter={storage:{writeTemporary:async()=>"C:/temp/v12.dnx",createBackup:async()=>null,replaceAtomically:async(_temporary:string,target:string)=>{replaced=target;},removeTemporary:async()=>undefined},findBinding:async()=>null,localIdentityFor:async()=>binding.localFileIdentity,inspectLocal:async()=>({target:"",changed:false}),chooseDestination:async()=>null,historicalTarget:async()=>"C:/history/estrutura-v12.dnx",trustedOfflineResource:async()=>null,openProject:async()=>undefined,openFile:async(target:string,options:unknown)=>{opened={target,options};},showConflict:async()=>undefined};
  const result=await client.handleDeepLink(`nexactcad://open-version/${projectId}/${fileId}/${versionId}`,adapter);assert.equal(result.status,"OPENED");assert.match(contentUrl,new RegExp(`versionId=${versionId}`));assert.equal(replaced,"C:/history/estrutura-v12.dnx");assert.match(JSON.stringify(opened),/"readOnly":true/);assert.match(JSON.stringify(opened),/versão histórica V12/);
});

test("offline deep link opens only a previously trusted local resource",async()=>{
  const storage=stores(),projectId="11111111-1111-4111-8111-111111111111",fileId="22222222-2222-4222-8222-222222222222";let opened:unknown=null,trusted=true;
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,async()=>{throw new Error("offline deep links must not use the network");});client.markOffline();
  const adapter={storage:{writeTemporary:async()=>"temp",createBackup:async()=>null,replaceAtomically:async()=>undefined,removeTemporary:async()=>undefined},findBinding:async()=>null,localIdentityFor:async()=>"local",inspectLocal:async()=>({target:"",changed:false}),chooseDestination:async()=>null,historicalTarget:async()=>"temp",trustedOfflineResource:async()=>trusted?{target:"C:/trusted/estrutura.dnx",banner:"Contexto local validado anteriormente; dados remotos indisponíveis."}:null,openProject:async()=>undefined,openFile:async(target:string,options:unknown)=>{opened={target,options};},showConflict:async()=>undefined};
  const uri=`nexactcad://open-file/${projectId}/${fileId}`;assert.equal((await client.handleDeepLink(uri,adapter)).status,"OFFLINE_LOCAL");assert.match(JSON.stringify(opened),/"remoteValidated":false/);trusted=false;await assert.rejects(()=>client.handleDeepLink(uri,adapter),/recurso remoto não pode ser validado offline/i);
});

test("deep link surfaces remote conflict and never overwrites the local DNX",async()=>{
  const storage=stores();await storage.credentials.write("session");const projectId="11111111-1111-4111-8111-111111111111",fileId="22222222-2222-4222-8222-222222222222",binding={id:"33333333-3333-4333-8333-333333333333",localFileIdentity:"44444444-4444-4444-8444-444444444444",workspaceId:"55555555-5555-4555-8555-555555555555",projectId,cloudFileId:fileId,baseVersionId:"66666666-6666-4666-8666-666666666666",baseRevisionId:"revision-base",baseChecksumSha256:"a".repeat(64),state:"SYNCED" as const};let conflicts=0,opened=0,downloads=0;
  const resolution={intent:{action:"open-file",projectId,fileId},mode:"CURRENT_FILE",project:{id:projectId,workspaceId:binding.workspaceId,name:"Alpha",status:"active",remoteWritesAllowed:true},file:{id:fileId,name:"estrutura.dnx",currentVersionId:"77777777-7777-4777-8777-777777777777",currentRevisionId:"revision-remote",currentVersionNumber:15},version:null,readOnly:false,banner:null,links:{connect:`/projects/${projectId}`},revalidatedAt:"now"};
  const fetcher:typeof fetch=async(input)=>{const url=new URL(String(input));if(url.pathname.endsWith("/deep-links/resolve"))return json({resolution});if(url.pathname.endsWith("/project-context"))return json({context:{projectId}});if(url.pathname.endsWith("/content")){downloads+=1;return new Response();}if(url.pathname.includes("/cloud/bindings/"))return json({binding,state:"CONFLICT",currentVersionId:resolution.file.currentVersionId,currentRevisionId:"revision-remote",currentVersionNumber:15,currentChecksumSha256:"b".repeat(64),safeActions:["download_copy","resolve_explicitly"]});return json({event:{id:"event",classification:"EPHEMERAL",replayed:false}},202);};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher),adapter={storage:{writeTemporary:async()=>"temp",createBackup:async()=>null,replaceAtomically:async()=>undefined,removeTemporary:async()=>undefined},findBinding:async()=>binding,localIdentityFor:async()=>binding.localFileIdentity,inspectLocal:async()=>({target:"C:/safe/estrutura.dnx",checksumSha256:"c".repeat(64),changed:true}),chooseDestination:async()=>null,historicalTarget:async()=>"temp",trustedOfflineResource:async()=>null,openProject:async()=>undefined,openFile:async()=>{opened+=1;},showConflict:async()=>{conflicts+=1;}};
  assert.equal((await client.handleDeepLink(`nexactcad://open-file/${projectId}/${fileId}`,adapter)).status,"CONFLICT");assert.equal(conflicts,1);assert.equal(opened,0);assert.equal(downloads,0);
});

test("rapid deep links are handled serially in arrival order",async()=>{
  const storage=stores();await storage.credentials.write("session");const first="11111111-1111-4111-8111-111111111111",second="22222222-2222-4222-8222-222222222222",opened:string[]=[];
  const fetcher:typeof fetch=async(input,init)=>{const url=new URL(String(input));if(url.pathname.endsWith("/deep-links/resolve")){const uri=(JSON.parse(String(init?.body)) as {uri:string}).uri,projectId=uri.endsWith(first)?first:second;return json({resolution:{intent:{action:"open-project",projectId},mode:"PROJECT",project:{id:projectId,workspaceId:"33333333-3333-4333-8333-333333333333",name:projectId,status:"active",remoteWritesAllowed:true},file:null,version:null,readOnly:false,banner:null,links:{connect:`/projects/${projectId}`},revalidatedAt:"now"}});}if(url.pathname.endsWith("/project-context"))return json({context:{projectId:"selected"}});return json({event:{id:"event",classification:"EPHEMERAL",replayed:false}},202);};
  const client=new NexactCadConnectClient(configuration,storage.credentials,storage.instances,fetcher),adapter={storage:{writeTemporary:async()=>"temp",createBackup:async()=>null,replaceAtomically:async()=>undefined,removeTemporary:async()=>undefined},findBinding:async()=>null,localIdentityFor:async()=>"local",inspectLocal:async()=>({target:"",changed:false}),chooseDestination:async()=>null,historicalTarget:async()=>"temp",trustedOfflineResource:async()=>null,openProject:async(projectId:string)=>{opened.push(projectId);},openFile:async()=>undefined,showConflict:async()=>undefined};
  await Promise.all([client.handleDeepLink(`nexactcad://open-project/${first}`,adapter),client.handleDeepLink(`nexactcad://open-project/${second}`,adapter)]);assert.deepEqual(opened,[first,second]);
});
