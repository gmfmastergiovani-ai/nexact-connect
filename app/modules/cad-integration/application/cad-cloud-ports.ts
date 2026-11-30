import type { CadCloudBinding, CadCloudState } from "../domain/cad-cloud";

export interface CadCloudBindingRepository {
  find(userId:string,applicationInstanceId:string,bindingId:string):Promise<CadCloudBinding|null>;
  findByLocalIdentity(userId:string,applicationInstanceId:string,localFileIdentity:string):Promise<CadCloudBinding|null>;
  create(input:Omit<CadCloudBinding,"id"|"state"|"createdAt"|"updatedAt">,correlationId:string):Promise<CadCloudBinding>;
  findPublication(bindingId:string,userId:string,idempotencyKey:string):Promise<{versionId:string;revisionId:string;checksumSha256:string}|null>;
  advanceBase(bindingId:string,userId:string,expectedBaseRevisionId:string,next:{versionId:string;revisionId:string;checksumSha256:string;idempotencyKey:string;requestChecksumSha256:string},correlationId:string):Promise<CadCloudBinding>;
  setState(bindingId:string,userId:string,state:CadCloudState,correlationId:string,context?:Record<string,unknown>):Promise<void>;
  fileBelongsToProject(fileId:string,projectId:string,workspaceId:string):Promise<boolean>;
}
