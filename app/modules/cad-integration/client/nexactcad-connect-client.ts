import type { CadClientConnectionState } from "../domain/cad-integration";
import { parseNexactCadDeepLink,type NexactCadDeepLinkIntent } from "../domain/cad-deep-link.ts";

export interface SecureCredentialStore {
  read(): Promise<string | null>;
  write(token: string): Promise<void>;
  clear(): Promise<void>;
}

export interface ApplicationInstanceStore {
  read(): Promise<string | null>;
  write(instanceId: string): Promise<void>;
}

export interface CadConnectConfiguration {
  apiBaseUrl: string;
  environment: "development" | "preview" | "production";
  applicationVersion: string;
  platform: "windows" | "macos" | "linux";
  timeoutMs?: number;
}

export interface CadWorkspaceOption { id:string;name:string;type:string;status:string;role:string;capabilities:readonly string[] }
export interface CadProjectOption { id:string;workspaceId:string;name:string;code:string|null;status:string;remoteWritesAllowed:boolean }
export interface CadProjectContext { workspaceId:string;projectId:string;projectName:string;projectStatus:string;remoteWritesAllowed:boolean;selectedAt:string }
export interface CadCloudBinding {id:string;localFileIdentity:string;workspaceId:string;projectId:string;cloudFileId:string;baseVersionId:string;baseRevisionId:string;baseChecksumSha256:string;state:CadCloudSyncState}
export type CadCloudSyncState="LOCAL_ONLY"|"SYNCED"|"LOCAL_AHEAD"|"REMOTE_AHEAD"|"CONFLICT"|"SYNCING"|"ERROR";
export interface CadCloudStatus {binding:CadCloudBinding;state:CadCloudSyncState;currentVersionId:string;currentRevisionId:string;currentVersionNumber:number;currentChecksumSha256:string;safeActions:readonly string[]}
export interface CadTechnicalItem {id:string;number:string;type:string;title:string;description:string;priority:string;status:string;assigneeName:string|null;dueAt:string|null;overdue:boolean;resourceType:string;resourceId:string;resourceVersion:number|null;version:number;capabilities:readonly string[]}
export interface CadTechnicalReview {id:string;technicalItemId:string;number:string;title:string;status:string;requestedByName:string;originalFileVersionId:string|null;originalVersionNumber:number|null;currentVersionNumber:number|null;currentCycle:number;dueAt:string|null;capabilities:readonly string[];cycles?:readonly {sequence:number;status:string;summary:string;presentedVersionNumber:number|null}[]}
export interface CadTechnicalDecision {id:string;number:string;decisionType:"approved"|"approved_with_comments"|"rejected";status:string;rationale:string;versionNumber:number|null;decidedByName:string}
export interface CadTechnicalOverview {binding:CadCloudBinding;file:{id:string;name:string;currentVersionId:string|null;currentVersionNumber:number};project:{id:string;name:string;workspaceId:string;status:string};contexts:readonly {id:string;name:string;capabilities:readonly string[]}[];participants:readonly {id:string;displayName:string}[];items:readonly CadTechnicalItem[];reviews:readonly CadTechnicalReview[];decisions:readonly CadTechnicalDecision[];currentDecision:CadTechnicalDecision|null;previousDecisions:readonly CadTechnicalDecision[];summary:{openItems:number;changesRequested:number;reviews:number;currentVersionDecision:string|null};links:{project:string;technical:string};cache:{authoritative:false;ttlSeconds:number;scope:string};stale?:boolean}
export interface CadCollaborator {userId:string;displayName:string;applicationId:"nexactcad.desktop";sourceLabel:"NexactCAD Desktop";status:"ACTIVE_IN_PROJECT";connectedAt:string;lastSeenAt:string;expiresAt:string;fileId:string|null;fileName:string|null;isCurrentUser:boolean}
export interface AtomicDnxStorage {writeTemporary(bytes:Uint8Array,safeName:string):Promise<string>;createBackup(target:string):Promise<string|null>;replaceAtomically(temporary:string,target:string):Promise<void>;removeTemporary(temporary:string):Promise<void>}
export interface CadDeepLinkResolution {intent:NexactCadDeepLinkIntent;mode:"PROJECT"|"CURRENT_FILE"|"HISTORICAL_READ_ONLY";project:{id:string;workspaceId:string;name:string;status:string;remoteWritesAllowed:boolean};file:{id:string;name:string;currentVersionId:string|null;currentRevisionId:string|null;currentVersionNumber:number}|null;version:{id:string;versionNumber:number;revisionId:string;isCurrent:boolean}|null;readOnly:boolean;banner:string|null;minimumClientVersion?:string;links:{connect:string};revalidatedAt:string}
export interface CadDeepLinkDesktopAdapter {
  storage:AtomicDnxStorage;
  findBinding(fileId:string):Promise<CadCloudBinding|null>;
  localIdentityFor(fileId:string):Promise<string>;
  inspectLocal(binding:CadCloudBinding):Promise<{target:string;checksumSha256?:string;changed:boolean}>;
  chooseDestination(file:{id:string;name:string}):Promise<string|null>;
  historicalTarget(file:{id:string;name:string},version:{id:string;versionNumber:number}):Promise<string>;
  trustedOfflineResource(intent:NexactCadDeepLinkIntent):Promise<{target:string;banner:string;readOnly?:boolean}|null>;
  openProject(projectId:string):Promise<void>;
  openFile(target:string,options:{readOnly:boolean;banner:string|null;remoteValidated:boolean}):Promise<void>;
  showConflict(status:CadCloudStatus):Promise<void>;
}
export type CadDeepLinkOpenResult={status:"OPENED"|"CANCELLED"|"CONFLICT"|"OFFLINE_LOCAL";resolution?:CadDeepLinkResolution};
export interface CadOfflinePublishIntent {id:string;bindingId:string;localFileIdentity:string;baseRevisionId:string;idempotencyKey:string;createdAt:string}
export interface CadOfflineIntentStore {list():Promise<readonly CadOfflinePublishIntent[]>;put(intent:CadOfflinePublishIntent):Promise<void>;remove(id:string):Promise<void>}
export interface CadTechnicalCacheStore {read(scope:string):Promise<{value:CadTechnicalOverview;expiresAt:string}|null>;write(scope:string,value:CadTechnicalOverview,expiresAt:string):Promise<void>;clearAll():Promise<void>}
export interface CadTechnicalDraftStore {put(draft:{id:string;userId:string;bindingId:string;kind:"item"|"response";targetId:string|null;body:string;createdAt:string}):Promise<void>;clearAll():Promise<void>}
export const safeDnxDownloadName=(value:string)=>{const name=value.normalize("NFKC").replace(/[\\/\0<>:"|?*\u0000-\u001f]/g,"_").replace(/^\.+/,"").trim().slice(0,180);return name.toLowerCase().endsWith(".dnx")?name:`${name||"document"}.dnx`;};

type Listener=(state:CadClientConnectionState)=>void;
type ApiEnvelope<T>={data:T;meta:{correlationId:string}};
type ApiErrorEnvelope={error?:{code?:string;message?:string}};

export class CadConnectClientError extends Error {
  readonly code:string;readonly status:number;
  constructor(code:string,message:string,status:number){super(message);this.name="CadConnectClientError";this.code=code;this.status=status;}
}

export class NexactCadConnectClient {
  private state:CadClientConnectionState="DISCONNECTED";
  private cachedContext:CadProjectContext|null=null;
  private readonly listeners=new Set<Listener>();
  private readonly timeoutMs:number;
  private readonly configuration:CadConnectConfiguration;
  private readonly credentials:SecureCredentialStore;
  private readonly instances:ApplicationInstanceStore;
  private readonly fetcher:typeof fetch;
  private readonly technicalCache?:CadTechnicalCacheStore;
  private readonly technicalDrafts?:CadTechnicalDraftStore;
  private activeUserId:string|null=null;
  private presenceTimer:ReturnType<typeof setInterval>|null=null;
  private deepLinkQueue:Promise<void>=Promise.resolve();

  constructor(
    configuration:CadConnectConfiguration,
    credentials:SecureCredentialStore,
    instances:ApplicationInstanceStore,
    fetcher:typeof fetch=fetch,
    technicalCache?:CadTechnicalCacheStore,
    technicalDrafts?:CadTechnicalDraftStore,
  ) {
    this.configuration=configuration;this.credentials=credentials;this.instances=instances;this.fetcher=fetcher;this.technicalCache=technicalCache;this.technicalDrafts=technicalDrafts;
    const url=new URL(configuration.apiBaseUrl);
    if(configuration.environment!=="development"&&url.protocol!=="https:")throw new Error("NEXACT Connect requires HTTPS outside development");
    if(configuration.environment==="production"&&["localhost","127.0.0.1"].includes(url.hostname))throw new Error("Production cannot target a development endpoint");
    this.timeoutMs=Math.min(Math.max(configuration.timeoutMs??8_000,1_000),30_000);
  }

  currentState(){return this.state;}
  currentProjectContext(){return this.cachedContext;}
  subscribe(listener:Listener){this.listeners.add(listener);listener(this.state);return()=>{this.listeners.delete(listener);};}

  async connect(nexactIdAccessToken:string):Promise<void>{
    this.transition("CONNECTING");
    const applicationInstanceId=await this.applicationInstanceId();
    try {
      const result=await this.request<{accessToken:string;session:{userId:string}}>("/api/v1/cad/session",{
        method:"POST",
        authorization:`Bearer ${nexactIdAccessToken}`,
        body:{client:{applicationVersion:this.configuration.applicationVersion,platform:this.configuration.platform,applicationInstanceId,requestedCapabilities:["projectContext","cloudSync","technicalContext","activity","deepLinks"]}},
      });
      if(this.activeUserId&&this.activeUserId!==result.session.userId){await this.technicalCache?.clearAll();await this.technicalDrafts?.clearAll();}this.activeUserId=result.session.userId;
      await this.credentials.write(result.accessToken);
      this.transition("CONNECTED");
    } catch(error) {
      this.transition(error instanceof CadConnectClientError&&[401,403,426].includes(error.status)?"AUTH_REQUIRED":"OFFLINE");
      throw error;
    }
  }

  async restore():Promise<void>{
    const token=await this.credentials.read();
    if(!token){this.transition("AUTH_REQUIRED");return;}
    this.transition("CONNECTING");
    try {const result=await this.request<{session:{userId:string}}>("/api/v1/cad/session",{method:"GET",sessionToken:token,retry:true}),userId=result.session?.userId??null;if(this.activeUserId&&userId&&this.activeUserId!==userId){await this.technicalCache?.clearAll();await this.technicalDrafts?.clearAll();}this.activeUserId=userId??this.activeUserId;this.transition("CONNECTED");}
    catch(error){if(error instanceof CadConnectClientError&&[401,403].includes(error.status))await this.invalidateRemoteSession();else this.transition("OFFLINE");}
  }

  async workspaces():Promise<readonly CadWorkspaceOption[]>{const result=await this.protectedRequest<{workspaces:CadWorkspaceOption[]}>("/api/v1/cad/workspaces");return result.workspaces;}
  async projects(workspaceId:string):Promise<readonly CadProjectOption[]>{const result=await this.protectedRequest<{projects:CadProjectOption[]}>(`/api/v1/cad/projects?workspaceId=${encodeURIComponent(workspaceId)}`);return result.projects;}
  async selectProject(projectId:string):Promise<CadProjectContext>{await this.stopPresence(false);const result=await this.protectedRequest<{context:CadProjectContext}>("/api/v1/cad/project-context",{method:"PUT",body:{projectId}});this.cachedContext=result.context;return result.context;}
  async projectContext():Promise<CadProjectContext|null>{const result=await this.protectedRequest<{context:CadProjectContext|null}>("/api/v1/cad/project-context");this.cachedContext=result.context;return result.context;}
  async associateDnx(localFileIdentity:string,file:File,idempotencyKey:string){const form=new FormData();form.set("localFileIdentity",localFileIdentity);form.set("file",file);return this.protectedRequest<{binding:CadCloudBinding;replayed:boolean}>("/api/v1/cad/cloud/bindings",{method:"POST",formData:form,idempotencyKey});}
  importCloudDnx(localFileIdentity:string,cloudFileId:string,idempotencyKey:string){return this.protectedRequest<{binding:CadCloudBinding;replayed:boolean}>("/api/v1/cad/cloud/bindings/import",{method:"POST",body:{localFileIdentity,cloudFileId},idempotencyKey});}
  async cloudStatus(bindingId:string,localChecksumSha256?:string,localChanged?:boolean){const query=new URLSearchParams();if(localChecksumSha256)query.set("localChecksumSha256",localChecksumSha256);if(localChanged!==undefined)query.set("localChanged",String(localChanged));return this.protectedRequest<CadCloudStatus>(`/api/v1/cad/cloud/bindings/${encodeURIComponent(bindingId)}?${query}`);}
  async publishDnx(binding:CadCloudBinding,file:File,idempotencyKey:string,options:{expectedRevision?:string;comment?:string;confirmRemoteOverride?:boolean}={}){const form=new FormData();form.set("file",file);form.set("baseRevisionId",binding.baseRevisionId);form.set("expectedRevision",options.expectedRevision??binding.baseRevisionId);if(options.comment)form.set("comment",options.comment);if(options.confirmRemoteOverride)form.set("confirmRemoteOverride","true");return this.protectedRequest<{binding:CadCloudBinding;replayed:boolean}>(`/api/v1/cad/cloud/bindings/${encodeURIComponent(binding.id)}/publish`,{method:"POST",formData:form,idempotencyKey});}
  async cloudHistory(bindingId:string){return this.protectedRequest<{items:readonly Record<string,unknown>[]}>(`/api/v1/cad/cloud/bindings/${encodeURIComponent(bindingId)}/history`);}
  async queueOfflinePublish(store:CadOfflineIntentStore,binding:CadCloudBinding){const intent:CadOfflinePublishIntent={id:crypto.randomUUID(),bindingId:binding.id,localFileIdentity:binding.localFileIdentity,baseRevisionId:binding.baseRevisionId,idempotencyKey:crypto.randomUUID(),createdAt:new Date().toISOString()};await store.put(intent);return intent;}
  async resumeOfflinePublish(store:CadOfflineIntentStore,intent:CadOfflinePublishIntent,file:File){const checksumSha256=await sha256(new Uint8Array(await file.arrayBuffer())),status=await this.cloudStatus(intent.bindingId,checksumSha256);if(status.state==="REMOTE_AHEAD"||status.state==="CONFLICT")return{published:false,status};const result=await this.publishDnx({...status.binding,baseRevisionId:intent.baseRevisionId},file,intent.idempotencyKey,{expectedRevision:status.currentRevisionId});await store.remove(intent.id);return{published:true,status,result};}
  async downloadDnx(bindingId:string,storage:AtomicDnxStorage,target:string,versionId?:string){const token=await this.credentials.read();if(!token)throw new CadConnectClientError("AUTH_REQUIRED","Entre novamente no NEXACT ID.",401);const path=`/api/v1/cad/cloud/bindings/${encodeURIComponent(bindingId)}/content${versionId?`?versionId=${encodeURIComponent(versionId)}`:""}`,response=await this.fetcher(new URL(path,this.configuration.apiBaseUrl),{headers:{authorization:`NexactSession ${token}`}});if(!response.ok){if(response.status===401)await this.invalidateRemoteSession();throw new CadConnectClientError(response.status===401?"AUTH_REQUIRED":"DOWNLOAD_FAILED",response.status===401?"Entre novamente no NEXACT ID.":"Não foi possível baixar o DNX.",response.status);}const expected=response.headers.get("x-nexact-checksum-sha256"),bytes=new Uint8Array(await response.arrayBuffer()),actual=await sha256(bytes);if(!expected||actual!==expected){throw new CadConnectClientError("CHECKSUM_MISMATCH","O arquivo baixado falhou na verificação de integridade.",409);}const disposition=response.headers.get("content-disposition")??"",encoded=/filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1],safeName=safeDnxDownloadName(encoded?decodeURIComponent(encoded):"document.dnx"),temporary=await storage.writeTemporary(bytes,safeName);try{await storage.createBackup(target);await storage.replaceAtomically(temporary,target);}catch(error){await storage.removeTemporary(temporary).catch(()=>undefined);throw error;}return{checksumSha256:actual,safeName};}
  async technicalOverview(bindingId:string){const scope=this.activeUserId?`${this.activeUserId}:${bindingId}`:null;try{const result=await this.protectedRequest<CadTechnicalOverview>(`/api/v1/cad/technical/overview?bindingId=${encodeURIComponent(bindingId)}`);if(scope)await this.technicalCache?.write(scope,result,new Date(Date.now()+result.cache.ttlSeconds*1_000).toISOString());return result;}catch(error){if(error instanceof CadConnectClientError&&[401,403,404].includes(error.status)){await this.technicalCache?.clearAll();throw error;}const cached=scope?await this.technicalCache?.read(scope):null;if(cached&&Date.parse(cached.expiresAt)>Date.now())return{...cached.value,stale:true};throw error;}}
  createTechnicalItem(bindingId:string,input:{technicalContextId:string;type:"comment"|"issue"|"request";title:string;description:string;priority:"low"|"normal"|"high"|"critical";assigneeId?:string|null;dueAt?:string|null;reference:"file"|"current_version"},idempotencyKey:string){return this.protectedRequest<{item:CadTechnicalItem}>("/api/v1/cad/technical/items",{method:"POST",body:{bindingId,...input},idempotencyKey});}
  technicalItem(bindingId:string,itemId:string){return this.protectedRequest<{item:CadTechnicalItem;links:{connect:string}}>(`/api/v1/cad/technical/items/${encodeURIComponent(itemId)}?bindingId=${encodeURIComponent(bindingId)}`);}
  respondTechnicalItem(bindingId:string,itemId:string,input:{body:string;mentionUserIds?:string[];attachmentFileIds?:string[];expectedItemVersion:number;presentCurrentVersion?:boolean},idempotencyKey:string){return this.protectedRequest<{response:Record<string,unknown>}>(`/api/v1/cad/technical/items/${encodeURIComponent(itemId)}/responses`,{method:"POST",body:{bindingId,...input},idempotencyKey});}
  transitionTechnicalItem(bindingId:string,itemId:string,input:{status:string;reason?:string;expectedVersion:number}){return this.protectedRequest<{item:CadTechnicalItem}>(`/api/v1/cad/technical/items/${encodeURIComponent(itemId)}/transition`,{method:"POST",body:{bindingId,...input}});}
  technicalReview(bindingId:string,reviewId:string){return this.protectedRequest<{review:CadTechnicalReview;decisions:CadTechnicalDecision[];currentVersionNumber:number;links:{connect:string}}>(`/api/v1/cad/technical/reviews/${encodeURIComponent(reviewId)}?bindingId=${encodeURIComponent(bindingId)}`);}
  respondTechnicalReview(bindingId:string,reviewId:string,input:{body:string;mentionUserIds?:string[];attachmentFileIds?:string[];expectedItemVersion:number},idempotencyKey:string){return this.protectedRequest<{response:Record<string,unknown>}>(`/api/v1/cad/technical/reviews/${encodeURIComponent(reviewId)}/respond`,{method:"POST",body:{bindingId,...input},idempotencyKey});}
  technicalDecision(bindingId:string,decisionId:string){return this.protectedRequest<{decision:CadTechnicalDecision;currentVersionNumber:number;issuanceAvailableInCad:false;links:{connect:string}}>(`/api/v1/cad/technical/decisions/${encodeURIComponent(decisionId)}?bindingId=${encodeURIComponent(bindingId)}`);}
  searchTechnical(bindingId:string,q:string){return this.protectedRequest<{items:readonly Record<string,unknown>[]}>(`/api/v1/cad/technical/search?bindingId=${encodeURIComponent(bindingId)}&q=${encodeURIComponent(q)}`);}
  async saveTechnicalDraft(bindingId:string,kind:"item"|"response",targetId:string|null,body:string){if(!this.activeUserId)throw new CadConnectClientError("AUTH_REQUIRED","Entre novamente no NEXACT ID.",401);const draft={id:crypto.randomUUID(),userId:this.activeUserId,bindingId,kind,targetId,body,createdAt:new Date().toISOString()};await this.technicalDrafts?.put(draft);return draft;}
  async heartbeat(bindingId?:string){return this.protectedRequest<{presence:{status:"ACTIVE_IN_PROJECT";expiresAt:string;recommendedHeartbeatSeconds:number}}>("/api/v1/cad/collaboration/presence",{method:"PUT",body:{...(bindingId?{bindingId}:{}),status:"ACTIVE_IN_PROJECT"}});}
  async collaborators(bindingId?:string){const query=bindingId?`?bindingId=${encodeURIComponent(bindingId)}`:"";return this.protectedRequest<{collaborators:readonly CadCollaborator[];count:number;productivityInference:false}>(`/api/v1/cad/collaboration/presence${query}`);}
  async startPresence(bindingId?:string){await this.stopPresence(false);await this.heartbeat(bindingId);this.presenceTimer=setInterval(()=>{if(this.state==="CONNECTED")void this.heartbeat(bindingId).catch(()=>{if(this.state!=="AUTH_REQUIRED")this.markOffline();});},30_000);}
  async stopPresence(notifyServer=true){if(this.presenceTimer){clearInterval(this.presenceTimer);this.presenceTimer=null;}if(notifyServer&&this.state==="CONNECTED")await this.protectedRequest("/api/v1/cad/collaboration/presence",{method:"DELETE"}).catch(()=>undefined);}
  publishCadEvent(eventType:"cad.project.opened"|"cad.file.opened"|"cad.file.synced"|"cad.sync.conflict.detected",input:{bindingId?:string;metadata?:Readonly<Record<string,string|number|boolean|null>>},idempotencyKey:string){return this.protectedRequest<{event:{id:string;classification:"EPHEMERAL"|"OPERATIONAL";replayed:boolean}}>("/api/v1/cad/collaboration/events",{method:"POST",body:{eventType,...input},idempotencyKey});}
  resolveDeepLink(uri:string){parseNexactCadDeepLink(uri);return this.protectedRequest<{resolution:CadDeepLinkResolution}>("/api/v1/cad/deep-links/resolve",{method:"POST",body:{uri}});}
  handleDeepLink(uri:string,adapter:CadDeepLinkDesktopAdapter):Promise<CadDeepLinkOpenResult>{const task=this.deepLinkQueue.then(()=>this.openDeepLink(uri,adapter));this.deepLinkQueue=task.then(()=>undefined,()=>undefined);return task;}

  private async openDeepLink(uri:string,adapter:CadDeepLinkDesktopAdapter):Promise<CadDeepLinkOpenResult>{
    const intent=parseNexactCadDeepLink(uri);
    if(this.state==="OFFLINE"){const local=await adapter.trustedOfflineResource(intent);if(!local)throw new CadConnectClientError("OFFLINE_CONTEXT_UNVERIFIED","O recurso remoto não pode ser validado offline.",409);await adapter.openFile(local.target,{readOnly:Boolean(local.readOnly)||intent.action==="open-version",banner:local.banner,remoteValidated:false});return{status:"OFFLINE_LOCAL"};}
    const {resolution}=await this.resolveDeepLink(uri);await this.selectProject(resolution.project.id);void this.publishCadEvent("cad.project.opened",{},crypto.randomUUID()).catch(()=>undefined);
    if(resolution.mode==="PROJECT"){await adapter.openProject(resolution.project.id);return{status:"OPENED",resolution};}
    const file=resolution.file;if(!file)throw new CadConnectClientError("CAD_RESOURCE_UNAVAILABLE","O recurso CAD não está disponível.",409);
    let binding=await adapter.findBinding(file.id);
    if(resolution.mode==="HISTORICAL_READ_ONLY"){
      binding??=(await this.importCloudDnx(await adapter.localIdentityFor(file.id),file.id,crypto.randomUUID())).binding;
      const target=await adapter.historicalTarget(file,resolution.version!);await this.downloadDnx(binding.id,adapter.storage,target,resolution.version!.id);await adapter.openFile(target,{readOnly:true,banner:resolution.banner,remoteValidated:true});void this.publishCadEvent("cad.file.opened",{bindingId:binding.id},crypto.randomUUID()).catch(()=>undefined);return{status:"OPENED",resolution};
    }
    if(binding){const local=await adapter.inspectLocal(binding),status=await this.cloudStatus(binding.id,local.checksumSha256,local.changed);if(status.state==="CONFLICT"||status.state==="REMOTE_AHEAD"){await adapter.showConflict(status);return{status:"CONFLICT",resolution};}await adapter.openFile(local.target,{readOnly:resolution.readOnly,banner:status.state==="LOCAL_AHEAD"?"Alterações locais preservadas; nenhuma versão remota foi sobrescrita.":resolution.banner,remoteValidated:true});void this.publishCadEvent("cad.file.opened",{bindingId:binding.id},crypto.randomUUID()).catch(()=>undefined);return{status:"OPENED",resolution};}
    const target=await adapter.chooseDestination(file);if(!target)return{status:"CANCELLED",resolution};binding=(await this.importCloudDnx(await adapter.localIdentityFor(file.id),file.id,crypto.randomUUID())).binding;await this.downloadDnx(binding.id,adapter.storage,target);await adapter.openFile(target,{readOnly:resolution.readOnly,banner:resolution.banner,remoteValidated:true});void this.publishCadEvent("cad.file.opened",{bindingId:binding.id},crypto.randomUUID()).catch(()=>undefined);return{status:"OPENED",resolution};
  }

  async logout():Promise<void>{
    const token=await this.credentials.read();
    try {await this.stopPresence(true);if(token)await this.request("/api/v1/cad/session",{method:"DELETE",sessionToken:token});}finally{await this.credentials.clear();await this.technicalCache?.clearAll();await this.technicalDrafts?.clearAll();this.activeUserId=null;this.transition("AUTH_REQUIRED");}
  }

  markOffline(){if(this.presenceTimer){clearInterval(this.presenceTimer);this.presenceTimer=null;}this.transition("OFFLINE");}

  private async protectedRequest<T>(path:string,options:RequestOptions={method:"GET",retry:true}):Promise<T>{
    const token=await this.credentials.read();
    if(!token){this.transition("AUTH_REQUIRED");throw new CadConnectClientError("AUTH_REQUIRED","Entre novamente no NEXACT ID.",401);}
    try {const result=await this.request<T>(path,{...options,sessionToken:token,retry:options.method===undefined||options.method==="GET"});this.transition("CONNECTED");return result;}
    catch(error){if(error instanceof CadConnectClientError&&error.status===401)await this.invalidateRemoteSession();else this.transition("DEGRADED");throw error;}
  }

  private async invalidateRemoteSession(){if(this.presenceTimer){clearInterval(this.presenceTimer);this.presenceTimer=null;}this.cachedContext=null;await this.credentials.clear().catch(()=>undefined);await this.technicalCache?.clearAll().catch(()=>undefined);this.transition("AUTH_REQUIRED");}

  private async request<T>(path:string,options:RequestOptions):Promise<T>{
    const attempts=options.retry&&(!options.method||options.method==="GET")?3:1;
    let lastError:unknown;
    for(let attempt=0;attempt<attempts;attempt+=1){
      const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),this.timeoutMs);
      try {
        const response=await this.fetcher(new URL(path,this.configuration.apiBaseUrl),{method:options.method??"GET",signal:controller.signal,headers:{accept:"application/json",...(!options.formData?{"content-type":"application/json"}:{}),"x-correlation-id":crypto.randomUUID(),...(options.idempotencyKey?{"idempotency-key":options.idempotencyKey}:{}),...(options.authorization?{authorization:options.authorization}:{}),...(options.sessionToken?{authorization:`NexactSession ${options.sessionToken}`}:{})},...(options.formData?{body:options.formData}:options.body?{body:JSON.stringify(options.body)}:{})});
        const payload=await response.json().catch(()=>({})) as ApiEnvelope<T>&ApiErrorEnvelope;
        if(!response.ok)throw new CadConnectClientError(payload.error?.code??"CONNECT_REQUEST_FAILED",this.safeMessage(payload.error?.message),response.status);
        return payload.data;
      } catch(error) {
        lastError=error;
        if(error instanceof CadConnectClientError&&error.status<500)throw error;
        if(attempt+1<attempts)await new Promise(resolve=>setTimeout(resolve,[250,750][attempt]));
      } finally {clearTimeout(timeout);}
    }
    throw lastError instanceof Error?lastError:new CadConnectClientError("CONNECT_UNAVAILABLE","NEXACT Connect indisponível.",0);
  }

  private async applicationInstanceId(){const stored=await this.instances.read();if(stored)return stored;const created=crypto.randomUUID();await this.instances.write(created);return created;}
  private safeMessage(message:unknown){return typeof message==="string"&&message.length<=240?message:"Não foi possível concluir a operação.";}
  private transition(next:CadClientConnectionState){if(this.state===next)return;this.state=next;for(const listener of this.listeners)listener(next);}
}

interface RequestOptions {method?:"GET"|"POST"|"PUT"|"DELETE";body?:Readonly<Record<string,unknown>>;formData?:FormData;idempotencyKey?:string;authorization?:string;sessionToken?:string;retry?:boolean}
async function sha256(bytes:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",Uint8Array.from(bytes)))).map(byte=>byte.toString(16).padStart(2,"0")).join("");}
