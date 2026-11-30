import { NotFoundError,ValidationError } from "@/app/core/http/errors";
import { activityDescriptor,type ActivityCategory,type ActivityItem } from "../domain/activity";
import { D1TechnicalCenterRepository } from "@/app/modules/technical-context/infrastructure/d1-technical-center-repository";

type Row=Record<string,unknown>;
type FeedQuery={workspaceId:string;projectId?:string;cursor?:string;limit:number;category?:ActivityCategory;actorId?:string;resourceType?:string;from?:string;to?:string};

const safeJson=(value:unknown)=>{try{const parsed=JSON.parse(String(value??"{}"));return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed as Record<string,unknown>:{};}catch{return{};}};
const safeData=(payload:Record<string,unknown>)=>Object.fromEntries(["versionNumber","fromStatus","toStatus","role","origin"].flatMap(key=>["string","number","boolean"].includes(typeof payload[key])?[[key,payload[key] as string|number|boolean]]:[]));
const cursorValue=(cursor?:string)=>{if(!cursor)return null;const match=/^(\d{4}-\d{2}-\d{2}T[^|]{8,40})\|([A-Za-z0-9:._-]{1,128})$/.exec(cursor);if(!match)throw new ValidationError("Invalid activity cursor");return{timestamp:match[1],id:match[2]};};

export class D1ActivityService{
  constructor(private readonly db:D1Database){}

  async list(userId:string,query:FeedQuery){
    await this.requireWorkspace(query.workspaceId,userId);
    if(query.projectId&&!await this.projectAllowed(query.projectId,query.workspaceId,userId))throw new NotFoundError("Project activity");
    const cursor=cursorValue(query.cursor),values:unknown[]=[query.workspaceId];
    let sql=`SELECT * FROM (SELECT de.id,de.event_type eventType,de.aggregate_id resourceId,de.actor_user_id actorId,u.display_name actorName,
      de.context_type contextType,de.context_id contextId,de.payload_json payloadJson,de.occurred_at occurredAt,
      COALESCE(CASE WHEN de.context_type='project' THEN de.context_id END,json_extract(de.payload_json,'$.projectId'),cs.scope_id,prb.project_id) projectId,
      COALESCE(CASE WHEN de.context_type='workspace' THEN de.context_id END,json_extract(de.payload_json,'$.workspaceId'),p.workspace_id,pcs.workspace_id,prb.workspace_id) workspaceId,
      COALESCE(p.name,pcs.name,w.name,lf.display_name,'atividade') resourceName
      FROM domain_events de JOIN user_profiles u ON u.id=de.actor_user_id
      LEFT JOIN projects p ON p.id=COALESCE(CASE WHEN de.context_type='project' THEN de.context_id END,json_extract(de.payload_json,'$.projectId'))
      LEFT JOIN cloud_spaces cs ON de.context_type='cloud_space' AND cs.id=de.context_id AND cs.scope_type='project'
      LEFT JOIN projects pcs ON pcs.id=cs.scope_id
      LEFT JOIN project_resource_bindings prb ON de.context_type='conversation' AND prb.resource_type='conversation' AND prb.resource_id=de.context_id AND prb.status='active'
      LEFT JOIN workspace_contexts w ON w.id=CASE WHEN de.context_type='workspace' THEN de.context_id END
      LEFT JOIN logical_files lf ON lf.id=de.aggregate_id
    ) scoped WHERE workspaceId=?`;
    if(query.projectId){sql+=" AND projectId=?";values.push(query.projectId);}
    if(cursor){sql+=" AND (occurredAt<? OR (occurredAt=? AND id<?))";values.push(cursor.timestamp,cursor.timestamp,cursor.id);}
    if(query.actorId){sql+=" AND actorId=?";values.push(query.actorId);}
    if(query.from){sql+=" AND occurredAt>=?";values.push(query.from);}
    if(query.to){sql+=" AND occurredAt<=?";values.push(query.to);}
    sql+=" ORDER BY occurredAt DESC,id DESC LIMIT 250";
    const rows=(await this.db.prepare(sql).bind(...values).all<Row>()).results;
    const projectIds=[...new Set(rows.map(row=>String(row.projectId??"")).filter(Boolean))];
    const allowed=query.projectId?new Set([query.projectId]):await this.allowedProjects(projectIds,query.workspaceId,userId);
    const items:ActivityItem[]=[],messageBuckets=new Set<string>();
    for(const row of rows){
      const projectId=row.projectId?String(row.projectId):null;if(projectId&&!allowed.has(projectId))continue;
      const descriptor=activityDescriptor(String(row.eventType));if(!descriptor||query.category&&descriptor.category!==query.category||query.resourceType&&descriptor.resourceType!==query.resourceType)continue;
      const payload=safeJson(row.payloadJson),name=String(row.resourceName??"atividade");
      if(descriptor.category==="communication"){const bucket=`${row.actorId}:${row.contextId}:${String(row.occurredAt).slice(0,13)}`;if(messageBuckets.has(bucket))continue;messageBuckets.add(bucket);}
      const resourceId=String(row.resourceId),href=descriptor.resourceType==="file"?`/cloud?file=${encodeURIComponent(resourceId)}${projectId?`&projectId=${encodeURIComponent(projectId)}`:""}`:descriptor.resourceType==="conversation"?`/conversations?context=${encodeURIComponent(String(row.contextId))}${projectId?`&projectId=${encodeURIComponent(projectId)}`:""}`:projectId?`/projects/${encodeURIComponent(projectId)}`:`/workspaces/${encodeURIComponent(query.workspaceId)}`;
      const cadOrigin=payload.origin==="nexactcad"||payload.origin==="NEXACTCAD_DESKTOP";
      items.push({id:String(row.id),workspaceId:query.workspaceId,projectId,actorId:String(row.actorId),actorName:String(row.actorName),eventType:String(row.eventType),category:descriptor.category,resourceType:descriptor.resourceType,resourceId,timestamp:String(row.occurredAt),summary:`${String(row.actorName)} ${descriptor.verb}${name!=="atividade"?` · ${name}`:""}`,source:cadOrigin?"nexactcad-desktop":String(row.contextType)==="cloud_space"?"nexact-cloud":"connect-api",visibility:projectId?"project":"workspace",href,data:safeData(payload)});
      if(items.length>=query.limit)break;
    }
    const last=items.at(-1);return{items,nextCursor:items.length===query.limit&&last?`${last.timestamp}|${last.id}`:null};
  }

  async workCenter(userId:string,workspaceId:string){
    const workspace=await this.requireWorkspace(workspaceId,userId),started=performance.now();
    const section=async<T>(task:Promise<T>)=>{try{return{status:"ready" as const,data:await task};}catch{return{status:"unavailable" as const,data:null};}};
    const [workspaces,projects,files,conversations,activity,notifications,technical]=await Promise.all([
      section(this.db.prepare(`SELECT w.id,w.name,w.kind,w.status FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE w.status!='deleted' ORDER BY w.updated_at DESC LIMIT 12`).bind(userId).all<Row>().then(r=>r.results)),
      section(this.recentProjects(userId,workspaceId)),section(this.recentFiles(userId,workspaceId)),section(this.recentConversations(userId,workspaceId)),
      section(this.list(userId,{workspaceId,limit:8})),
      section(this.recentNotifications(userId,workspaceId)),
      section(new D1TechnicalCenterRepository(this.db).get(userId,{scope:"workspace",workspaceId,view:"all",sort:"updatedAt",direction:"desc",limit:1})),
    ]);
    return{workspace:{id:workspaceId,name:String(workspace.name),role:String(workspace.role)},workspaces,projects,files,conversations,activity,notifications,technical,performanceMs:Math.round(performance.now()-started),workIntelligence:{status:"contract-only",domains:["live-view","worklog","performance"],collecting:false}};
  }

  private async requireWorkspace(workspaceId:string,userId:string){const row=await this.db.prepare(`SELECT w.name,wm.role FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE w.id=? AND w.status!='deleted'`).bind(userId,workspaceId).first<Row>();if(!row)throw new NotFoundError("Workspace");return row;}
  private async projectAllowed(projectId:string,workspaceId:string,userId:string){return(await this.allowedProjects([projectId],workspaceId,userId)).has(projectId);}
  private async allowedProjects(ids:string[],workspaceId:string,userId:string){if(!ids.length)return new Set<string>();const marks=ids.map(()=>"?").join(",");const rows=await this.db.prepare(`SELECT p.id FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.workspace_id=? AND p.id IN (${marks}) AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active'))`).bind(userId,workspaceId,...ids,userId,userId,userId).all<{id:string}>();return new Set(rows.results.map(row=>row.id));}
  private async recentProjects(userId:string,workspaceId:string){const rows=await this.db.prepare(`SELECT p.id,p.name,p.description,p.status,p.updated_at updatedAt,urr.accessed_at accessedAt FROM projects p JOIN user_recent_resources urr ON urr.resource_id=p.id AND urr.resource_type='project' AND urr.user_id=? JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.workspace_id=? AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active')) ORDER BY urr.accessed_at DESC LIMIT 6`).bind(userId,userId,workspaceId,userId,userId,userId).all<Row>();const active=await this.db.prepare(`SELECT p.id,p.name,p.description,p.status,p.updated_at updatedAt FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.workspace_id=? AND p.status IN ('active','in_progress','on_hold','draft') AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active')) ORDER BY p.updated_at DESC LIMIT 6`).bind(userId,workspaceId,userId,userId,userId).all<Row>();return{recent:rows.results,active:active.results};}
  private async recentFiles(userId:string,workspaceId:string){const projects=await this.allowedProjects((await this.db.prepare("SELECT id FROM projects WHERE workspace_id=?").bind(workspaceId).all<{id:string}>()).results.map(r=>r.id),workspaceId,userId);if(!projects.size)return[];const marks=[...projects].map(()=>"?").join(",");return(await this.db.prepare(`SELECT DISTINCT lf.id,lf.display_name name,lf.extension,lf.updated_at updatedAt,fl.context_id projectId FROM logical_files lf JOIN file_links fl ON fl.file_id=lf.id AND fl.context_type='project' AND fl.deleted_at IS NULL WHERE fl.context_id IN (${marks}) AND lf.status='active' ORDER BY lf.updated_at DESC LIMIT 6`).bind(...projects).all<Row>()).results;}
  private async recentConversations(userId:string,workspaceId:string){const rows=await this.db.prepare(`SELECT c.id,p.id projectId,p.name projectName,c.last_message_at lastMessageAt FROM project_resource_bindings prb JOIN projects p ON p.id=prb.project_id JOIN conversations c ON c.id=prb.resource_id JOIN conversation_participants cp ON cp.conversation_id=c.id AND cp.user_id=? AND cp.archived_at IS NULL WHERE prb.workspace_id=? AND prb.resource_type='conversation' AND prb.status='active' ORDER BY COALESCE(c.last_message_at,c.updated_at) DESC LIMIT 6`).bind(userId,workspaceId).all<Row>();return rows.results;}
  private async recentNotifications(userId:string,workspaceId:string){const rows=await this.db.prepare(`SELECT n.id,n.title,n.summary,n.href,n.created_at createdAt,n.read_at readAt,
    COALESCE(CASE WHEN n.context_type='project' THEN n.context_id END,json_extract(de.payload_json,'$.projectId'),prb.project_id,cs.scope_id) projectId
    FROM notifications n JOIN domain_events de ON de.id=n.event_id
    LEFT JOIN projects p ON p.id=COALESCE(CASE WHEN n.context_type='project' THEN n.context_id END,json_extract(de.payload_json,'$.projectId'))
    LEFT JOIN project_resource_bindings prb ON n.context_type='conversation' AND prb.resource_type='conversation' AND prb.resource_id=n.context_id AND prb.status='active'
    LEFT JOIN cloud_spaces cs ON n.context_type='cloud_space' AND cs.id=n.context_id AND cs.scope_type='project'
    WHERE n.recipient_user_id=? AND COALESCE(CASE WHEN n.context_type='workspace' THEN n.context_id END,json_extract(de.payload_json,'$.workspaceId'),p.workspace_id,prb.workspace_id,(SELECT workspace_id FROM projects WHERE id=cs.scope_id))=?
    ORDER BY n.created_at DESC LIMIT 20`).bind(userId,workspaceId).all<Row>();const ids=[...new Set(rows.results.map(row=>String(row.projectId??"")).filter(Boolean))],allowed=await this.allowedProjects(ids,workspaceId,userId);return rows.results.filter(row=>!row.projectId||allowed.has(String(row.projectId))).slice(0,5);}
}
