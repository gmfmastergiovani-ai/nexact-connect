import type { TechnicalCapability } from "./technical-context";
export type TechnicalAccess={projectStatus:string;projectVisibility:string;workspaceStatus:string;workspaceRole:string;owner:boolean;directRole:string|null;teamRole:string|null};
const managers=new Set(["owner","administrator","project_manager"]);
export function technicalCapabilities(access:TechnicalAccess):readonly TechnicalCapability[]{
  if(!["active","archived"].includes(access.workspaceStatus))return[];
  const explicitlyAuthorized=access.owner||managers.has(access.workspaceRole)||Boolean(access.directRole)||Boolean(access.teamRole)||["workspace","organization","public"].includes(access.projectVisibility);
  if(!explicitlyAuthorized)return[];
  const role=access.owner?"owner":managers.has(access.workspaceRole)?access.workspaceRole:access.directRole??access.teamRole??access.workspaceRole;
  if(access.projectStatus==="archived")return["VIEW_TECHNICAL_CONTEXT"];
  if(managers.has(role))return["VIEW_TECHNICAL_CONTEXT","CREATE_TECHNICAL_ITEM","EDIT_TECHNICAL_ITEM","ASSIGN_TECHNICAL_ITEM","CHANGE_TECHNICAL_STATUS","ARCHIVE_TECHNICAL_ITEM"];
  if(role==="editor")return["VIEW_TECHNICAL_CONTEXT","CREATE_TECHNICAL_ITEM","EDIT_TECHNICAL_ITEM","CHANGE_TECHNICAL_STATUS"];
  if(role==="contributor")return["VIEW_TECHNICAL_CONTEXT","CREATE_TECHNICAL_ITEM"];
  if(role==="viewer"||["workspace","organization","public"].includes(access.projectVisibility))return["VIEW_TECHNICAL_CONTEXT"];
  return[];
}
