export const CAD_CLOUD_STATES = ["LOCAL_ONLY","SYNCED","LOCAL_AHEAD","REMOTE_AHEAD","CONFLICT","SYNCING","ERROR"] as const;
export type CadCloudState = (typeof CAD_CLOUD_STATES)[number];
export const deriveCadCloudState=(localChanged:boolean,remoteChanged:boolean):CadCloudState=>localChanged&&remoteChanged?"CONFLICT":localChanged?"LOCAL_AHEAD":remoteChanged?"REMOTE_AHEAD":"SYNCED";

export interface CadCloudBinding {
  id:string;
  userId:string;
  applicationInstanceId:string;
  localFileIdentity:string;
  workspaceId:string;
  projectId:string;
  cloudFileId:string;
  baseVersionId:string;
  baseRevisionId:string;
  baseChecksumSha256:string;
  state:CadCloudState;
  createdAt:string;
  updatedAt:string;
}

export interface CadCloudStatus {
  binding:CadCloudBinding;
  state:CadCloudState;
  currentVersionId:string;
  currentRevisionId:string;
  currentVersionNumber:number;
  currentChecksumSha256:string;
  safeActions:readonly ("DOWNLOAD_REMOTE_COPY"|"KEEP_LOCAL_COPY"|"PUBLISH_LOCAL_AFTER_CONFIRMATION")[];
}
