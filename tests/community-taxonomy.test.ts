import assert from "node:assert/strict";
import test from "node:test";
import { validateTaxonomy } from "../app/modules/communities/domain/taxonomy.ts";

test("accepts a three-level managed taxonomy",()=>assert.deepEqual(validateTaxonomy([{id:"root",parentId:null},{id:"child",parentId:"root"},{id:"leaf",parentId:"child"}],3),{valid:true}));
test("rejects self-parent",()=>assert.equal(validateTaxonomy([{id:"root",parentId:"root"}],3).valid,false));
test("rejects missing parent",()=>assert.deepEqual(validateTaxonomy([{id:"child",parentId:"missing"}],3),{valid:false,reason:"missing_parent"}));
test("rejects cycles",()=>assert.deepEqual(validateTaxonomy([{id:"a",parentId:"b"},{id:"b",parentId:"a"}],3),{valid:false,reason:"cycle"}));
test("rejects excessive depth",()=>assert.deepEqual(validateTaxonomy([{id:"a",parentId:null},{id:"b",parentId:"a"},{id:"c",parentId:"b"},{id:"d",parentId:"c"}],3),{valid:false,reason:"depth"}));
