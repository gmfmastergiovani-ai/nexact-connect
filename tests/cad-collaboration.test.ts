import assert from "node:assert/strict";
import test from "node:test";
import { CAD_CLIENT_EVENT_TYPES,CAD_HEARTBEAT_INTERVAL_SECONDS,CAD_PRESENCE_TTL_SECONDS,classifyCadEvent } from "../app/modules/cad-integration/domain/cad-collaboration.ts";

test("presence timing is tolerant without aggressive polling",()=>{assert.equal(CAD_HEARTBEAT_INTERVAL_SECONDS,30);assert.equal(CAD_PRESENCE_TTL_SECONDS,90);assert.ok(CAD_PRESENCE_TTL_SECONDS>=CAD_HEARTBEAT_INTERVAL_SECONDS*3);});
test("CAD client event allowlist excludes privileged and productivity signals",()=>{assert.deepEqual(CAD_CLIENT_EVENT_TYPES,["cad.project.opened","cad.file.opened","cad.file.synced","cad.sync.conflict.detected"]);for(const denied of ["decision.approved","user.promoted","project.deleted","mouse.moved","keyboard.pressed","productivity.scored"])assert.equal(CAD_CLIENT_EVENT_TYPES.includes(denied as never),false);});
test("operational conflict remains distinct from ephemeral presence/activity",()=>{assert.equal(classifyCadEvent("cad.project.opened"),"EPHEMERAL");assert.equal(classifyCadEvent("cad.file.opened"),"EPHEMERAL");assert.equal(classifyCadEvent("cad.sync.conflict.detected"),"OPERATIONAL");});
