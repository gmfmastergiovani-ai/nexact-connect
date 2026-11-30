import type { CadIntegrationRepository } from "../application/ports";
import { AppError, NotFoundError } from "@/app/core/http/errors";
import { CAD_APPLICATION_ID, type CadClientDescriptor, type CadSessionView } from "../domain/cad-integration";

export class D1CadIntegrationRepository implements CadIntegrationRepository {
  constructor(private readonly db: D1Database) {}

  async registerSession(authSessionId:string,userId:string,client:CadClientDescriptor,negotiatedCapabilities:readonly string[],correlationId:string):Promise<CadSessionView>{
    const now=new Date().toISOString(),id=crypto.randomUUID();
    const registration=await this.db.prepare("INSERT INTO cad_application_instances(id,user_id,application_id,application_version,platform,first_seen_at,last_seen_at,status) VALUES (?,?,?,?,?,?,?,'active') ON CONFLICT(id) DO NOTHING").bind(client.applicationInstanceId,userId,CAD_APPLICATION_ID,client.applicationVersion,client.platform,now,now).run();
    const instance=await this.db.prepare("SELECT user_id userId,status FROM cad_application_instances WHERE id=? LIMIT 1").bind(client.applicationInstanceId).first<{userId:string;status:string}>();
    if(!instance||instance.userId!==userId){await this.audit(userId,"cad.instance.binding_denied","cad_application_instance",client.applicationInstanceId,"denied",correlationId,{reason:"not_found_or_not_owned"}).run();throw new NotFoundError("Application instance");}
    if(instance.status!=="active")throw new AppError("CAD_INSTANCE_REVOKED","This application instance is revoked",403);
    await this.db.batch([
      this.db.prepare("UPDATE cad_application_instances SET application_version=?,platform=?,last_seen_at=? WHERE id=? AND user_id=? AND status='active'").bind(client.applicationVersion,client.platform,now,client.applicationInstanceId,userId),
      this.db.prepare("INSERT INTO cad_integration_sessions(id,auth_session_id,user_id,application_instance_id,application_version,platform,capabilities_json,status,created_at,last_seen_at) VALUES (?,?,?,?,?,?,?,'connected',?,?)").bind(id,authSessionId,userId,client.applicationInstanceId,client.applicationVersion,client.platform,JSON.stringify(negotiatedCapabilities),now,now),
      this.audit(userId,"cad.session.started","cad_session",id,"success",correlationId,{applicationId:CAD_APPLICATION_ID,applicationVersion:client.applicationVersion,platform:client.platform}),
      ...(registration.meta.changes===1?[this.audit(userId,"cad.client.registered","cad_application_instance",client.applicationInstanceId,"success",correlationId,{applicationId:CAD_APPLICATION_ID,applicationVersion:client.applicationVersion,platform:client.platform})]:[]),
    ]);
    const row=await this.findSession(authSessionId);if(!row)throw new Error("CAD session was not persisted");return row;
  }
  async findSession(authSessionId:string):Promise<CadSessionView|null>{
    const row=await this.db.prepare("SELECT c.*,a.expires_at expiresAt FROM cad_integration_sessions c JOIN auth_sessions a ON a.id=c.auth_session_id AND a.status='active' AND a.expires_at>CURRENT_TIMESTAMP WHERE c.auth_session_id=? AND c.status='connected' LIMIT 1").bind(authSessionId).first<Record<string,unknown>>();
    if(!row)return null;const now=new Date().toISOString();await this.db.prepare("UPDATE cad_integration_sessions SET last_seen_at=? WHERE id=?").bind(now,row.id).run();
    return {id:String(row.id),userId:String(row.user_id),applicationId:CAD_APPLICATION_ID,applicationVersion:String(row.application_version),platform:String(row.platform),applicationInstanceId:String(row.application_instance_id),negotiatedCapabilities:this.json(row.capabilities_json),status:"connected",expiresAt:String(row.expiresAt),lastSeenAt:now};
  }
  async revokeSession(authSessionId:string,userId:string,correlationId:string){const row=await this.db.prepare("SELECT id FROM cad_integration_sessions WHERE auth_session_id=? AND user_id=? AND status='connected'").bind(authSessionId,userId).first<{id:string}>();if(!row)return;const now=new Date().toISOString();await this.db.batch([this.db.prepare("UPDATE cad_integration_sessions SET status='session_expired',revoked_at=?,last_seen_at=? WHERE id=?").bind(now,now,row.id),this.db.prepare("UPDATE cad_presence_sessions SET status='OFFLINE',ended_at=?,expires_at=?,last_seen_at=? WHERE auth_session_id=? AND user_id=? AND ended_at IS NULL").bind(now,now,now,authSessionId,userId),this.audit(userId,"cad.session.revoked","cad_session",row.id,"success",correlationId,{})]);}
  async revokeInstance(authSessionId:string,userId:string,correlationId:string){
    const row=await this.db.prepare("SELECT id,application_instance_id instanceId FROM cad_integration_sessions WHERE auth_session_id=? AND user_id=? AND status='connected' LIMIT 1").bind(authSessionId,userId).first<{id:string;instanceId:string}>();
    if(!row)throw new NotFoundError("Application instance");
    const now=new Date().toISOString();
    await this.db.batch([
      this.db.prepare("UPDATE cad_application_instances SET status='revoked',revoked_at=?,last_seen_at=? WHERE id=? AND user_id=?").bind(now,now,row.instanceId,userId),
      this.db.prepare("UPDATE cad_integration_sessions SET status='session_expired',revoked_at=?,last_seen_at=? WHERE application_instance_id=? AND user_id=? AND status='connected'").bind(now,now,row.instanceId,userId),
      this.db.prepare("UPDATE auth_sessions SET status='revoked',revoked_at=?,revocation_reason='cad_instance_revoked' WHERE id IN (SELECT auth_session_id FROM cad_integration_sessions WHERE application_instance_id=? AND user_id=?) AND status='active'").bind(now,row.instanceId,userId),
      this.db.prepare("UPDATE cad_presence_sessions SET status='OFFLINE',ended_at=?,expires_at=?,last_seen_at=? WHERE application_instance_id=? AND user_id=? AND ended_at IS NULL").bind(now,now,now,row.instanceId,userId),
      this.audit(userId,"cad.instance.revoked","cad_application_instance",row.instanceId,"success",correlationId,{}),
    ]);
  }
  async getProjectContext(authSessionId:string){return this.db.prepare("SELECT project_id projectId,selected_at selectedAt FROM cad_project_contexts WHERE auth_session_id=? LIMIT 1").bind(authSessionId).first<{projectId:string;selectedAt:string}>();}
  async setProjectContext(authSessionId:string,userId:string,workspaceId:string,projectId:string,correlationId:string){const now=new Date().toISOString();await this.db.batch([this.db.prepare("UPDATE cad_presence_sessions SET status='OFFLINE',ended_at=?,expires_at=?,last_seen_at=? WHERE auth_session_id=? AND user_id=? AND project_id!=? AND ended_at IS NULL").bind(now,now,now,authSessionId,userId,projectId),this.db.prepare("INSERT INTO cad_project_contexts(auth_session_id,user_id,workspace_id,project_id,selected_at,revalidated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(auth_session_id) DO UPDATE SET workspace_id=excluded.workspace_id,project_id=excluded.project_id,selected_at=excluded.selected_at,revalidated_at=excluded.revalidated_at").bind(authSessionId,userId,workspaceId,projectId,now,now),this.audit(userId,"cad.project_context.selected","project",projectId,"success",correlationId,{workspaceId,applicationId:CAD_APPLICATION_ID})]);}
  async clearProjectContext(authSessionId:string,userId:string,correlationId:string){const row=await this.getProjectContext(authSessionId),now=new Date().toISOString();await this.db.batch([this.db.prepare("UPDATE cad_presence_sessions SET status='OFFLINE',ended_at=?,expires_at=?,last_seen_at=? WHERE auth_session_id=? AND user_id=? AND ended_at IS NULL").bind(now,now,now,authSessionId,userId),this.db.prepare("DELETE FROM cad_project_contexts WHERE auth_session_id=? AND user_id=?").bind(authSessionId,userId)]);if(row)await this.audit(userId,"cad.project_context.cleared","project",row.projectId,"success",correlationId,{}).run();}
  private json(value:unknown):never[]{try{return JSON.parse(String(value)) as never[];}catch{return [];}}
  private audit(actorId:string,action:string,resourceType:string,resourceId:string,outcome:string,correlationId:string,context:Record<string,unknown>){return this.db.prepare("INSERT INTO audit_events(id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),actorId,action,resourceType,resourceId,outcome,correlationId,CAD_APPLICATION_ID,JSON.stringify(context),new Date().toISOString());}
}
