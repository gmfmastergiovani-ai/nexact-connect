import type { CadDeepLinkProjection,CadDeepLinkTechnicalReference } from "../application/cad-deep-link-ports";
type Row={projectId:string;fileId:string|null;versionId:string|null};
const mapped=(row:Row|null,resourceKind:CadDeepLinkTechnicalReference["resourceKind"]):CadDeepLinkTechnicalReference|null=>row?{...row,resourceKind}:null;
export class D1CadDeepLinkProjection implements CadDeepLinkProjection {
  constructor(private readonly db:D1Database){}
  async technicalItem(id:string){const row=await this.db.prepare(`SELECT ti.project_id projectId,CASE ti.resource_type WHEN 'file' THEN ti.resource_id WHEN 'file_version' THEN fv.file_id ELSE NULL END fileId,CASE ti.resource_type WHEN 'file_version' THEN ti.resource_id ELSE NULL END versionId FROM technical_items ti LEFT JOIN cloud_file_versions fv ON fv.id=ti.resource_id AND ti.resource_type='file_version' WHERE ti.id=? AND ti.archived_at IS NULL LIMIT 1`).bind(id).first<Row>();return mapped(row,"technical_item");}
  async review(id:string){return mapped(await this.db.prepare("SELECT project_id projectId,file_id fileId,original_file_version_id versionId FROM technical_reviews WHERE id=? AND status!='cancelled' LIMIT 1").bind(id).first<Row>(),"review");}
  async decision(id:string){return mapped(await this.db.prepare("SELECT project_id projectId,file_id fileId,file_version_id versionId FROM technical_decisions WHERE id=? LIMIT 1").bind(id).first<Row>(),"decision");}
  async fileBelongsToProject(fileId:string,projectId:string,workspaceId:string){return Boolean(await this.db.prepare("SELECT 1 ok FROM logical_files lf JOIN file_links fl ON fl.file_id=lf.id AND fl.context_type='project' AND fl.deleted_at IS NULL JOIN projects p ON p.id=fl.context_id WHERE lf.id=? AND fl.context_id=? AND p.workspace_id=? AND lf.status='active' LIMIT 1").bind(fileId,projectId,workspaceId).first());}
}

