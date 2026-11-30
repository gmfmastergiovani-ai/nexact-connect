export const CAD_APPLICATION_ID = "nexactcad.desktop" as const;
export const CAD_API_VERSION = "v1" as const;
export const CAD_MINIMUM_CLIENT_VERSION = "1.0.0" as const;
export const CAD_CAPABILITY_CATALOG = [
  "projectContext",
  "cloudSync",
  "technicalContext",
  "reviews",
  "activity",
  "deepLinks",
] as const;
export const CAD_IMPLEMENTED_CAPABILITIES = ["projectContext","cloudSync","technicalContext","activity","deepLinks"] as const;

export type CadCapability = (typeof CAD_CAPABILITY_CATALOG)[number];
export type CadCapabilityMap = Readonly<Record<CadCapability, boolean>>;

export function cadClientVersionCompatible(version:string):boolean {
  const match=/^(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.-]+)?$/.exec(version);
  return Boolean(match&&Number(match[1])===1);
}

export function cadCapabilityMap():CadCapabilityMap {
  const capabilities:Record<CadCapability,boolean>={projectContext:false,cloudSync:false,technicalContext:false,reviews:false,activity:false,deepLinks:false};
  for(const capability of CAD_IMPLEMENTED_CAPABILITIES)capabilities[capability]=true;
  return capabilities;
}

export function negotiateCadCapabilities(requested:readonly string[]):readonly CadCapability[] {
  return CAD_IMPLEMENTED_CAPABILITIES.filter(capability=>requested.includes(capability));
}
export const cadProjectAllowsRemoteWrites=(status:string,canEdit:boolean)=>status!=="archived"&&canEdit;
export type CadClientConnectionState =
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "DEGRADED"
  | "OFFLINE"
  | "AUTH_REQUIRED";
export type CadConnectionStatus =
  | "connected"
  | "syncing"
  | "offline"
  | "error"
  | "session_expired";

export interface CadClientDescriptor {
  applicationVersion: string;
  platform: string;
  applicationInstanceId: string;
  requestedCapabilities: readonly string[];
}

export interface CadSessionView {
  id: string;
  userId: string;
  applicationId: typeof CAD_APPLICATION_ID;
  applicationVersion: string;
  platform: string;
  applicationInstanceId: string;
  negotiatedCapabilities: readonly CadCapability[];
  status: CadConnectionStatus;
  expiresAt: string;
  lastSeenAt: string;
}

export interface CadProjectContextView {
  sessionId: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  projectStatus: string;
  cloudRootFolderId: string | null;
  capabilities: { view: boolean; edit: boolean; manage: boolean };
  remoteWritesAllowed: boolean;
  selectedAt: string;
  revalidatedAt: string;
}
