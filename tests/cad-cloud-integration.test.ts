import assert from "node:assert/strict";
import test from "node:test";
import { deriveCadCloudState } from "../app/modules/cad-integration/domain/cad-cloud.ts";
import { safeDnxDownloadName } from "../app/modules/cad-integration/client/nexactcad-connect-client.ts";
import { hasNativeDnxSignature } from "../app/modules/cloud/domain/file-signatures.ts";

const dnx=(name="drawing.dnx")=>new File([JSON.stringify({manifest:{formatId:"DNX",formatVersion:"1.0.0",applicationId:"NEXACTCAD",engineId:"NGE"},document:{}})],name,{type:"application/vnd.nexact.dnx+json"});

test("DNX manifest signature distinguishes native content from arbitrary JSON",async()=>{
  assert.equal(hasNativeDnxSignature(new TextEncoder().encode(await dnx().text())),true);
  assert.equal(hasNativeDnxSignature(new TextEncoder().encode("{}")),false);
  assert.equal(hasNativeDnxSignature(new TextEncoder().encode(JSON.stringify({manifest:{formatId:"DNX",formatVersion:"1.0.0",applicationId:"OTHER",engineId:"NGE"}}))),false);
});

test("sync state distinguishes local, remote and concurrent divergence",()=>{
  assert.equal(deriveCadCloudState(false,false),"SYNCED");
  assert.equal(deriveCadCloudState(true,false),"LOCAL_AHEAD");
  assert.equal(deriveCadCloudState(false,true),"REMOTE_AHEAD");
  assert.equal(deriveCadCloudState(true,true),"CONFLICT");
});

test("download name cannot traverse or escape the DNX boundary",()=>{
  assert.equal(safeDnxDownloadName("../../Windows/system32/payload.exe"),"_.._Windows_system32_payload.exe.dnx");
  assert.equal(safeDnxDownloadName("projeto.dnx"),"projeto.dnx");
  assert.equal(safeDnxDownloadName("..\\..\\malicioso.dnx"),"_.._malicioso.dnx");
});
