export const CLOUD_CAPABILITIES = [
  "READ",
  "DOWNLOAD",
  "UPLOAD",
  "CREATE",
  "UPDATE",
  "MOVE",
  "RENAME",
  "DELETE",
  "SHARE",
  "MANAGE_ACCESS",
  "RESTORE",
  "VIEW_HISTORY",
  "CREATE_VERSION",
] as const;

export type CloudCapability = (typeof CLOUD_CAPABILITIES)[number];
export type CloudAccessRole = "viewer" | "contributor" | "editor" | "manager";
export type CloudResourceType = "file" | "folder";
export type CloudPrincipalType = "user" | "group" | "organization" | "project" | "workspace";
export type CloudGrantEffect = "allow" | "deny";

export const ROLE_CAPABILITIES: Readonly<Record<CloudAccessRole, readonly CloudCapability[]>> = {
  viewer: ["READ", "DOWNLOAD"],
  contributor: ["READ", "DOWNLOAD", "UPLOAD", "VIEW_HISTORY", "CREATE_VERSION"],
  editor: ["READ", "DOWNLOAD", "UPLOAD", "CREATE", "UPDATE", "MOVE", "RENAME", "VIEW_HISTORY", "CREATE_VERSION"],
  manager: [...CLOUD_CAPABILITIES],
};

export interface CloudResourceContext {
  resourceType: CloudResourceType;
  resourceId: string;
  cloudSpaceId: string;
  ownerUserId: string;
  status: string;
  scopeType?: string;
  scopeId?: string;
}

export interface CloudGrant {
  id: string;
  cloudSpaceId: string;
  resourceType: CloudResourceType;
  resourceId: string;
  principalType: CloudPrincipalType;
  principalId: string;
  principalName: string;
  role: CloudAccessRole;
  effect: CloudGrantEffect;
  inherit: boolean;
  source: "direct" | "inherited";
  grantedByUserId: string;
  grantedByName: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  status: "active" | "expired" | "revoked";
}

export interface CloudAuthorizationDecision extends CloudResourceContext {
  allowed: boolean;
  capability: CloudCapability;
  reason: "owner" | "grant" | "explicit_deny" | "no_grant";
  grantIds: string[];
}

export function roleAllows(role: CloudAccessRole, capability: CloudCapability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

export function normalizeLegacyRole(value: string): CloudAccessRole | null {
  if (value === "view") return "viewer";
  if (value === "download") return "viewer";
  if (value === "edit") return "editor";
  if (value === "manage") return "manager";
  return ["viewer", "contributor", "editor", "manager"].includes(value)
    ? (value as CloudAccessRole)
    : null;
}
