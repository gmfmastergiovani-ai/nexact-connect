import assert from "node:assert/strict";
import test from "node:test";
import { cadCapabilityMap, cadClientVersionCompatible, negotiateCadCapabilities } from "../app/modules/cad-integration/domain/cad-integration.ts";

test("compatible client receives only capabilities implemented in NEX-CON-35",()=>{
  assert.equal(cadClientVersionCompatible("1.4.0"),true);
  assert.deepEqual(negotiateCadCapabilities(["projectContext","cloudSync","reviews"]),["projectContext"]);
  assert.deepEqual(cadCapabilityMap(),{projectContext:true,cloudSync:false,technicalContext:false,reviews:false,activity:false});
});

test("old, future-major and malformed clients are incompatible",()=>{
  assert.equal(cadClientVersionCompatible("0.9.9"),false);
  assert.equal(cadClientVersionCompatible("2.0.0"),false);
  assert.equal(cadClientVersionCompatible("release-latest"),false);
});

test("version spoofing cannot enable privileged capabilities",()=>{
  assert.deepEqual(negotiateCadCapabilities(["cloudSync","technicalContext","reviews","activity","administrator"]),[]);
});
