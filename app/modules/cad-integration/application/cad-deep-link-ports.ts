export type CadDeepLinkTechnicalReference={projectId:string;fileId:string|null;versionId:string|null;resourceKind:"technical_item"|"review"|"decision"};
export interface CadDeepLinkProjection {
  technicalItem(id:string):Promise<CadDeepLinkTechnicalReference|null>;
  review(id:string):Promise<CadDeepLinkTechnicalReference|null>;
  decision(id:string):Promise<CadDeepLinkTechnicalReference|null>;
  fileBelongsToProject(fileId:string,projectId:string,workspaceId:string):Promise<boolean>;
}

