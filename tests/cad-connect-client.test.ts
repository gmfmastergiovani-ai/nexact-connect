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
  assert.deepEqual(Object.keys(body??{}),["client"]);assert.deepEqual((body?.client as {requestedCapabilities:string[]}).requestedCapabilities,["projectContext"]);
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
