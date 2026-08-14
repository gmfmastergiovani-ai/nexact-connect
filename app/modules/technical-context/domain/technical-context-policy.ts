import type { TechnicalCapability } from "./technical-context";
export type TechnicalAccess={projectStatus:string;projectVisibility:string;workspaceStatus:string;workspaceRole:string;owner:boolean;directRole:string|null;teamRole:string|null};
const managers=new Set(["owner","administrator","project_manager"]);
export function technicalCapabilities(access:TechnicalAccess):readonly TechnicalCapability[]{
  if(!["active","archived"].includes(access.workspaceStatus))return[];
  const explicitlyAuthorized=access.owner||managers.has(access.workspaceRole)||Boolean(access.directRole)||Boolean(access.teamRole)||["workspace","organization","public"].includes(access.projectVisibility);
  if(!explicitlyAuthorized)return[];
  const role=access.owner?"owner":managers.has(access.workspaceRole)?access.workspaceRole:access.directRole??access.teamRole??access.workspaceRole;
  const view:TechnicalCapability[]=["VIEW_TECHNICAL_CONTEXT","VIEW_TECHNICAL_ITEM"];
  if(access.projectStatus==="archived")return view;
  if(managers.has(role))return[...view,"CREATE_TECHNICAL_ITEM","EDIT_TECHNICAL_ITEM","RESPOND_TECHNICAL_ITEM","ASSIGN_TECHNICAL_ITEM","CHANGE_PRIORITY","CHANGE_DUE_DATE","CHANGE_TECHNICAL_STATUS","RESOLVE_TECHNICAL_ITEM","REOPEN_TECHNICAL_ITEM","ARCHIVE_TECHNICAL_ITEM"];
  if(role==="editor")return[...view,"CREATE_TECHNICAL_ITEM","EDIT_TECHNICAL_ITEM","RESPOND_TECHNICAL_ITEM","CHANGE_PRIORITY","CHANGE_DUE_DATE","CHANGE_TECHNICAL_STATUS","RESOLVE_TECHNICAL_ITEM","REOPEN_TECHNICAL_ITEM"];
  if(role==="contributor")return[...view,"CREATE_TECHNICAL_ITEM","RESPOND_TECHNICAL_ITEM"];
  if(role==="viewer"||["workspace","organization","public"].includes(access.projectVisibility))return view;
  return[];
}
