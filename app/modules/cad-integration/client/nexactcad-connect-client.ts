import type { CadClientConnectionState } from "../domain/cad-integration";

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

  constructor(
    configuration:CadConnectConfiguration,
    credentials:SecureCredentialStore,
    instances:ApplicationInstanceStore,
    fetcher:typeof fetch=fetch,
  ) {
    this.configuration=configuration;this.credentials=credentials;this.instances=instances;this.fetcher=fetcher;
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
      const result=await this.request<{accessToken:string}>("/api/v1/cad/session",{
        method:"POST",
        authorization:`Bearer ${nexactIdAccessToken}`,
        body:{client:{applicationVersion:this.configuration.applicationVersion,platform:this.configuration.platform,applicationInstanceId,requestedCapabilities:["projectContext"]}},
      });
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
    try {await this.request("/api/v1/cad/connectivity",{method:"GET",sessionToken:token,retry:true});this.transition("CONNECTED");}
    catch(error){this.transition(error instanceof CadConnectClientError&&[401,403].includes(error.status)?"AUTH_REQUIRED":"OFFLINE");}
  }

  async workspaces():Promise<readonly CadWorkspaceOption[]>{const result=await this.protectedRequest<{workspaces:CadWorkspaceOption[]}>("/api/v1/cad/workspaces");return result.workspaces;}
  async projects(workspaceId:string):Promise<readonly CadProjectOption[]>{const result=await this.protectedRequest<{projects:CadProjectOption[]}>(`/api/v1/cad/projects?workspaceId=${encodeURIComponent(workspaceId)}`);return result.projects;}
  async selectProject(projectId:string):Promise<CadProjectContext>{const result=await this.protectedRequest<{context:CadProjectContext}>("/api/v1/cad/project-context",{method:"PUT",body:{projectId}});this.cachedContext=result.context;return result.context;}
  async projectContext():Promise<CadProjectContext|null>{const result=await this.protectedRequest<{context:CadProjectContext|null}>("/api/v1/cad/project-context");this.cachedContext=result.context;return result.context;}

  async logout():Promise<void>{
    const token=await this.credentials.read();
    try {if(token)await this.request("/api/v1/cad/session",{method:"DELETE",sessionToken:token});}finally{await this.credentials.clear();this.transition("AUTH_REQUIRED");}
  }

  markOffline(){this.transition("OFFLINE");}

  private async protectedRequest<T>(path:string,options:RequestOptions={method:"GET",retry:true}):Promise<T>{
    const token=await this.credentials.read();
    if(!token){this.transition("AUTH_REQUIRED");throw new CadConnectClientError("AUTH_REQUIRED","Entre novamente no NEXACT ID.",401);}
    try {const result=await this.request<T>(path,{...options,sessionToken:token,retry:options.method===undefined||options.method==="GET"});this.transition("CONNECTED");return result;}
    catch(error){this.transition(error instanceof CadConnectClientError&&error.status===401?"AUTH_REQUIRED":"DEGRADED");throw error;}
  }

  private async request<T>(path:string,options:RequestOptions):Promise<T>{
    const attempts=options.retry&&(!options.method||options.method==="GET")?3:1;
    let lastError:unknown;
    for(let attempt=0;attempt<attempts;attempt+=1){
      const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),this.timeoutMs);
      try {
        const response=await this.fetcher(new URL(path,this.configuration.apiBaseUrl),{method:options.method??"GET",signal:controller.signal,headers:{accept:"application/json","content-type":"application/json","x-correlation-id":crypto.randomUUID(),...(options.authorization?{authorization:options.authorization}:{}),...(options.sessionToken?{authorization:`NexactSession ${options.sessionToken}`}:{})},...(options.body?{body:JSON.stringify(options.body)}:{})});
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

interface RequestOptions {method?:"GET"|"POST"|"PUT"|"DELETE";body?:Readonly<Record<string,unknown>>;authorization?:string;sessionToken?:string;retry?:boolean}
