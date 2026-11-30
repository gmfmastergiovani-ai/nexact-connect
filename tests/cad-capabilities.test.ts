import assert from "node:assert/strict";
import test from "node:test";
import { cadCapabilityMap, cadClientVersionCompatible, cadProjectAllowsRemoteWrites, negotiateCadCapabilities } from "../app/modules/cad-integration/domain/cad-integration.ts";

test("compatible client receives only capabilities implemented through NEX-CON-39",()=>{
  assert.equal(cadClientVersionCompatible("1.4.0"),true);
  assert.deepEqual(negotiateCadCapabilities(["projectContext","cloudSync","technicalContext","reviews","deepLinks"]),["projectContext","cloudSync","technicalContext","deepLinks"]);
  assert.deepEqual(cadCapabilityMap(),{projectContext:true,cloudSync:true,technicalContext:true,reviews:false,activity:true,deepLinks:true});
});

test("old, future-major and malformed clients are incompatible",()=>{
  assert.equal(cadClientVersionCompatible("0.9.9"),false);
  assert.equal(cadClientVersionCompatible("2.0.0"),false);
  assert.equal(cadClientVersionCompatible("release-latest"),false);
});

test("version spoofing cannot enable privileged capabilities",()=>{
  assert.deepEqual(negotiateCadCapabilities(["cloudSync","technicalContext","reviews","activity","deepLinks","administrator"]),["cloudSync","technicalContext","activity","deepLinks"]);
});

test("archived Project is always remote read-only",()=>{
  assert.equal(cadProjectAllowsRemoteWrites("active",true),true);
  assert.equal(cadProjectAllowsRemoteWrites("archived",true),false);
  assert.equal(cadProjectAllowsRemoteWrites("active",false),false);
});
