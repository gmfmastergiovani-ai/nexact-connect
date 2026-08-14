import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { WorkspaceService } from "@/app/modules/workspaces/application/workspace-service";
import { D1WorkspaceRepository } from "@/app/modules/workspaces/infrastructure/d1-workspace-repository";
import { requireCadSession } from "@/app/modules/cad-integration/api/require-cad-session";

export const dynamic="force-dynamic";

export const GET=withApiHandler(async(request)=>{
  const {db,session}=await requireCadSession(request);
  if(new URL(request.url).searchParams.size)throw new ValidationError("CAD Workspace discovery does not accept query parameters");
  await enforceRateLimit(db,"cad.workspace.discovery",session.userId,60,60);
  const result=await new WorkspaceService(new D1WorkspaceRepository(db)).list(session.userId,50,undefined,request.headers.get("x-correlation-id")!);
  return ok({workspaces:result.items.map(workspace=>({id:workspace.id,name:workspace.name,type:workspace.type,status:workspace.status,role:workspace.membership.role,capabilities:workspace.membership.capabilities})),activeWorkspaceId:result.activeWorkspaceId},request);
});
