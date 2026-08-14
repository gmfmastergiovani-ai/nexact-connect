import type { DomainEvent } from "@/app/core/events/domain-event";
import { NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { NotificationRepositoryPort } from "../application/ports";
import { DEFAULT_NOTIFICATION_PREFERENCES, type NotificationPreferences, type NotificationView } from "../domain/notification";

const bool = (value: unknown) => Number(value) === 1;
const prefRow = (row?:Record<string,unknown>|null): NotificationPreferences => row ? ({
  messages:bool(row.messages),groups:bool(row.groups),mentions:bool(row.mentions),files:bool(row.files),invitations:bool(row.invitations),administrative:bool(row.administrative),
  inApp:bool(row.inApp),push:bool(row.push),email:bool(row.email),desktop:bool(row.desktop),mobile:bool(row.mobile),
}) : DEFAULT_NOTIFICATION_PREFERENCES;

export class D1NotificationRepository implements NotificationRepositoryPort {
  constructor(private readonly db:D1Database) {}
  async claim(event:DomainEvent) {
    const prior=await this.db.prepare("SELECT status FROM domain_events WHERE id=?").bind(event.id).first<{status:string}>();
    if(prior?.status==="processed") return false;
    await this.db.prepare(`INSERT INTO domain_events (id,event_type,aggregate_id,actor_user_id,context_type,context_id,payload_json,correlation_id,status,occurred_at)
      VALUES (?,?,?,?,?,?,?,?, 'pending',?) ON CONFLICT(id) DO NOTHING`).bind(event.id,event.type,event.aggregateId,event.actorUserId,event.contextType,event.contextId,JSON.stringify({targetUserId:event.targetUserId,metadata:event.metadata??{}}),event.correlationId,event.occurredAt).run();
    return true;
  }
  async actorName(userId:string){ return (await this.db.prepare("SELECT display_name AS name FROM user_profiles WHERE id=?").bind(userId).first<{name:string}>())?.name??"Uma pessoa"; }
  async recipients(event:DomainEvent) {
    const ids=new Set<string>();
    if(event.targetUserId&&event.targetUserId!==event.actorUserId) ids.add(event.targetUserId);
    if(event.type==="GroupCreated") return [];
    if(["GroupInviteCreated","GroupRoleChanged","GroupMemberRemoved"].includes(event.type)) return [...ids];
    const technicalTargetOnly=new Set([
      "TechnicalItemAssigned",
      "TechnicalResponseCreated",
      "TechnicalMentioned",
      "ReviewRequested",
      "ReviewChangesRequested",
      "ReviewResponded",
      "ReviewCompleted",
    ]).has(event.type);
    let query="";
    if(event.type==="MessageCreated"||event.contextType==="conversation") query="SELECT user_id AS userId FROM conversation_participants WHERE conversation_id=? AND archived_at IS NULL";
    if(event.contextType==="group") query="SELECT user_id AS userId FROM group_memberships WHERE group_id=? AND status='active'";
    if(event.contextType==="project") query=`SELECT pm.user_id AS userId FROM project_memberships pm WHERE pm.project_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)
      UNION SELECT tm.user_id FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.status='active' JOIN workspace_teams wt ON wt.id=pt.team_id AND wt.status='active' WHERE pt.project_id=? AND pt.status='active'
      UNION SELECT wm.user_id FROM projects p JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.status='active' WHERE p.id=? AND (p.visibility IN ('workspace','organization','public') OR wm.role IN ('owner','administrator'))`;
    if(query){
      const values=event.contextType==="project"?[event.contextId,event.contextId,event.contextId]:[event.contextId];
      const rows=await this.db.prepare(query).bind(...values).all<{userId:string}>();
      const authorized=new Set(rows.results.map(row=>row.userId));
      if(technicalTargetOnly) return [...ids].filter(userId=>authorized.has(userId));
      for(const userId of authorized) if(userId!==event.actorUserId) ids.add(userId);
    }
    return [...ids];
  }
  async preferences(userId:string){ const row=await this.db.prepare(`SELECT messages,groups,mentions,files,invitations,administrative,in_app AS inApp,push,email,desktop,mobile FROM notification_preferences WHERE user_id=?`).bind(userId).first<Record<string,unknown>>(); return prefRow(row); }
  async create(input:Parameters<NotificationRepositoryPort["create"]>[0]) {
    const id=crypto.randomUUID(), now=new Date().toISOString(), key=`${input.event.id}:${input.recipientUserId}:in_app`;
    const result=await this.db.prepare(`INSERT INTO notifications (id,event_id,recipient_user_id,type,category,origin,title,summary,context_type,context_id,href,state,priority,channel,idempotency_key,metadata_json,created_at)
      VALUES (?,?,?,?,?,'connect',?,?,?,?,?,'pending',?,'in_app',?,'{}',?) ON CONFLICT(idempotency_key) DO NOTHING`).bind(id,input.event.id,input.recipientUserId,input.event.type,input.category,input.title,input.summary,input.event.contextType,input.event.contextId,input.href,input.priority,key,now).run();
    return result.meta.changes ? id : null;
  }
  async markDelivered(id:string){ const now=new Date().toISOString(); await this.db.prepare("UPDATE notifications SET state='delivered',delivered_at=? WHERE id=? AND state='pending'").bind(now,id).run(); }
  async markFailed(id:string){ await this.db.prepare("UPDATE notifications SET state='failed' WHERE id=?").bind(id).run(); }
  async completeEvent(eventId:string){ await this.db.prepare("UPDATE domain_events SET status='processed',processed_at=? WHERE id=?").bind(new Date().toISOString(),eventId).run(); }
  async list(userId:string,cursor?:string,limit=20) {
    const size=Math.min(Math.max(limit,1),50); let sql=`SELECT id,type,category,title,summary,context_type AS contextType,context_id AS contextId,href,state,priority,channel,created_at AS createdAt,delivered_at AS deliveredAt,read_at AS readAt FROM notifications WHERE recipient_user_id=?`;
    const values:unknown[]=[userId]; if(cursor){sql+=" AND (created_at<(SELECT created_at FROM notifications WHERE id=? AND recipient_user_id=?) OR (created_at=(SELECT created_at FROM notifications WHERE id=? AND recipient_user_id=?) AND id<?))";values.push(cursor,userId,cursor,userId,cursor);} sql+=" ORDER BY created_at DESC,id DESC LIMIT ?";values.push(size+1);
    const rows=await this.db.prepare(sql).bind(...values).all<NotificationView>(); const items=rows.results.slice(0,size); return {items,nextCursor:rows.results.length>size?items.at(-1)?.id??null:null};
  }
  async unreadCount(userId:string){ return (await this.db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE recipient_user_id=? AND read_at IS NULL AND state IN ('delivered','read')").bind(userId).first<{count:number}>())?.count??0; }
  async markRead(id:string,userId:string){ const row=await this.db.prepare("SELECT id FROM notifications WHERE id=? AND recipient_user_id=?").bind(id,userId).first(); if(!row)throw new NotFoundError("Notification"); await this.db.prepare("UPDATE notifications SET state='read',read_at=COALESCE(read_at,?) WHERE id=? AND recipient_user_id=?").bind(new Date().toISOString(),id,userId).run(); }
  async markAllRead(userId:string){ const result=await this.db.prepare("UPDATE notifications SET state='read',read_at=? WHERE recipient_user_id=? AND read_at IS NULL").bind(new Date().toISOString(),userId).run(); return result.meta.changes??0; }
  async updatePreferences(userId:string,patch:Partial<NotificationPreferences>){ const allowed=Object.keys(DEFAULT_NOTIFICATION_PREFERENCES) as (keyof NotificationPreferences)[]; if(Object.keys(patch).some(k=>!allowed.includes(k as keyof NotificationPreferences)||typeof patch[k as keyof NotificationPreferences]!=="boolean"))throw new ValidationError("Preferências de notificação inválidas"); const current={...(await this.preferences(userId)),...patch}; await this.db.prepare(`INSERT INTO notification_preferences (user_id,messages,groups,mentions,files,invitations,administrative,in_app,push,email,desktop,mobile,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET messages=excluded.messages,groups=excluded.groups,mentions=excluded.mentions,files=excluded.files,invitations=excluded.invitations,administrative=excluded.administrative,in_app=excluded.in_app,push=excluded.push,email=excluded.email,desktop=excluded.desktop,mobile=excluded.mobile,updated_at=excluded.updated_at`).bind(userId,+current.messages,+current.groups,+current.mentions,+current.files,+current.invitations,+current.administrative,+current.inApp,+current.push,+current.email,+current.desktop,+current.mobile,new Date().toISOString()).run(); return current; }
}
