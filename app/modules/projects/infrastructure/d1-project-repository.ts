import { ValidationError } from "@/app/core/http/errors";
import type { ProjectRepository } from "../application/ports";
import { canTransitionProject, type CreateProjectInput, type Project, type ProjectDiscipline, type ProjectHierarchyType, type ProjectListQuery, type ProjectStatus, type ProjectType, type ProjectVisibility, type UpdateProjectInput } from "../domain/project";
import { ProjectPolicy, type ProjectWorkspaceAccess } from "../domain/project-policy";
import { AccessPolicy } from "@/app/modules/access/domain/access-policy";

type ProjectRow = {
  id:string; actor_user_id:string; workspace_id:string; workspace_name:string; workspace_status:string; membership_role:string; capabilities_json:string; direct_role:string|null; team_role:string|null;
  parent_project_id:string|null; hierarchy_type:string; name:string; code:string|null; description:string; project_type:string;
  primary_discipline:string; related_disciplines_json:string; owner_user_id:string; responsible_user_id:string|null; responsible_name:string|null;
  organization_id:string|null; status:string; visibility:string; language:string; timezone:string; start_date:string|null; target_date:string|null;
  completed_at:string|null; cloud_root_folder_id:string|null; settings_json:string; metadata_json:string; version:number; archived_at:string|null;
  created_at:string; updated_at:string;
};

type AccessRow = { workspace_status:string; membership_role:string; capabilities_json:string; timezone:string };

function json<T>(value:string, fallback:T):T { try { return JSON.parse(value) as T; } catch { return fallback; } }
function access(row:{workspace_status:string;membership_role:string;capabilities_json:string}):ProjectWorkspaceAccess {
  return { workspaceStatus:row.workspace_status,role:row.membership_role,capabilities:json(row.capabilities_json,[]) };
}
function toProject(row:ProjectRow):Project {
  const snapshot={workspaceStatus:row.workspace_status,workspaceRole:row.membership_role,visibility:row.visibility,ownerUserId:row.owner_user_id,actorUserId:row.actor_user_id,directRole:row.direct_role,teamRole:row.team_role};
  return {
    id:row.id,workspaceId:row.workspace_id,workspaceName:row.workspace_name,parentProjectId:row.parent_project_id,
    hierarchyType:row.hierarchy_type as ProjectHierarchyType,name:row.name,code:row.code,description:row.description,type:row.project_type as ProjectType,
    primaryDiscipline:row.primary_discipline as ProjectDiscipline,relatedDisciplines:json(row.related_disciplines_json,[]),ownerUserId:row.owner_user_id,
    responsibleUserId:row.responsible_user_id,responsibleName:row.responsible_name,organizationId:row.organization_id,status:row.status as ProjectStatus,
    visibility:row.visibility as ProjectVisibility,language:row.language,timezone:row.timezone,startDate:row.start_date,targetDate:row.target_date,
    completedAt:row.completed_at,cloudRootFolderId:row.cloud_root_folder_id,settings:json(row.settings_json,{}),metadata:json(row.metadata_json,{}),
    version:Number(row.version),archivedAt:row.archived_at,createdAt:row.created_at,updatedAt:row.updated_at,
    capabilities:{view:AccessPolicy.canViewProject(snapshot),edit:AccessPolicy.canEditProject(snapshot)&&row.status!=="archived",archive:AccessPolicy.canManageProject(snapshot)&&row.status!=="archived",manage:AccessPolicy.canManageProject(snapshot)},
  };
}

const SELECT = `SELECT p.*,? actor_user_id,w.name workspace_name,w.status workspace_status,wm.role membership_role,wm.capabilities_json,
  (SELECT pm.role FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP) LIMIT 1) direct_role,
  (SELECT pt.role FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active' ORDER BY CASE pt.role WHEN 'project_manager' THEN 0 WHEN 'editor' THEN 1 WHEN 'contributor' THEN 2 ELSE 3 END LIMIT 1) team_role,
  u.display_name responsible_name,COALESCE((SELECT json_group_object(pm.key,pm.value) FROM project_metadata pm WHERE pm.project_id=p.id),'{}') metadata_json
  FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id
  JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active'
  LEFT JOIN user_profiles u ON u.id=p.responsible_user_id`;

export class D1ProjectRepository implements ProjectRepository {
  constructor(private readonly connection:D1Database) {}

  async create(actorUserId:string,input:CreateProjectInput,correlationId:string):Promise<Project|null> {
    const permission=await this.workspaceAccess(input.workspaceId,actorUserId);
    if(!permission||!ProjectPolicy.canCreateProject(access(permission))){await this.denied(actorUserId,"project.create",input.workspaceId,correlationId,"workspace_capability");return null;}
    if(input.responsibleUserId&&!await this.isWorkspaceMember(input.workspaceId,input.responsibleUserId)) throw new ValidationError("Responsible user must be an active Workspace member");
    if(input.parentProjectId){const parent=await this.connection.prepare("SELECT id FROM projects WHERE id=? AND workspace_id=?").bind(input.parentProjectId,input.workspaceId).first();if(!parent)throw new ValidationError("Parent project must belong to the same Workspace");}
    await this.assertCodeAvailable(input.workspaceId,input.code??null);
    const id=crypto.randomUUID(),now=new Date().toISOString(),responsible=input.responsibleUserId??actorUserId;
    const statements=[
      this.connection.prepare(`INSERT INTO projects (id,workspace_id,parent_project_id,hierarchy_type,name,code,description,project_type,primary_discipline,related_disciplines_json,owner_user_id,responsible_user_id,status,visibility,language,timezone,start_date,target_date,settings_json,version,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'draft',?,?,?,?,?, '{}',1,?,?)`).bind(id,input.workspaceId,input.parentProjectId??null,input.hierarchyType??"project",input.name,input.code??null,input.description??"",input.type??"other",input.primaryDiscipline??"multidisciplinary",JSON.stringify(input.relatedDisciplines??[]),actorUserId,responsible,input.visibility??"workspace",input.language??"pt-BR",input.timezone??permission.timezone,input.startDate??null,input.targetDate??null,now,now),
      this.connection.prepare("INSERT INTO project_memberships (id,project_id,user_id,role,status,capabilities_json,added_by_user_id,created_at,updated_at) VALUES (?,?,?,'owner','active','[]',?,?,?) ON CONFLICT(project_id,user_id) DO NOTHING").bind(crypto.randomUUID(),id,actorUserId,actorUserId,now,now),
      this.connection.prepare("INSERT INTO project_status_history (id,project_id,from_status,to_status,actor_user_id,reason,occurred_at) VALUES (?,?,NULL,'draft',?,'created',?)").bind(crypto.randomUUID(),id,actorUserId,now),
    ];
    for(const [key,value] of Object.entries(input.metadata??{}))statements.push(this.connection.prepare("INSERT INTO project_metadata (id,project_id,key,value,value_type,updated_at) VALUES (?,?,?,?,'text',?)").bind(crypto.randomUUID(),id,key,value,now));
    await this.connection.batch(statements);
    await this.record(actorUserId,"ProjectCreated","project.created",id,input.workspaceId,correlationId,{workspaceId:input.workspaceId,status:"draft"});
    return this.findById(id,actorUserId);
  }

  async findById(projectId:string,userId:string):Promise<Project|null>{
    const row=await this.connection.prepare(`${SELECT} WHERE p.id=? AND w.status!='deleted' LIMIT 1`).bind(userId,userId,userId,userId,projectId).first<ProjectRow>();
    if(!row||!AccessPolicy.canViewProject({workspaceStatus:row.workspace_status,workspaceRole:row.membership_role,visibility:row.visibility,ownerUserId:row.owner_user_id,actorUserId:userId,directRole:row.direct_role,teamRole:row.team_role}))return null;
    return toProject(row);
  }

  async list(userId:string,query:ProjectListQuery){
    const permission=await this.workspaceAccess(query.workspaceId,userId);
    if(!permission)return {items:[],nextCursor:null};
    const where=["p.workspace_id=?","w.status!='deleted'",`(p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS (SELECT 1 FROM project_memberships px WHERE px.project_id=p.id AND px.user_id=? AND px.status='active' AND (px.expires_at IS NULL OR px.expires_at>CURRENT_TIMESTAMP)) OR EXISTS (SELECT 1 FROM project_team_participations ptx JOIN workspace_team_memberships tmx ON tmx.team_id=ptx.team_id AND tmx.user_id=? AND tmx.status='active' JOIN workspace_teams tx ON tx.id=ptx.team_id AND tx.status='active' WHERE ptx.project_id=p.id AND ptx.status='active'))`];const values:unknown[]=[userId,userId,userId,userId,query.workspaceId,userId,userId,userId];
    if(query.status&&query.status!=="all"){where.push("p.status=?");values.push(query.status);}
    if(query.discipline){where.push("(p.primary_discipline=? OR EXISTS (SELECT 1 FROM json_each(p.related_disciplines_json) d WHERE d.value=?))");values.push(query.discipline,query.discipline);}
    if(query.type){where.push("p.project_type=?");values.push(query.type);}
    if(query.responsibleUserId){where.push("p.responsible_user_id=?");values.push(query.responsibleUserId);}
    if(query.search){where.push("(lower(p.name) LIKE lower(?) OR lower(COALESCE(p.code,'')) LIKE lower(?) OR lower(p.description) LIKE lower(?) OR EXISTS (SELECT 1 FROM project_metadata m WHERE m.project_id=p.id AND lower(m.value) LIKE lower(?)))");const pattern=`%${query.search}%`;values.push(pattern,pattern,pattern,pattern);}
    const columns={name:"p.name",created:"p.created_at",updated:"p.updated_at",target_date:"COALESCE(p.target_date,'9999-12-31')"} as const;
    const offset=this.offset(query.cursor);values.push(query.limit+1,offset);
    const result=await this.connection.prepare(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY ${columns[query.sort]} ${query.direction.toUpperCase()},p.id ${query.direction.toUpperCase()} LIMIT ? OFFSET ?`).bind(...values).all<ProjectRow>();
    const rows=result.results.slice(0,query.limit);return {items:rows.map(toProject),nextCursor:result.results.length>query.limit?String(offset+query.limit):null};
  }

  async update(projectId:string,userId:string,patch:UpdateProjectInput,correlationId:string):Promise<Project|null>{
    const current=await this.findById(projectId,userId);if(!current||!current.capabilities.edit)return null;
    if(current.status==="archived")return null;
    if(patch.responsibleUserId&&!await this.isWorkspaceMember(current.workspaceId,patch.responsibleUserId))throw new ValidationError("Responsible user must be an active Workspace member");
    if(patch.code!==undefined)await this.assertCodeAvailable(current.workspaceId,patch.code,projectId);
    if(patch.status&&!canTransitionProject(current.status,patch.status))throw new ValidationError(`Invalid project transition: ${current.status} -> ${patch.status}`);
    const fields=["updated_at=?","version=version+1"];const now=new Date().toISOString();const values:unknown[]=[now];
    const mapping=[["name","name"],["code","code"],["description","description"],["type","project_type"],["primaryDiscipline","primary_discipline"],["responsibleUserId","responsible_user_id"],["visibility","visibility"],["language","language"],["timezone","timezone"],["startDate","start_date"],["targetDate","target_date"],["hierarchyType","hierarchy_type"]] as const;
    for(const [key,column] of mapping)if(patch[key]!==undefined){fields.push(`${column}=?`);values.push(patch[key]);}
    if(patch.relatedDisciplines!==undefined){fields.push("related_disciplines_json=?");values.push(JSON.stringify(patch.relatedDisciplines));}
    if(patch.settings!==undefined){fields.push("settings_json=?");values.push(JSON.stringify(patch.settings));}
    if(patch.status!==undefined){fields.push("status=?","completed_at=?");values.push(patch.status,patch.status==="completed"?now:null);}
    values.push(projectId);
    const statements=[this.connection.prepare(`UPDATE projects SET ${fields.join(",")} WHERE id=? AND status!='archived'`).bind(...values)];
    if(patch.metadata!==undefined)for(const [key,value] of Object.entries(patch.metadata))statements.push(this.connection.prepare("INSERT INTO project_metadata (id,project_id,key,value,value_type,updated_at) VALUES (?,?,?,?,'text',?) ON CONFLICT(project_id,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(crypto.randomUUID(),projectId,key,value,now));
    if(patch.status&&patch.status!==current.status)statements.push(this.connection.prepare("INSERT INTO project_status_history (id,project_id,from_status,to_status,actor_user_id,reason,occurred_at) VALUES (?,?,?,?,?,'user_transition',?)").bind(crypto.randomUUID(),projectId,current.status,patch.status,userId,now));
    await this.connection.batch(statements);
    const statusChanged=patch.status&&patch.status!==current.status;
    await this.record(userId,statusChanged?"ProjectStatusChanged":"ProjectUpdated",statusChanged?"project.status_changed":"project.updated",projectId,current.workspaceId,correlationId,{fields:Object.keys(patch),fromStatus:statusChanged?current.status:undefined,toStatus:statusChanged?patch.status:undefined});
    return this.findById(projectId,userId);
  }

  async archive(projectId:string,userId:string,correlationId:string):Promise<Project|null>{
    const current=await this.findById(projectId,userId);if(!current||!current.capabilities.archive||current.status==="archived")return null;
    const now=new Date().toISOString();await this.connection.batch([
      this.connection.prepare("UPDATE projects SET status='archived',archived_at=?,updated_at=?,version=version+1 WHERE id=? AND status!='archived'").bind(now,now,projectId),
      this.connection.prepare("INSERT INTO project_status_history (id,project_id,from_status,to_status,actor_user_id,reason,occurred_at) VALUES (?,?,?,'archived',?,'user_archive',?)").bind(crypto.randomUUID(),projectId,current.status,userId,now),
    ]);
    await this.record(userId,"ProjectArchived","project.archived",projectId,current.workspaceId,correlationId,{fromStatus:current.status});return this.findById(projectId,userId);
  }

  private async workspaceAccess(workspaceId:string,userId:string){return this.connection.prepare(`SELECT w.status workspace_status,wm.role membership_role,wm.capabilities_json,w.timezone FROM workspace_contexts w JOIN workspace_memberships wm ON wm.workspace_id=w.id AND wm.user_id=? AND wm.status='active' WHERE w.id=? AND w.status!='deleted' LIMIT 1`).bind(userId,workspaceId).first<AccessRow>();}
  private async isWorkspaceMember(workspaceId:string,userId:string){return Boolean(await this.connection.prepare("SELECT 1 ok FROM workspace_memberships WHERE workspace_id=? AND user_id=? AND status='active'").bind(workspaceId,userId).first());}
  private offset(cursor?:string){const value=Number(cursor??0);return Number.isSafeInteger(value)&&value>=0&&value<=10000?value:0;}
  private async assertCodeAvailable(workspaceId:string,code:string|null,exceptId?:string){if(!code)return;const row=await this.connection.prepare("SELECT id FROM projects WHERE workspace_id=? AND code=? AND (? IS NULL OR id!=?) LIMIT 1").bind(workspaceId,code,exceptId??null,exceptId??null).first();if(row)throw new ValidationError("Project code already exists in this Workspace");}
  private async denied(actorId:string,action:string,resourceId:string,correlationId:string,reason:string){await this.connection.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,'project',?,'denied',?,'connect-api',?,?)").bind(crypto.randomUUID(),actorId,action,resourceId,correlationId,JSON.stringify({reason}),new Date().toISOString()).run();}
  private async record(actorId:string,eventType:string,action:string,projectId:string,workspaceId:string,correlationId:string,payload:Readonly<Record<string,unknown>>){const now=new Date().toISOString();await this.connection.batch([
    this.connection.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at) VALUES (?,?,?,'project',?,'success',?,'connect-api',?,?)").bind(crypto.randomUUID(),actorId,action,projectId,correlationId,JSON.stringify({workspaceId,...payload}),now),
    this.connection.prepare("INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at) VALUES (?,?,?,?,'project',?,?,?,'pending',?)").bind(crypto.randomUUID(),eventType,projectId,actorId,projectId,JSON.stringify({workspaceId,...payload}),correlationId,now),
  ]);}
}
