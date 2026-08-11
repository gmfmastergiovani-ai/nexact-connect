"use client";

import {
  Copy,
  Download,
  File,
  Folder,
  FolderInput,
  FolderPlus,
  Grid2X2,
  HardDrive,
  History as HistoryIcon,
  List,
  Pencil,
  RotateCcw,
  Search,
  Share2,
  Tags,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, api } from "@/app/lib/client-api";

type Metadata = { tags?: string[]; discipline?: string; description?: string; classification?: string };
type Space = { id: string; name: string; quotaBytes: number; usedBytes: number };
type FolderItem = { id: string; parentFolderId: string | null; name: string; description: string | null; metadata: Metadata; version: number };
type FileItem = { id: string; folderId: string | null; displayName: string; mimeType: string; extension: string; sizeBytes: number; metadata: Metadata; version: number; currentVersionId:string|null; currentRevisionId:string|null; contentVersionNumber:number; updatedAt: string };
type VersionItem = { id:string;revisionId:string;versionNumber:number;sizeBytes:number;mimeType:string;origin:string;comment:string|null;reason:string;createdByName:string;createdAt:string;isCurrent:boolean };
type VersionPage = { items:VersionItem[];nextCursor:string|null;currentVersionId:string|null;currentRevisionId:string|null };
type Catalog = { data: { space: Space; breadcrumb: FolderItem[]; folders: FolderItem[]; files: FileItem[]; page: { fileCursor: string | null } } };
type MoveTarget = { kind: "file" | "folder"; id: string; name: string; version: number };
type EditorState = { kind: "create" } | { kind: "rename" | "tags"; itemKind: "file" | "folder"; item: FileItem | FolderItem } | { kind: "copy"; item: FileItem };
type ShareTarget = { resourceType:"file"|"folder"; id:string; name:string };
type AccessGrant = { id:string;principalType:"user"|"group";principalId:string;principalName:string;role:"viewer"|"contributor"|"editor"|"manager";effect:"allow"|"deny";inherit:boolean;source:string;status:"active"|"expired"|"revoked";expiresAt:string|null;grantedByName:string };
type SharedItem = { grantId:string;resourceType:"file"|"folder";resourceId:string;resourceName:string;role:string;principalName:string;ownerName:string;expiresAt:string|null };

const bytes = (value: number) => value < 1024 ? `${value} B` : value < 1024 ** 2 ? `${(value / 1024).toFixed(1)} KB` : value < 1024 ** 3 ? `${(value / 1024 ** 2).toFixed(1)} MB` : `${(value / 1024 ** 3).toFixed(1)} GB`;

export function CloudPage() {
  const [catalog, setCatalog] = useState<Catalog["data"] | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [trash, setTrash] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updatedAt");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<MoveTarget | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [selected, setSelected] = useState<{ file: FileItem; versions: VersionItem[]; nextCursor:string|null; currentRevisionId:string|null } | null>(null);
  const [versionTarget, setVersionTarget] = useState<FileItem | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<VersionItem | null>(null);
  const [conflict, setConflict] = useState<{currentRevisionId?:string;contentVersionNumber?:number}|null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [access, setAccess] = useState<{ ownerUserId:string; grants:AccessGrant[] } | null>(null);
  const [sharedView, setSharedView] = useState<"with_me"|"by_me"|null>(null);
  const [sharedItems, setSharedItems] = useState<SharedItem[]>([]);
  const [sharedByIds, setSharedByIds] = useState<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ folderId: folderId ?? "", sort, direction });
    if (trash) params.set("trash", "true");
    if (query.trim()) params.set("q", query.trim());
    try {
      const response = await api<Catalog>(`/api/v1/cloud/files?${params}`);
      setCatalog(response.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível carregar o catálogo.");
    } finally {
      setLoading(false);
    }
  }, [direction, folderId, query, sort, trash]);

  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);

  useEffect(() => { void api<{data:{items:SharedItem[]}}>("/api/v1/cloud/shared?direction=by_me").then(response => setSharedByIds(new Set(response.data.items.map(item => item.resourceId)))).catch(() => undefined); }, [catalog]);

  async function loadShared(direction:"with_me"|"by_me") {
    setBusy(true);setError(null);
    try{const response=await api<{data:{items:SharedItem[]}}>(`/api/v1/cloud/shared?direction=${direction}`);setSharedItems(response.data.items);setSharedView(direction);}
    catch(cause){setError(cause instanceof Error?cause.message:"Não foi possível carregar os compartilhamentos.");}
    finally{setBusy(false);}
  }

  async function openAccess(target:ShareTarget){
    setBusy(true);setError(null);
    try{const response=await api<{data:{ownerUserId:string;grants:AccessGrant[]}}>(`/api/v1/cloud/access?resourceType=${target.resourceType}&resourceId=${target.id}`);setAccess(response.data);setShareTarget(target);}
    catch(cause){setError(cause instanceof Error?cause.message:"Não foi possível consultar os acessos.");}
    finally{setBusy(false);}
  }

  async function grantAccess(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!shareTarget)return;const form=new FormData(event.currentTarget),principalType=String(form.get("principalType")) as "user"|"group",lookup=String(form.get("principal")??"").trim();
    await run(async()=>{let principalId="";if(principalType==="user"){const users=await api<{data:{users:Array<{id:string;email:string}>}}>(`/api/v1/users?query=${encodeURIComponent(lookup)}`);principalId=users.data.users.find(user=>user.email.toLowerCase()===lookup.toLowerCase())?.id??"";}else{const groups=await api<{data:{groups:Array<{id:string;name:string}>}}>("/api/v1/groups");principalId=groups.data.groups.find(group=>group.name.toLowerCase()===lookup.toLowerCase())?.id??"";}if(!principalId)throw new Error(principalType==="user"?"Usuário não encontrado.":"Grupo não encontrado ou você não participa dele.");const expires=String(form.get("expiresAt")??"");await api("/api/v1/cloud/access",{method:"POST",body:JSON.stringify({resourceType:shareTarget.resourceType,resourceId:shareTarget.id,principalType,principalId,role:String(form.get("role")),effect:String(form.get("effect")),inherit:form.get("inherit")==="on",expiresAt:expires?new Date(expires).toISOString():null})});const refreshed=await api<{data:{ownerUserId:string;grants:AccessGrant[]}}>(`/api/v1/cloud/access?resourceType=${shareTarget.resourceType}&resourceId=${shareTarget.id}`);setAccess(refreshed.data);},"Acesso concedido com segurança.");
  }

  async function changeGrant(grant:AccessGrant, role:string){await run(async()=>{await api(`/api/v1/cloud/access/grants/${grant.id}`,{method:"PATCH",body:JSON.stringify({role})});if(shareTarget){const refreshed=await api<{data:{ownerUserId:string;grants:AccessGrant[]}}>(`/api/v1/cloud/access?resourceType=${shareTarget.resourceType}&resourceId=${shareTarget.id}`);setAccess(refreshed.data);}},"Permissão atualizada.");}
  async function revokeGrant(grant:AccessGrant){await run(async()=>{await api(`/api/v1/cloud/access/grants/${grant.id}`,{method:"DELETE"});if(shareTarget){const refreshed=await api<{data:{ownerUserId:string;grants:AccessGrant[]}}>(`/api/v1/cloud/access?resourceType=${shareTarget.resourceType}&resourceId=${shareTarget.id}`);setAccess(refreshed.data);}},"Acesso revogado imediatamente.");}

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir a operação.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: globalThis.File) {
    await run(async () => {
      const form = new FormData();
      form.set("file", file);
      if (folderId) form.set("folderId", folderId);
      await api("/api/v1/cloud/files", { method: "POST", headers: { "idempotency-key": crypto.randomUUID() }, body: form });
    }, "Arquivo enviado com sucesso.");
    if (input.current) input.current.value = "";
  }

  async function changeState(kind: "file" | "folder", item: FileItem | FolderItem, action: "trash" | "restore") {
    await run(async () => { await api(`/api/v1/cloud/${kind === "file" ? "files" : "folders"}/${item.id}`, { method: "PATCH", body: JSON.stringify({ action, expectedVersion: item.version }) }); }, action === "trash" ? "Item enviado para a lixeira." : "Item restaurado.");
  }

  async function moveItem(target: MoveTarget, targetFolderId: string | null) {
    const path = target.kind === "file" ? "files" : "folders";
    const body = target.kind === "file" ? { folderId: targetFolderId, expectedVersion: target.version } : { parentFolderId: targetFolderId, expectedVersion: target.version };
    await run(async () => { await api(`/api/v1/cloud/${path}/${target.id}`, { method: "PATCH", body: JSON.stringify(body) }); setMoveTarget(null); }, "Item movido.");
  }

  async function move(targetFolderId: string | null) {
    if (moveTarget) await moveItem(moveTarget, targetFolderId);
  }

  async function submitEditor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const form = new FormData(event.currentTarget), value = String(form.get("value") ?? "").trim(), description = String(form.get("description") ?? "").trim();
    if (!value) return;
    if (editor.kind === "create") await run(async () => { await api("/api/v1/cloud/folders", { method: "POST", body: JSON.stringify({ name: value, description: description || undefined, parentFolderId: folderId }) }); setEditor(null); }, "Pasta criada com sucesso.");
    else if (editor.kind === "rename") await run(async () => { await api(`/api/v1/cloud/${editor.itemKind === "file" ? "files" : "folders"}/${editor.item.id}`, { method: "PATCH", body: JSON.stringify({ name: value, expectedVersion: editor.item.version }) }); setEditor(null); }, "Item renomeado.");
    else if (editor.kind === "tags") await run(async () => { await api(`/api/v1/cloud/${editor.itemKind === "file" ? "files" : "folders"}/${editor.item.id}`, { method: "PATCH", body: JSON.stringify({ metadata: { ...editor.item.metadata, tags: value.split(",").map(tag => tag.trim()).filter(Boolean) }, expectedVersion: editor.item.version }) }); setEditor(null); }, "Metadados atualizados.");
    else if (editor.kind === "copy") await run(async () => { await api(`/api/v1/cloud/files/${editor.item.id}/copy`, { method: "POST", body: JSON.stringify({ folderId, name: value }) }); setEditor(null); }, "Cópia lógica criada sem duplicar armazenamento.");
  }

  async function showVersions(file: FileItem) {
    try {
      const response = await api<{ data:VersionPage }>(`/api/v1/cloud/files/${file.id}/versions?limit=10`);
      setSelected({ file, versions: response.data.items, nextCursor:response.data.nextCursor, currentRevisionId:response.data.currentRevisionId });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível consultar as versões."); }
  }

  async function loadMoreVersions(){
    if(!selected?.nextCursor)return;
    try{const response=await api<{data:VersionPage}>(`/api/v1/cloud/files/${selected.file.id}/versions?limit=10&cursor=${encodeURIComponent(selected.nextCursor)}`);setSelected(current=>current?{...current,versions:[...current.versions,...response.data.items],nextCursor:response.data.nextCursor,currentRevisionId:response.data.currentRevisionId}:current);}catch(cause){setError(cause instanceof Error?cause.message:"Não foi possível carregar mais versões.");}
  }

  async function submitVersion(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!versionTarget?.currentRevisionId) return;
    const data=new FormData(event.currentTarget),file=data.get("file");
    if(!(file instanceof globalThis.File)||file.size===0)return;
    setBusy(true);setError(null);setConflict(null);
    try{
      const form = new FormData();
      form.set("file", file);
      form.set("expectedRevision",versionTarget.currentRevisionId!);
      form.set("comment",String(data.get("comment")??""));
      await api(`/api/v1/cloud/files/${versionTarget.id}/versions`, { method: "POST",headers:{"idempotency-key":crypto.randomUUID()}, body: form });
      setNotice("Nova versão enviada.");
      setVersionTarget(null);
      setSelected(null);
      await load();
    }catch(cause){if(cause instanceof ApiClientError&&cause.code==="CLOUD_VERSION_CONFLICT")setConflict({currentRevisionId:String(cause.details?.currentRevisionId??""),contentVersionNumber:Number(cause.details?.contentVersionNumber??0)});else setError(cause instanceof Error?cause.message:"Não foi possível criar a versão.");}
    finally{setBusy(false);}
  }

  async function restoreVersion(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected?.currentRevisionId||!restoreTarget) return;
    const data=new FormData(event.currentTarget);
    setBusy(true);setError(null);setConflict(null);
    try{await api(`/api/v1/cloud/files/${selected.file.id}/versions/${restoreTarget.id}/restore`, { method: "POST", body: JSON.stringify({ expectedRevision:selected.currentRevisionId,comment:String(data.get("comment")??"") }) });setNotice(`Versão ${restoreTarget.versionNumber} restaurada como uma nova versão.`);setRestoreTarget(null);setSelected(null);await load();}
    catch(cause){if(cause instanceof ApiClientError&&cause.code==="CLOUD_VERSION_CONFLICT")setConflict({currentRevisionId:String(cause.details?.currentRevisionId??""),contentVersionNumber:Number(cause.details?.contentVersionNumber??0)});else setError(cause instanceof Error?cause.message:"Não foi possível restaurar a versão.");}
    finally{setBusy(false);}
  }

  function dropped(folder: FolderItem, payload: string) {
    try {
      const target = JSON.parse(payload) as MoveTarget;
      void moveItem(target, folder.id);
    } catch { setError("O item arrastado não pôde ser identificado."); }
  }

  const usage = catalog ? Math.min(100, (catalog.space.usedBytes / catalog.space.quotaBytes) * 100) : 0;
  const items = (catalog?.folders.length ?? 0) + (catalog?.files.length ?? 0);
  const syncLabel = conflict ? "Conflito" : busy ? "Enviando" : loading ? "Baixando" : error ? "Falha" : "Sincronizado";
  const editorTitle = editor?.kind === "create" ? "Criar nova pasta" : editor?.kind === "rename" ? "Renomear item" : editor?.kind === "tags" ? "Editar tags" : "Criar cópia lógica";
  const editorDefault = !editor || editor.kind === "create" ? "" : editor.kind === "copy" ? `Cópia de ${editor.item.displayName}` : editor.kind === "tags" ? editor.item.metadata.tags?.join(", ") ?? "" : "itemKind" in editor && editor.itemKind === "file" ? (editor.item as FileItem).displayName : (editor.item as FolderItem).name;

  return <section className="cloud-page" aria-busy={busy || loading}>
    <header className="cloud-hero">
      <div><span className="eyebrow">NEXACT Cloud</span><h1>Conteúdo organizado, sem acoplamento físico</h1><p>Navegue, classifique e mova arquivos com isolamento por contexto e rastreabilidade.</p></div>
      <div className="cloud-actions"><button className="secondary-button" onClick={() => setEditor({kind:"create"})} disabled={busy || trash}><FolderPlus size={17} />Nova pasta</button><button className="primary-button" disabled={busy || trash} onClick={() => input.current?.click()}><Upload size={17} />{busy ? "Processando…" : "Enviar arquivo"}</button><input ref={input} hidden type="file" aria-label="Selecionar arquivo para envio" onChange={event => event.target.files?.[0] && void upload(event.target.files[0])} /></div>
    </header>

    <div className="cloud-summary"><HardDrive size={20} /><div><strong>{catalog?.space.name ?? "Meu NEXACT Cloud"}</strong><span>{catalog ? `${bytes(catalog.space.usedBytes)} de ${bytes(catalog.space.quotaBytes)}` : "Carregando uso…"}</span></div><div className="quota-track" aria-label={`${Math.round(usage)}% da quota utilizada`}><span style={{ width: `${usage}%` }} /></div></div>

    {error ? <div className="cloud-feedback error" role="alert"><strong>Não foi possível concluir</strong><span>{error}</span><button onClick={() => void load()}>Tentar novamente</button></div> : null}
    {notice ? <div className="cloud-feedback success" role="status"><span>{notice}</span><button aria-label="Fechar aviso" onClick={() => setNotice(null)}>×</button></div> : null}
    {conflict ? <div className="cloud-feedback conflict" role="alert"><strong>Este arquivo foi atualizado</strong><span>A versão atual agora é {conflict.contentVersionNumber||"mais recente"}. Reabra o histórico antes de tentar novamente.</span><button onClick={() => {setConflict(null);setRestoreTarget(null);setSelected(null);void load();}}>Atualizar</button></div>:null}

    <div className={`cloud-sync-indicator state-${syncLabel.toLowerCase()}`} role="status" aria-live="polite">{syncLabel}</div>

    <div className="cloud-toolbar">
      <nav className="cloud-breadcrumb" aria-label="Caminho da pasta"><button onClick={() => setFolderId(null)}>Meus arquivos</button>{catalog?.breadcrumb.map(folder => <span key={folder.id}>/ <button onClick={() => setFolderId(folder.id)}>{folder.name}</button></span>)}</nav>
      <label className="cloud-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Pesquisar neste espaço" /></label>
      <select aria-label="Ordenar catálogo" value={`${sort}:${direction}`} onChange={event => { const [field, order] = event.target.value.split(":"); setSort(field); setDirection(order as "asc" | "desc"); }}><option value="updatedAt:desc">Mais recentes</option><option value="name:asc">Nome A–Z</option><option value="size:desc">Maior tamanho</option><option value="type:asc">Tipo</option></select>
      <div className="cloud-view-toggle" aria-label="Visualização"><button className={view === "grid" ? "active" : ""} aria-label="Visualização em grade" onClick={() => setView("grid")}><Grid2X2 size={16} /></button><button className={view === "list" ? "active" : ""} aria-label="Visualização em lista" onClick={() => setView("list")}><List size={17} /></button></div>
      <button className={`secondary-button ${trash ? "active" : ""}`} onClick={() => { setTrash(value => !value); setFolderId(null); }}><Trash2 size={16} />{trash ? "Sair da lixeira" : "Lixeira"}</button>
      <button className={`secondary-button ${sharedView === "with_me" ? "active" : ""}`} onClick={() => void loadShared("with_me")}><Share2 size={16}/>Comigo</button>
      <button className={`secondary-button ${sharedView === "by_me" ? "active" : ""}`} onClick={() => void loadShared("by_me")}><Share2 size={16}/>Por mim</button>
      {sharedView ? <button className="secondary-button" onClick={() => setSharedView(null)}>Voltar aos meus arquivos</button> : null}
    </div>

    {loading ? <div className="cloud-loading" aria-label="Carregando conteúdo">{[1, 2, 3].map(item => <div key={item} className="cloud-item skeleton-line" />)}</div> : null}
    {!loading && sharedView ? <section className="cloud-shared-view" aria-label={sharedView === "with_me" ? "Compartilhados comigo" : "Compartilhados por mim"}><div className="cloud-shared-heading"><span><span className="eyebrow">Acesso lógico</span><h2>{sharedView === "with_me" ? "Compartilhados comigo" : "Compartilhados por mim"}</h2></span><small>{sharedItems.length} concessão(ões) ativa(s)</small></div><div className={`cloud-grid ${view === "list" ? "list-view" : ""}`}>{sharedItems.map(item=><article className="cloud-item shared" key={item.grantId}><button className="cloud-open" onClick={()=>item.resourceType==="folder"?(setFolderId(item.resourceId),setSharedView(null)):undefined}>{item.resourceType==="folder"?<Folder size={24}/>:<File size={24}/>}<span><strong>{item.resourceName}</strong><small>{item.role} · proprietário: {item.ownerName}{item.expiresAt?` · expira ${new Date(item.expiresAt).toLocaleString("pt-BR")}`:""}</small></span></button><div className="cloud-item-actions">{item.resourceType==="file"&&sharedView==="with_me"?<a className="icon-button" aria-label={`Baixar ${item.resourceName}`} href={`/api/v1/cloud/files/${item.resourceId}/content`}><Download size={16}/></a>:null}{sharedView==="by_me"?<button className="icon-button" aria-label={`Gerenciar acesso de ${item.resourceName}`} onClick={()=>void openAccess({resourceType:item.resourceType,id:item.resourceId,name:item.resourceName})}><Share2 size={16}/></button>:null}</div></article>)}</div>{sharedItems.length===0?<div className="cloud-empty"><Share2 size={32}/><h2>Nenhum compartilhamento ativo</h2><p>Os recursos aparecem aqui sem duplicar o armazenamento.</p></div>:null}</section>:null}
    {!loading && !sharedView ? <div className={`cloud-grid ${view === "list" ? "list-view" : ""}`}>
      {catalog?.folders.map(folder => <article className="cloud-item" key={folder.id} onDragOver={event => event.preventDefault()} onDrop={event => dropped(folder, event.dataTransfer.getData("application/json"))} draggable={!trash} onDragStart={event => event.dataTransfer.setData("application/json", JSON.stringify({ kind: "folder", id: folder.id, name: folder.name, version: folder.version }))}>
        <button className="cloud-open" onClick={() => !trash && setFolderId(folder.id)}><Folder size={24} /><span><strong>{folder.name}{sharedByIds.has(folder.id)?<Share2 className="cloud-shared-mark" size={13}/>:null}</strong><small>{folder.description || "Pasta lógica"}{folder.metadata.tags?.length ? ` · ${folder.metadata.tags.join(", ")}` : ""}</small></span></button>
        <div className="cloud-item-actions">{trash ? <button className="icon-button" aria-label={`Restaurar ${folder.name}`} onClick={() => void changeState("folder", folder, "restore")}><RotateCcw size={16} /></button> : <><button className="icon-button" aria-label={`Renomear ${folder.name}`} onClick={() => setEditor({kind:"rename",itemKind:"folder",item:folder})}><Pencil size={15} /></button><button className="icon-button" aria-label={`Editar tags de ${folder.name}`} onClick={() => setEditor({kind:"tags",itemKind:"folder",item:folder})}><Tags size={15} /></button><button className="icon-button" aria-label={`Mover ${folder.name}`} onClick={() => setMoveTarget({ kind: "folder", id: folder.id, name: folder.name, version: folder.version })}><FolderInput size={16} /></button><button className="icon-button" aria-label={`Compartilhar ou gerenciar acesso de ${folder.name}`} onClick={()=>void openAccess({resourceType:"folder",id:folder.id,name:folder.name})}><Share2 size={15}/></button><button className="icon-button" aria-label={`Mover ${folder.name} para lixeira`} onClick={() => void changeState("folder", folder, "trash")}><Trash2 size={16} /></button></>}</div>
      </article>)}
      {catalog?.files.map(file => <article className="cloud-item" key={file.id} draggable={!trash} onDragStart={event => event.dataTransfer.setData("application/json", JSON.stringify({ kind: "file", id: file.id, name: file.displayName, version: file.version }))}>
        <div className="cloud-open"><File size={24} /><span><strong>{file.displayName}{sharedByIds.has(file.id)?<Share2 className="cloud-shared-mark" size={13}/>:null}</strong><small>{bytes(file.sizeBytes)} · {file.extension.toUpperCase()} · conteúdo v{file.contentVersionNumber}{file.metadata.tags?.length ? ` · ${file.metadata.tags.join(", ")}` : ""}</small></span></div>
        <div className="cloud-item-actions">{trash ? <button className="icon-button" aria-label={`Restaurar ${file.displayName}`} onClick={() => void changeState("file", file, "restore")}><RotateCcw size={16} /></button> : <><button className="icon-button" aria-label={`Renomear ${file.displayName}`} onClick={() => setEditor({kind:"rename",itemKind:"file",item:file})}><Pencil size={15} /></button><button className="icon-button" aria-label={`Editar tags de ${file.displayName}`} onClick={() => setEditor({kind:"tags",itemKind:"file",item:file})}><Tags size={15} /></button><button className="icon-button" aria-label={`Mover ${file.displayName}`} onClick={() => setMoveTarget({ kind: "file", id: file.id, name: file.displayName, version: file.version })}><FolderInput size={16} /></button><button className="icon-button" aria-label={`Copiar ${file.displayName}`} onClick={() => setEditor({kind:"copy",item:file})}><Copy size={15} /></button><button className="icon-button" aria-label={`Compartilhar ou gerenciar acesso de ${file.displayName}`} onClick={() => void openAccess({resourceType:"file",id:file.id,name:file.displayName})}><Share2 size={15} /></button><button className="icon-button" aria-label={`Enviar nova versão de ${file.displayName}`} onClick={() => setVersionTarget(file)}><Upload size={15} /></button><button className="icon-button" aria-label={`Histórico de ${file.displayName}`} onClick={() => void showVersions(file)}><HistoryIcon size={15} /></button><a className="icon-button" aria-label={`Baixar ${file.displayName}`} href={`/api/v1/cloud/files/${file.id}/content`}><Download size={16} /></a><button className="icon-button" aria-label={`Mover ${file.displayName} para lixeira`} onClick={() => void changeState("file", file, "trash")}><Trash2 size={16} /></button></>}</div>
      </article>)}
    </div> : null}

    {selected ? <aside className="cloud-history" aria-label={`Histórico de ${selected.file.displayName}`}><div><span><span className="eyebrow">Arquivo lógico permanente</span><h2>Histórico de {selected.file.displayName}</h2></span><button className="icon-button" aria-label="Fechar histórico" onClick={() => setSelected(null)}>×</button></div>{selected.versions.map(version => <article key={version.id}><span><strong>Versão {version.versionNumber} {version.isCurrent?<em>Atual</em>:null}</strong><small>{version.createdByName} · {new Date(version.createdAt).toLocaleString("pt-BR")} · {bytes(version.sizeBytes)}</small><small>{version.comment||`${version.reason} via ${version.origin}`} · revisão {version.revisionId.slice(0,8)}</small></span><div className="cloud-version-actions"><a className="secondary-button" href={`/api/v1/cloud/files/${selected.file.id}/versions/${version.id}/content`}><Download size={15}/>Baixar</a><button className="secondary-button" disabled={version.isCurrent} onClick={() => setRestoreTarget(version)}><RotateCcw size={15}/>Restaurar</button></div></article>)}{selected.nextCursor?<button className="secondary-button cloud-load-more" onClick={() => void loadMoreVersions()}>Carregar versões anteriores</button>:null}</aside> : null}

    {!loading && !sharedView && items === 0 ? <div className="cloud-empty"><HardDrive size={32} /><h2>{trash ? "Lixeira vazia" : query ? "Nenhum resultado" : "Esta pasta está pronta"}</h2><p>{trash ? "Itens removidos aparecerão aqui para restauração." : query ? "Ajuste a busca ou os filtros do catálogo." : "Crie uma pasta ou envie seu primeiro arquivo."}</p></div> : null}

    {editor ? <div className="modal-backdrop" onMouseDown={() => setEditor(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" onSubmit={event => void submitEditor(event)} onKeyDown={event=>event.key==="Escape"&&setEditor(null)} onMouseDown={event => event.stopPropagation()}><span className="eyebrow">Catálogo seguro</span><h2 id="editor-title">{editorTitle}</h2><label>{editor.kind === "tags" ? "Tags separadas por vírgula" : "Nome"}<input name="value" type="text" required autoFocus defaultValue={editorDefault} maxLength={editor.kind === "tags" ? 480 : 180} /></label>{editor.kind === "create" ? <label>Descrição opcional<textarea name="description" maxLength={500} rows={3} /></label> : null}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditor(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "Salvando…" : "Confirmar"}</button></div></form></div> : null}
    {shareTarget&&access?<div className="modal-backdrop" onMouseDown={()=>{setShareTarget(null);setAccess(null);}}><div className="modal cloud-access-dialog" role="dialog" aria-modal="true" aria-labelledby="access-title" onKeyDown={event=>{if(event.key==="Escape"){setShareTarget(null);setAccess(null);}}} onMouseDown={event=>event.stopPropagation()}><div className="cloud-access-title"><span><span className="eyebrow">Deny by default</span><h2 id="access-title">Gerenciar acesso — {shareTarget.name}</h2></span><button className="icon-button" aria-label="Fechar gerenciamento de acesso" onClick={()=>{setShareTarget(null);setAccess(null);}}>×</button></div><p>Proprietário: acesso total. Demais pessoas recebem somente as capacidades do papel escolhido.</p><form className="cloud-grant-form" onSubmit={event=>void grantAccess(event)}><label>Principal<select name="principalType" defaultValue="user" autoFocus><option value="user">Usuário NEXACT</option><option value="group">Grupo</option></select></label><label>E-mail ou nome do grupo<input name="principal" required maxLength={180}/></label><label>Permissão<select name="role" defaultValue="viewer"><option value="viewer">Pode visualizar</option><option value="contributor">Pode colaborar</option><option value="editor">Pode editar</option><option value="manager">Pode gerenciar</option></select></label><label>Efeito<select name="effect" defaultValue="allow"><option value="allow">Permitir</option><option value="deny">Negar explicitamente</option></select></label><label>Expiração opcional<input name="expiresAt" type="datetime-local"/></label>{shareTarget.resourceType==="folder"?<label className="cloud-check"><input name="inherit" type="checkbox" defaultChecked/>Herdar nos descendentes</label>:null}<button className="primary-button" disabled={busy}>Conceder acesso</button></form><div className="cloud-access-list"><h3>Quem possui acesso</h3>{access.grants.map(grant=><article key={grant.id} className={grant.status!=="active"?"inactive":""}><span><strong>{grant.principalName}</strong><small>{grant.principalType==="group"?"Grupo":"Usuário"} · {grant.effect==="deny"?"negação explícita":grant.source} · {grant.status}{grant.expiresAt?` · expira ${new Date(grant.expiresAt).toLocaleString("pt-BR")}`:""}</small></span><select aria-label={`Permissão de ${grant.principalName}`} value={grant.role} disabled={grant.status!=="active"||busy} onChange={event=>void changeGrant(grant,event.target.value)}><option value="viewer">Pode visualizar</option><option value="contributor">Pode colaborar</option><option value="editor">Pode editar</option><option value="manager">Pode gerenciar</option></select><button className="secondary-button" disabled={grant.status!=="active"||busy} onClick={()=>void revokeGrant(grant)}>Revogar</button></article>)}{access.grants.length===0?<p>Nenhuma concessão adicional.</p>:null}</div></div></div>:null}
    {versionTarget?<div className="modal-backdrop" onMouseDown={()=>setVersionTarget(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="version-title" onSubmit={event=>void submitVersion(event)} onKeyDown={event=>event.key==="Escape"&&setVersionTarget(null)} onMouseDown={event=>event.stopPropagation()}><span className="eyebrow">Nova revisão imutável</span><h2 id="version-title">Nova versão de {versionTarget.displayName}</h2><p>A versão atual continuará preservada no histórico.</p><label>Arquivo<input name="file" type="file" required autoFocus/></label><label>Comentário opcional<textarea name="comment" maxLength={500} rows={3} placeholder="Ex.: Correção das cotas"/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setVersionTarget(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy?"Enviando…":"Criar nova versão"}</button></div></form></div>:null}
    {restoreTarget&&selected?<div className="modal-backdrop" onMouseDown={()=>setRestoreTarget(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="restore-title" onSubmit={event=>void restoreVersion(event)} onMouseDown={event=>event.stopPropagation()}><span className="eyebrow">Restauração não destrutiva</span><h2 id="restore-title">Restaurar a versão {restoreTarget.versionNumber}?</h2><p>A versão atual não será apagada. Uma nova versão será criada com o conteúdo selecionado.</p><label>Comentário opcional<textarea name="comment" maxLength={500} rows={3} defaultValue={`Restauração da versão ${restoreTarget.versionNumber}`}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setRestoreTarget(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy?"Restaurando…":"Restaurar como nova versão"}</button></div></form></div>:null}
    {moveTarget ? <div className="modal-backdrop" onMouseDown={() => setMoveTarget(null)}><div className="modal cloud-move-dialog" role="dialog" aria-modal="true" aria-labelledby="move-title" onMouseDown={event => event.stopPropagation()}><span className="eyebrow">Organização lógica</span><h2 id="move-title">Mover “{moveTarget.name}”</h2><p>Escolha uma pasta disponível neste nível. A chave física do objeto não será alterada.</p><div className="cloud-move-options"><button onClick={() => void move(null)}>Meus arquivos (raiz)</button>{catalog?.folders.filter(folder => folder.id !== moveTarget.id).map(folder => <button key={folder.id} onClick={() => void move(folder.id)}><Folder size={16} />{folder.name}</button>)}</div><button className="secondary-button" onClick={() => setMoveTarget(null)}>Cancelar</button></div></div> : null}
  </section>;
}
