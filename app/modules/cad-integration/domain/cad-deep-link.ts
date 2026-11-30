export const NEXACTCAD_SCHEME="nexactcad:" as const;
export const NEXACTCAD_MAX_URI_LENGTH=1024;
export const NEXACTCAD_DEEP_LINK_ACTIONS=["open-project","open-file","open-version","open-technical-item","open-review","open-decision"] as const;
export type NexactCadDeepLinkAction=(typeof NEXACTCAD_DEEP_LINK_ACTIONS)[number];
export type NexactCadDeepLinkIntent={action:NexactCadDeepLinkAction;projectId:string;fileId?:string;versionId?:string;technicalItemId?:string;reviewId?:string;decisionId?:string};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ACTIONS=new Set<string>(NEXACTCAD_DEEP_LINK_ACTIONS);
const expectedSegments:Record<NexactCadDeepLinkAction,number>={"open-project":1,"open-file":2,"open-version":3,"open-technical-item":2,"open-review":2,"open-decision":2};

export function parseNexactCadDeepLink(value:string):NexactCadDeepLinkIntent {
  if(!value||value.length>NEXACTCAD_MAX_URI_LENGTH||/[\u0000-\u001f\u007f]/.test(value))throw new Error("INVALID_DEEP_LINK");
  let url:URL;try{url=new URL(value);}catch{throw new Error("INVALID_DEEP_LINK");}
  if(url.protocol!==NEXACTCAD_SCHEME||!ACTIONS.has(url.hostname)||url.username||url.password||url.port||url.search||url.hash||url.pathname.includes("%"))throw new Error("INVALID_DEEP_LINK");
  const action=url.hostname as NexactCadDeepLinkAction,segments=url.pathname.split("/").filter(Boolean);
  if(segments.length!==expectedSegments[action]||segments.some(segment=>!UUID.test(segment)))throw new Error("INVALID_DEEP_LINK");
  const [projectId,resourceId,versionId]=segments;
  if(action==="open-project")return{action,projectId};
  if(action==="open-file")return{action,projectId,fileId:resourceId};
  if(action==="open-version")return{action,projectId,fileId:resourceId,versionId};
  if(action==="open-technical-item")return{action,projectId,technicalItemId:resourceId};
  if(action==="open-review")return{action,projectId,reviewId:resourceId};
  return{action,projectId,decisionId:resourceId};
}

export function buildNexactCadDeepLink(intent:NexactCadDeepLinkIntent):string {
  const segments=[intent.projectId];
  if(intent.action==="open-file")segments.push(intent.fileId??"");
  if(intent.action==="open-version")segments.push(intent.fileId??"",intent.versionId??"");
  if(intent.action==="open-technical-item")segments.push(intent.technicalItemId??"");
  if(intent.action==="open-review")segments.push(intent.reviewId??"");
  if(intent.action==="open-decision")segments.push(intent.decisionId??"");
  const uri=`${NEXACTCAD_SCHEME}//${intent.action}/${segments.join("/")}`;parseNexactCadDeepLink(uri);return uri;
}

export const connectResourcePath=(intent:NexactCadDeepLinkIntent):string=>{
  const project=`/projects/${encodeURIComponent(intent.projectId)}`;
  if(intent.action==="open-project"||intent.action==="open-file"||intent.action==="open-version")return project;
  const key=intent.action==="open-technical-item"?"technicalItem":intent.action==="open-review"?"technicalReview":"technicalDecision";
  const value=intent.technicalItemId??intent.reviewId??intent.decisionId??"";
  return `${project}?${key}=${encodeURIComponent(value)}#project-technical`;
};
export const connectTechnicalCenterPath=(projectId:string)=>`/projects/${encodeURIComponent(projectId)}#project-technical`;
