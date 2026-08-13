import { ForbiddenError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { ConversationSummary, MessageView } from "../domain/conversation";
import type { ConversationRepositoryPort } from "../application/ports";

export class D1ConversationRepository implements ConversationRepositoryPort {
  constructor(private readonly db: D1Database) {}

  async searchUsers(userId: string, query: string) {
    const term = `%${query.trim()}%`;
    const result = await this.db.prepare(`SELECT u.id, u.display_name AS name, u.email, u.avatar_url AS avatarUrl,
      COALESCE(p.state, 'offline') AS presence FROM user_profiles u
      LEFT JOIN user_presence p ON p.user_id=u.id
      WHERE u.id<>? AND u.status='active' AND (?='%%' OR u.display_name LIKE ? OR u.email LIKE ?)
      ORDER BY CASE COALESCE(p.state,'offline') WHEN 'online' THEN 0 ELSE 1 END, u.display_name LIMIT 20`)
      .bind(userId, term, term, term).all<Record<string, unknown>>();
    return result.results;
  }

  async list(userId: string): Promise<ConversationSummary[]> {
    const result = await this.db.prepare(`SELECT c.id, c.last_message_at AS lastMessageAt,
      other.id AS participantId, other.display_name AS participantName, other.email AS participantEmail,
      other.avatar_url AS participantAvatarUrl, COALESCE(pres.state,'offline') AS participantPresence,
      (SELECT CASE WHEN m.deleted_at IS NULL THEN m.body ELSE 'Mensagem removida' END FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS lastMessage,
      (SELECT COUNT(*) FROM messages m WHERE m.conversation_id=c.id AND m.sender_user_id<>? AND m.deleted_at IS NULL AND (mine.last_read_at IS NULL OR m.created_at>mine.last_read_at)) AS unreadCount
      FROM conversations c
      JOIN conversation_participants mine ON mine.conversation_id=c.id AND mine.user_id=?
      JOIN conversation_participants theirs ON theirs.conversation_id=c.id AND theirs.user_id<>?
      JOIN user_profiles other ON other.id=theirs.user_id
      LEFT JOIN user_presence pres ON pres.user_id=other.id
      WHERE c.kind='direct' AND mine.archived_at IS NULL ORDER BY COALESCE(c.last_message_at,c.created_at) DESC`)
      .bind(userId, userId, userId).all<Record<string, unknown>>();
    return result.results.map((row) => ({
      id: String(row.id), participant: { id: String(row.participantId), name: String(row.participantName), email: String(row.participantEmail), avatarUrl: row.participantAvatarUrl ? String(row.participantAvatarUrl) : null, presence: String(row.participantPresence) },
      lastMessage: row.lastMessage ? String(row.lastMessage) : null, lastMessageAt: row.lastMessageAt ? String(row.lastMessageAt) : null, unreadCount: Number(row.unreadCount),
    }));
  }

  async createDirect(userId: string, participantUserId: string, correlationId: string) {
    if (!participantUserId || participantUserId === userId) throw new ValidationError("Selecione outro usuário");
    const target = await this.db.prepare("SELECT id FROM user_profiles WHERE id=? AND status='active'").bind(participantUserId).first();
    if (!target) throw new NotFoundError("User");
    const directKey = [userId, participantUserId].sort().join(":");
    const existing = await this.db.prepare("SELECT id FROM conversations WHERE direct_key=?").bind(directKey).first<{ id: string }>();
    if (existing) return existing.id;
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("INSERT INTO conversations (id,kind,direct_key,created_by,created_at,updated_at) VALUES (?,'direct',?,?,?,?)").bind(id, directKey, userId, now, now),
      this.db.prepare("INSERT INTO conversation_participants (conversation_id,user_id,joined_at) VALUES (?,?,?)").bind(id, userId, now),
      this.db.prepare("INSERT INTO conversation_participants (conversation_id,user_id,joined_at) VALUES (?,?,?)").bind(id, participantUserId, now),
    ]);
    await this.audit(userId, "conversation.created", "conversation", id, correlationId);
    return id;
  }

  private async requireParticipant(conversationId: string, userId: string) {
    const row = await this.db.prepare(`SELECT 1 AS ok FROM conversation_participants cp
      JOIN conversations c ON c.id=cp.conversation_id
      WHERE cp.conversation_id=? AND cp.user_id=? AND cp.archived_at IS NULL AND c.status='active'
      AND (NOT EXISTS (SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active') OR EXISTS (
        SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_contexts w ON w.id=p.workspace_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active'
        WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active' AND w.status!='deleted' AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' WHERE pt.project_id=p.id AND pt.status='active'))
      ))`).bind(conversationId, userId,userId,userId,userId,userId).first();
    if (!row) throw new ForbiddenError();
  }

  async messages(conversationId: string, userId: string, options: { after?: string; before?: string; limit?: number } = {}) {
    await this.requireParticipant(conversationId, userId);
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
    const deliveredAt = new Date().toISOString();
    await this.db.prepare(`INSERT OR IGNORE INTO message_receipts (message_id,user_id,delivered_at)
      SELECT m.id,?,? FROM messages m WHERE m.conversation_id=? AND m.sender_user_id<>?`)
      .bind(userId, deliveredAt, conversationId, userId).run();
    const result = await this.db.prepare(`SELECT * FROM (SELECT m.id,m.conversation_id AS conversationId,m.sender_user_id AS senderUserId,
      u.display_name AS senderName,m.body,m.reply_to_message_id AS replyToMessageId,m.version,m.edited_at AS editedAt,
      m.deleted_at AS deletedAt,m.created_at AS createdAt,
      (SELECT MIN(r.delivered_at) FROM message_receipts r WHERE r.message_id=m.id AND r.user_id<>m.sender_user_id) AS deliveredAt,
      (SELECT MIN(r.read_at) FROM message_receipts r WHERE r.message_id=m.id AND r.user_id<>m.sender_user_id) AS readAt
      FROM messages m JOIN user_profiles u ON u.id=m.sender_user_id
      WHERE m.conversation_id=? AND (? IS NULL OR m.created_at>?) AND (? IS NULL OR m.created_at<?)
      ORDER BY m.created_at DESC LIMIT ?) recent ORDER BY createdAt ASC`)
      .bind(conversationId, options.after ?? null, options.after ?? null, options.before ?? null, options.before ?? null, limit + 1).all<MessageView>();
    const rows = result.results;
    const items = rows.slice(Math.max(0, rows.length - limit)).map((message) => message.deletedAt ? { ...message, body: "Mensagem removida" } : message);
    return { items, nextCursor: rows.length > limit ? items[0]?.createdAt ?? null : null };
  }

  async send(conversationId: string, userId: string, body: string, replyToMessageId: string | null | undefined, correlationId: string) {
    await this.requireParticipant(conversationId, userId);
    const clean = body.trim();
    if (!clean || clean.length > 4000) throw new ValidationError("A mensagem deve conter entre 1 e 4000 caracteres");
    if (replyToMessageId) {
      const reply = await this.db.prepare("SELECT id FROM messages WHERE id=? AND conversation_id=? AND deleted_at IS NULL").bind(replyToMessageId, conversationId).first();
      if (!reply) throw new ValidationError("A mensagem respondida não pertence a esta conversa");
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("INSERT INTO messages (id,conversation_id,sender_user_id,body,reply_to_message_id,created_at) VALUES (?,?,?,?,?,?)").bind(id, conversationId, userId, clean, replyToMessageId ?? null, now),
      this.db.prepare("UPDATE conversations SET last_message_at=?,updated_at=? WHERE id=?").bind(now, now, conversationId),
    ]);
    await this.audit(userId, "message.sent", "message", id, correlationId);
    return (await this.messages(conversationId, userId, { after: now.slice(0, -1) })).items.find((message) => message.id === id)!;
  }

  async markRead(conversationId: string, userId: string, messageId?: string) {
    await this.requireParticipant(conversationId, userId);
    if (messageId) {
      const message = await this.db.prepare("SELECT id FROM messages WHERE id=? AND conversation_id=?").bind(messageId, conversationId).first();
      if (!message) throw new ValidationError("A mensagem de leitura não pertence a esta conversa");
    }
    const now = new Date().toISOString();
    await this.db.prepare("UPDATE conversation_participants SET last_read_message_id=?,last_read_at=? WHERE conversation_id=? AND user_id=?")
      .bind(messageId ?? null, now, conversationId, userId).run();
    await this.db.prepare(`UPDATE message_receipts SET read_at=? WHERE user_id=? AND message_id IN
      (SELECT id FROM messages WHERE conversation_id=? AND sender_user_id<>? AND created_at<=?)`)
      .bind(now, userId, conversationId, userId, now).run();
    return now;
  }

  async setTyping(conversationId: string, userId: string, active: boolean) {
    await this.requireParticipant(conversationId, userId);
    if (!active) return this.db.prepare("DELETE FROM typing_indicators WHERE conversation_id=? AND user_id=?").bind(conversationId, userId).run();
    const expiresAt = new Date(Date.now() + 5000).toISOString();
    return this.db.prepare(`INSERT INTO typing_indicators (conversation_id,user_id,expires_at) VALUES (?,?,?)
      ON CONFLICT(conversation_id,user_id) DO UPDATE SET expires_at=excluded.expires_at`).bind(conversationId, userId, expiresAt).run();
  }

  async typing(conversationId: string, userId: string) {
    await this.requireParticipant(conversationId, userId);
    const result = await this.db.prepare(`SELECT t.user_id AS userId,u.display_name AS name FROM typing_indicators t
      JOIN user_profiles u ON u.id=t.user_id WHERE t.conversation_id=? AND t.user_id<>? AND t.expires_at>?`)
      .bind(conversationId, userId, new Date().toISOString()).all<{ userId: string; name: string }>();
    return result.results;
  }

  async edit(messageId: string, userId: string, body: string, correlationId: string) {
    const current = await this.db.prepare("SELECT conversation_id AS conversationId,body,sender_user_id AS senderUserId,deleted_at AS deletedAt FROM messages WHERE id=?").bind(messageId).first<{ conversationId:string; body:string; senderUserId:string; deletedAt:string|null }>();
    if (!current) throw new NotFoundError("Message");
    await this.requireParticipant(current.conversationId, userId);
    if (current.senderUserId !== userId || current.deletedAt) throw new ForbiddenError();
    const clean = body.trim(); if (!clean || clean.length > 4000) throw new ValidationError("Mensagem inválida");
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare("INSERT INTO message_revisions (id,message_id,editor_user_id,previous_body,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), messageId, userId, current.body, now),
      this.db.prepare("UPDATE messages SET body=?,version=version+1,edited_at=? WHERE id=?").bind(clean, now, messageId),
    ]);
    await this.audit(userId, "message.edited", "message", messageId, correlationId);
    return (await this.messages(current.conversationId, userId)).items.find((message) => message.id === messageId)!;
  }

  async remove(messageId: string, userId: string, correlationId: string) {
    const row = await this.db.prepare("SELECT conversation_id AS conversationId,sender_user_id AS senderUserId FROM messages WHERE id=?").bind(messageId).first<{conversationId:string;senderUserId:string}>();
    if (!row) throw new NotFoundError("Message");
    await this.requireParticipant(row.conversationId, userId);
    if (row.senderUserId !== userId) throw new ForbiddenError();
    await this.db.prepare("UPDATE messages SET deleted_at=?,body='' WHERE id=?").bind(new Date().toISOString(), messageId).run();
    await this.audit(userId, "message.deleted", "message", messageId, correlationId);
    return { id: messageId, deleted: true };
  }

  async search(userId: string, query: string, filters: { conversationId?: string; from?: string; to?: string } = {}) {
    const term = `%${query.trim()}%`;
    if (term === "%%") return [];
    const result = await this.db.prepare(`SELECT m.id,m.conversation_id AS conversationId,m.body,m.created_at AS createdAt,u.display_name AS senderName
      FROM messages m JOIN user_profiles u ON u.id=m.sender_user_id
      JOIN conversations c ON c.id=m.conversation_id AND c.status='active'
      JOIN conversation_participants cp ON cp.conversation_id=m.conversation_id AND cp.user_id=? AND cp.archived_at IS NULL
      WHERE m.deleted_at IS NULL AND m.body LIKE ? AND (? IS NULL OR m.conversation_id=?)
      AND (? IS NULL OR m.created_at>=?) AND (? IS NULL OR m.created_at<=?) ORDER BY m.created_at DESC LIMIT 50`)
      .bind(userId, term, filters.conversationId ?? null, filters.conversationId ?? null, filters.from ?? null, filters.from ?? null, filters.to ?? null, filters.to ?? null).all<Record<string, unknown>>();
    return result.results;
  }

  private async audit(actorId: string, action: string, resourceType: string, resourceId: string, correlationId: string) {
    await this.db.prepare(`INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json,occurred_at)
      VALUES (?,?,?,?,?,'success',?,'connect-api','{}',?)`)
      .bind(crypto.randomUUID(), actorId, action, resourceType, resourceId, correlationId, new Date().toISOString()).run();
  }
}
