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
type EditorState = { kind: "create" } | { kind: "rename" | "tags"; itemKind: "file" | "folder"; item: FileItem | FolderItem } | { kind: "copy" | "share"; item: FileItem };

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
    else await run(async () => { const users = await api<{ data: { users: Array<{ id: string; email: string }> } }>(`/api/v1/users?query=${encodeURIComponent(value)}`),recipient=users.data.users.find(user => user.email.toLowerCase() === value.toLowerCase());if(!recipient)throw new Error("Usuário não encontrado.");await api(`/api/v1/cloud/files/${editor.item.id}/shares`,{method:"POST",body:JSON.stringify({granteeUserId:recipient.id,permission:"download"})});setEditor(null); }, "Acesso de download concedido.");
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
  const editorTitle = editor?.kind === "create" ? "Criar nova pasta" : editor?.kind === "rename" ? "Renomear item" : editor?.kind === "tags" ? "Editar tags" : editor?.kind === "copy" ? "Criar cópia lógica" : "Compartilhar arquivo";
  const editorDefault = !editor || editor.kind === "create" || editor.kind === "share" ? "" : editor.kind === "copy" ? `Cópia de ${editor.item.displayName}` : editor.kind === "tags" ? editor.item.metadata.tags?.join(", ") ?? "" : "itemKind" in editor && editor.itemKind === "file" ? (editor.item as FileItem).displayName : (editor.item as FolderItem).name;

  return <section className="cloud-page" aria-busy={busy || loading}>
    <header className="cloud-hero">
      <div><span className="eyebrow">NEXACT Cloud</span><h1>Conteúdo organizado, sem acoplamento físico</h1><p>Navegue, classifique e mova arquivos com isolamento por contexto e rastreabilidade.</p></div>
      <div className="cloud-actions"><button className="secondary-button" onClick={() => setEditor({kind:"create"})} disabled={busy || trash}><FolderPlus size={17} />Nova pasta</button><button className="primary-button" disabled={busy || trash} onClick={() => input.current?.click()}><Upload size={17} />{busy ? "Processando…" : "Enviar arquivo"}</button><input ref={input} hidden type="file" onChange={event => event.target.files?.[0] && void upload(event.target.files[0])} /></div>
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
    </div>

    {loading ? <div className="cloud-loading" aria-label="Carregando conteúdo">{[1, 2, 3].map(item => <div key={item} className="cloud-item skeleton-line" />)}</div> : null}
    {!loading ? <div className={`cloud-grid ${view === "list" ? "list-view" : ""}`}>
      {catalog?.folders.map(folder => <article className="cloud-item" key={folder.id} onDragOver={event => event.preventDefault()} onDrop={event => dropped(folder, event.dataTransfer.getData("application/json"))} draggable={!trash} onDragStart={event => event.dataTransfer.setData("application/json", JSON.stringify({ kind: "folder", id: folder.id, name: folder.name, version: folder.version }))}>
        <button className="cloud-open" onClick={() => !trash && setFolderId(folder.id)}><Folder size={24} /><span><strong>{folder.name}</strong><small>{folder.description || "Pasta lógica"}{folder.metadata.tags?.length ? ` · ${folder.metadata.tags.join(", ")}` : ""}</small></span></button>
        <div className="cloud-item-actions">{trash ? <button className="icon-button" aria-label={`Restaurar ${folder.name}`} onClick={() => void changeState("folder", folder, "restore")}><RotateCcw size={16} /></button> : <><button className="icon-button" aria-label={`Renomear ${folder.name}`} onClick={() => setEditor({kind:"rename",itemKind:"folder",item:folder})}><Pencil size={15} /></button><button className="icon-button" aria-label={`Editar tags de ${folder.name}`} onClick={() => setEditor({kind:"tags",itemKind:"folder",item:folder})}><Tags size={15} /></button><button className="icon-button" aria-label={`Mover ${folder.name}`} onClick={() => setMoveTarget({ kind: "folder", id: folder.id, name: folder.name, version: folder.version })}><FolderInput size={16} /></button><button className="icon-button" aria-label={`Mover ${folder.name} para lixeira`} onClick={() => void changeState("folder", folder, "trash")}><Trash2 size={16} /></button></>}</div>
      </article>)}
      {catalog?.files.map(file => <article className="cloud-item" key={file.id} draggable={!trash} onDragStart={event => event.dataTransfer.setData("application/json", JSON.stringify({ kind: "file", id: file.id, name: file.displayName, version: file.version }))}>
        <div className="cloud-open"><File size={24} /><span><strong>{file.displayName}</strong><small>{bytes(file.sizeBytes)} · {file.extension.toUpperCase()} · conteúdo v{file.contentVersionNumber}{file.metadata.tags?.length ? ` · ${file.metadata.tags.join(", ")}` : ""}</small></span></div>
        <div className="cloud-item-actions">{trash ? <button className="icon-button" aria-label={`Restaurar ${file.displayName}`} onClick={() => void changeState("file", file, "restore")}><RotateCcw size={16} /></button> : <><button className="icon-button" aria-label={`Renomear ${file.displayName}`} onClick={() => setEditor({kind:"rename",itemKind:"file",item:file})}><Pencil size={15} /></button><button className="icon-button" aria-label={`Editar tags de ${file.displayName}`} onClick={() => setEditor({kind:"tags",itemKind:"file",item:file})}><Tags size={15} /></button><button className="icon-button" aria-label={`Mover ${file.displayName}`} onClick={() => setMoveTarget({ kind: "file", id: file.id, name: file.displayName, version: file.version })}><FolderInput size={16} /></button><button className="icon-button" aria-label={`Copiar ${file.displayName}`} onClick={() => setEditor({kind:"copy",item:file})}><Copy size={15} /></button><button className="icon-button" aria-label={`Compartilhar ${file.displayName}`} onClick={() => setEditor({kind:"share",item:file})}><Share2 size={15} /></button><button className="icon-button" aria-label={`Enviar nova versão de ${file.displayName}`} onClick={() => setVersionTarget(file)}><Upload size={15} /></button><button className="icon-button" aria-label={`Histórico de ${file.displayName}`} onClick={() => void showVersions(file)}><HistoryIcon size={15} /></button><a className="icon-button" aria-label={`Baixar ${file.displayName}`} href={`/api/v1/cloud/files/${file.id}/content`}><Download size={16} /></a><button className="icon-button" aria-label={`Mover ${file.displayName} para lixeira`} onClick={() => void changeState("file", file, "trash")}><Trash2 size={16} /></button></>}</div>
      </article>)}
    </div> : null}

    {selected ? <aside className="cloud-history" aria-label={`Histórico de ${selected.file.displayName}`}><div><span><span className="eyebrow">Arquivo lógico permanente</span><h2>Histórico de {selected.file.displayName}</h2></span><button className="icon-button" aria-label="Fechar histórico" onClick={() => setSelected(null)}>×</button></div>{selected.versions.map(version => <article key={version.id}><span><strong>Versão {version.versionNumber} {version.isCurrent?<em>Atual</em>:null}</strong><small>{version.createdByName} · {new Date(version.createdAt).toLocaleString("pt-BR")} · {bytes(version.sizeBytes)}</small><small>{version.comment||`${version.reason} via ${version.origin}`} · revisão {version.revisionId.slice(0,8)}</small></span><div className="cloud-version-actions"><a className="secondary-button" href={`/api/v1/cloud/files/${selected.file.id}/versions/${version.id}/content`}><Download size={15}/>Baixar</a><button className="secondary-button" disabled={version.isCurrent} onClick={() => setRestoreTarget(version)}><RotateCcw size={15}/>Restaurar</button></div></article>)}{selected.nextCursor?<button className="secondary-button cloud-load-more" onClick={() => void loadMoreVersions()}>Carregar versões anteriores</button>:null}</aside> : null}

    {!loading && items === 0 ? <div className="cloud-empty"><HardDrive size={32} /><h2>{trash ? "Lixeira vazia" : query ? "Nenhum resultado" : "Esta pasta está pronta"}</h2><p>{trash ? "Itens removidos aparecerão aqui para restauração." : query ? "Ajuste a busca ou os filtros do catálogo." : "Crie uma pasta ou envie seu primeiro arquivo."}</p></div> : null}

    {editor ? <div className="modal-backdrop" onMouseDown={() => setEditor(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" onSubmit={event => void submitEditor(event)} onMouseDown={event => event.stopPropagation()}><span className="eyebrow">Catálogo seguro</span><h2 id="editor-title">{editorTitle}</h2><label>{editor.kind === "share" ? "E-mail NEXACT" : editor.kind === "tags" ? "Tags separadas por vírgula" : "Nome"}<input name="value" type={editor.kind === "share" ? "email" : "text"} required autoFocus defaultValue={editorDefault} maxLength={editor.kind === "tags" ? 480 : 180} /></label>{editor.kind === "create" ? <label>Descrição opcional<textarea name="description" maxLength={500} rows={3} /></label> : null}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditor(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "Salvando…" : "Confirmar"}</button></div></form></div> : null}
    {versionTarget?<div className="modal-backdrop" onMouseDown={()=>setVersionTarget(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="version-title" onSubmit={event=>void submitVersion(event)} onMouseDown={event=>event.stopPropagation()}><span className="eyebrow">Nova revisão imutável</span><h2 id="version-title">Nova versão de {versionTarget.displayName}</h2><p>A versão atual continuará preservada no histórico.</p><label>Arquivo<input name="file" type="file" required autoFocus/></label><label>Comentário opcional<textarea name="comment" maxLength={500} rows={3} placeholder="Ex.: Correção das cotas"/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setVersionTarget(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy?"Enviando…":"Criar nova versão"}</button></div></form></div>:null}
    {restoreTarget&&selected?<div className="modal-backdrop" onMouseDown={()=>setRestoreTarget(null)}><form className="modal cloud-editor" role="dialog" aria-modal="true" aria-labelledby="restore-title" onSubmit={event=>void restoreVersion(event)} onMouseDown={event=>event.stopPropagation()}><span className="eyebrow">Restauração não destrutiva</span><h2 id="restore-title">Restaurar a versão {restoreTarget.versionNumber}?</h2><p>A versão atual não será apagada. Uma nova versão será criada com o conteúdo selecionado.</p><label>Comentário opcional<textarea name="comment" maxLength={500} rows={3} defaultValue={`Restauração da versão ${restoreTarget.versionNumber}`}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setRestoreTarget(null)}>Cancelar</button><button type="submit" className="primary-button" disabled={busy}>{busy?"Restaurando…":"Restaurar como nova versão"}</button></div></form></div>:null}
    {moveTarget ? <div className="modal-backdrop" onMouseDown={() => setMoveTarget(null)}><div className="modal cloud-move-dialog" role="dialog" aria-modal="true" aria-labelledby="move-title" onMouseDown={event => event.stopPropagation()}><span className="eyebrow">Organização lógica</span><h2 id="move-title">Mover “{moveTarget.name}”</h2><p>Escolha uma pasta disponível neste nível. A chave física do objeto não será alterada.</p><div className="cloud-move-options"><button onClick={() => void move(null)}>Meus arquivos (raiz)</button>{catalog?.folders.filter(folder => folder.id !== moveTarget.id).map(folder => <button key={folder.id} onClick={() => void move(folder.id)}><Folder size={16} />{folder.name}</button>)}</div><button className="secondary-button" onClick={() => setMoveTarget(null)}>Cancelar</button></div></div> : null}
  </section>;
}
