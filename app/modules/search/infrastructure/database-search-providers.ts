import type { SearchProvider } from "../application/ports";
import type { SearchQuery, SearchResult, SearchType } from "../domain/search";

type Row = {
  id: string;
  title: string;
  summary: string;
  context: string;
  date: string | null;
  score: number;
  href: string;
};
class DatabaseSearchProvider implements SearchProvider {
  constructor(
    readonly type: SearchType,
    private readonly db: D1Database,
    private readonly sql: string,
    private readonly bindings: (query: SearchQuery) => unknown[],
  ) {}
  async search(query: SearchQuery) {
    const rows = await this.db
      .prepare(this.sql)
      .bind(...this.bindings(query))
      .all<Row>();
    const recent = Date.now() - 30 * 86_400_000;
    return rows.results.map(
      (row) =>
        ({
          ...row,
          type: this.type,
          origin: "connect-db",
          score:
            Number(row.score) +
            (row.date && Date.parse(row.date) >= recent ? 10 : 0),
        }) as SearchResult,
    );
  }
}
const score = (field: string) =>
  `CASE WHEN lower(${field})=lower(?) THEN 100 WHEN lower(${field}) LIKE lower(?) THEN 75 ELSE 50 END`;
const values = (q: SearchQuery, users: number, likes: number) => [
  q.term,
  `${q.term}%`,
  ...Array(users).fill(q.userId),
  ...Array(likes).fill(`%${q.term}%`),
  q.from ?? null,
  q.from ?? null,
];

export function databaseSearchProviders(db: D1Database): SearchProvider[] {
  return [
    new DatabaseSearchProvider(
      "people",
      db,
      `SELECT u.id,u.display_name title,COALESCE(NULLIF(cp.professional_title,''),'Perfil profissional') summary,'Pessoas' context,u.updated_at date,${score("u.display_name")} score,'/conversations?person='||u.id href FROM user_profiles u LEFT JOIN connect_profiles cp ON cp.user_id=u.id WHERE u.id<>? AND u.status='active' AND (lower(u.display_name) LIKE lower(?) OR lower(cp.professional_title) LIKE lower(?) OR lower(cp.specialties_json) LIKE lower(?)) AND (? IS NULL OR u.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 1, 3),
    ),
    new DatabaseSearchProvider(
      "conversations",
      db,
      `SELECT c.id,CASE WHEN c.kind='group' THEN COALESCE(g.name,'Grupo') ELSE COALESCE(other.display_name,'Conversa') END title,CASE WHEN c.kind='group' THEN COALESCE(g.description,'') ELSE 'Conversa privada autorizada' END summary,'Conversas' context,c.updated_at date,${score("CASE WHEN c.kind='group' THEN COALESCE(g.name,'') ELSE COALESCE(other.display_name,'') END")} score,'/conversations?context='||c.id href FROM conversations c JOIN conversation_participants mine ON mine.conversation_id=c.id AND mine.user_id=? AND mine.archived_at IS NULL LEFT JOIN groups g ON g.conversation_id=c.id LEFT JOIN conversation_participants op ON op.conversation_id=c.id AND op.user_id<>mine.user_id AND op.archived_at IS NULL LEFT JOIN user_profiles other ON other.id=op.user_id WHERE c.status='active' AND (NOT EXISTS(SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active') OR EXISTS(SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active' AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active')))) AND lower(CASE WHEN c.kind='group' THEN COALESCE(g.name,'') ELSE COALESCE(other.display_name,'') END) LIKE lower(?) AND (? IS NULL OR c.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 5, 1),
    ),
    new DatabaseSearchProvider(
      "messages",
      db,
      `SELECT m.id,u.display_name title,substr(m.body,1,180) summary,COALESCE(g.name,'Conversa privada') context,m.created_at date,${score("m.body")} score,'/conversations?context='||m.conversation_id||'&message='||m.id href FROM messages m JOIN conversations c ON c.id=m.conversation_id AND c.status='active' JOIN conversation_participants cp ON cp.conversation_id=m.conversation_id AND cp.user_id=? AND cp.archived_at IS NULL JOIN user_profiles u ON u.id=m.sender_user_id LEFT JOIN groups g ON g.conversation_id=m.conversation_id WHERE m.deleted_at IS NULL AND (NOT EXISTS(SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active') OR EXISTS(SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE b.resource_type='conversation' AND b.resource_id=c.id AND b.status='active' AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active')))) AND lower(m.body) LIKE lower(?) AND (? IS NULL OR m.created_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 5, 1),
    ),
    new DatabaseSearchProvider(
      "groups",
      db,
      `SELECT g.id,g.name title,substr(g.description,1,180) summary,'Grupos' context,g.updated_at date,${score("g.name")} score,'/groups?context='||g.id href FROM groups g JOIN group_memberships gm ON gm.group_id=g.id AND gm.user_id=? AND gm.status='active' WHERE g.status='active' AND (NOT EXISTS(SELECT 1 FROM project_resource_bindings b WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active') OR EXISTS(SELECT 1 FROM project_resource_bindings b JOIN projects p ON p.id=b.project_id JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE b.resource_type='group' AND b.resource_id=g.id AND b.status='active' AND (p.owner_user_id=? OR wm.role IN ('owner','administrator') OR p.visibility IN ('workspace','organization','public') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active')))) AND (lower(g.name) LIKE lower(?) OR lower(g.description) LIKE lower(?)) AND (? IS NULL OR g.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 5, 2),
    ),
    new DatabaseSearchProvider(
      "projects",
      db,
      `SELECT p.id,p.name title,substr(COALESCE(NULLIF(p.code,''),p.description),1,180) summary,w.name context,p.updated_at date,${score("p.name")} score,'/projects/'||p.id href FROM projects p JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status!='deleted' JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE p.status!='archived' AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS (SELECT 1 FROM project_memberships px WHERE px.project_id=p.id AND px.user_id=? AND px.status='active' AND (px.expires_at IS NULL OR px.expires_at>CURRENT_TIMESTAMP)) OR EXISTS (SELECT 1 FROM project_team_participations ptx JOIN workspace_team_memberships tmx ON tmx.team_id=ptx.team_id AND tmx.user_id=? AND tmx.status='active' JOIN workspace_teams tx ON tx.id=ptx.team_id AND tx.status='active' WHERE ptx.project_id=p.id AND ptx.status='active')) AND (lower(p.name) LIKE lower(?) OR lower(COALESCE(p.code,'')) LIKE lower(?) OR lower(p.description) LIKE lower(?) OR EXISTS (SELECT 1 FROM project_metadata pm WHERE pm.project_id=p.id AND lower(pm.value) LIKE lower(?))) AND (? IS NULL OR p.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 4, 4),
    ),
    new DatabaseSearchProvider(
      "technical_contexts",
      db,
      `SELECT tc.id,tc.name title,substr(tc.description,1,180) summary,p.name context,tc.updated_at date,${score("tc.name")} score,'/projects/'||p.id||'#project-technical' href FROM technical_contexts tc JOIN projects p ON p.id=tc.project_id JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status!='deleted' JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' WHERE tc.archived_at IS NULL AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active')) AND (lower(tc.name) LIKE lower(?) OR lower(tc.description) LIKE lower(?)) AND (? IS NULL OR tc.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 4, 2),
    ),
    new DatabaseSearchProvider(
      "technical_items",
      db,
      `SELECT ti.id,ti.number||' · '||ti.title title,substr(COALESCE(NULLIF(ti.description,''),(SELECT tr.body FROM technical_responses tr WHERE tr.technical_item_id=ti.id AND tr.status='active' ORDER BY tr.created_at DESC LIMIT 1)),1,180) summary,p.name context,ti.updated_at date,${score("ti.title")} score,'/projects/'||p.id||'?technicalItem='||ti.id||'#project-technical' href FROM technical_items ti JOIN technical_contexts tc ON tc.id=ti.technical_context_id AND tc.archived_at IS NULL JOIN projects p ON p.id=ti.project_id JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status!='deleted' JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' LEFT JOIN user_profiles assignee ON assignee.id=ti.assignee_id WHERE ti.archived_at IS NULL AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active')) AND (lower(ti.title) LIKE lower(?) OR lower(ti.description) LIKE lower(?) OR lower(ti.number) LIKE lower(?) OR lower(ti.type) LIKE lower(?) OR lower(ti.status) LIKE lower(?) OR lower(COALESCE(assignee.display_name,'')) LIKE lower(?) OR EXISTS(SELECT 1 FROM technical_responses tr WHERE tr.technical_item_id=ti.id AND tr.status='active' AND lower(tr.body) LIKE lower(?))) AND (? IS NULL OR ti.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 4, 7),
    ),
    new DatabaseSearchProvider(
      "technical_reviews",
      db,
      `SELECT r.id,r.number||' · '||r.title title,substr(r.resource_display_name||COALESCE(' · V'||r.original_version_number,'')||' · '||r.status,1,180) summary,p.name context,r.updated_at date,${score("r.title")} score,'/projects/'||p.id||'?technicalReview='||r.id||'#project-technical' href
       FROM technical_reviews r JOIN technical_contexts tc ON tc.id=r.technical_context_id AND tc.archived_at IS NULL JOIN projects p ON p.id=r.project_id JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status!='deleted' JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active'
       WHERE (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active'))
       AND (lower(r.title) LIKE lower(?) OR lower(r.number) LIKE lower(?) OR lower(r.status) LIKE lower(?) OR lower(r.resource_display_name) LIKE lower(?) OR CAST(COALESCE(r.original_version_number,0) AS TEXT) LIKE ? OR EXISTS(SELECT 1 FROM technical_review_assignments ra JOIN user_profiles ru ON ru.id=ra.reviewer_id WHERE ra.review_id=r.id AND ra.status='active' AND lower(ru.display_name) LIKE lower(?)))
       AND (? IS NULL OR r.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 4, 6),
    ),
    new DatabaseSearchProvider(
      "technical_decisions",
      db,
      `SELECT d.id,d.number||' · '||upper(d.decision_type) title,substr(d.resource_display_name||COALESCE(' · V'||d.version_number,'')||CASE WHEN d.rationale<>'' THEN ' · '||d.rationale ELSE '' END,1,180) summary,p.name context,d.decided_at date,${score("d.number")} score,'/projects/'||p.id||'?technicalDecision='||d.id||'#project-technical' href
       FROM technical_decisions d JOIN projects p ON p.id=d.project_id JOIN workspace_contexts w ON w.id=p.workspace_id AND w.status!='deleted' JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id AND wm.user_id=? AND wm.status='active' JOIN user_profiles du ON du.id=d.decided_by
       WHERE (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS(SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams wt ON wt.id=tm.team_id AND wt.status='active' WHERE pt.project_id=p.id AND pt.status='active'))
       AND (lower(d.number) LIKE lower(?) OR lower(d.decision_type) LIKE lower(?) OR lower(d.resource_display_name) LIKE lower(?) OR CAST(COALESCE(d.version_number,0) AS TEXT) LIKE ? OR lower(du.display_name) LIKE lower(?) OR lower(d.rationale) LIKE lower(?))
       AND (? IS NULL OR d.decided_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 4, 6),
    ),
    new DatabaseSearchProvider(
      "communities",
      db,
      `SELECT c.id,c.name title,substr(c.description,1,180) summary,COALESCE(cc.name,'Comunidades') context,c.updated_at date,${score("c.name")}+CASE WHEN lower(cc.name) LIKE lower(?) THEN 25 ELSE 0 END+CASE WHEN EXISTS (SELECT 1 FROM community_tag_assignments sta JOIN community_tags st ON st.id=sta.tag_id AND st.status='active' WHERE sta.community_id=c.id AND lower(st.name) LIKE lower(?)) THEN 20 ELSE 0 END score,'/communities/'||c.slug href FROM communities c LEFT JOIN community_memberships cm ON cm.community_id=c.id AND cm.user_id=? LEFT JOIN community_category_assignments ca ON ca.community_id=c.id AND ca.is_primary=1 LEFT JOIN community_categories cc ON cc.id=ca.category_id AND cc.status='active' WHERE c.lifecycle_status='active' AND COALESCE(cm.status,'none')<>'banned' AND (c.owner_user_id=? OR cm.status='active' OR c.visibility IN ('public','restricted')) AND (lower(c.name) LIKE lower(?) OR lower(c.description) LIKE lower(?) OR lower(cc.name) LIKE lower(?) OR lower(c.language) LIKE lower(?) OR EXISTS (SELECT 1 FROM community_tag_assignments ta JOIN community_tags t ON t.id=ta.tag_id AND t.status='active' WHERE ta.community_id=c.id AND lower(t.name) LIKE lower(?))) AND (? IS NULL OR c.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => [
        q.term,
        `${q.term}%`,
        `%${q.term}%`,
        `%${q.term}%`,
        q.userId,
        q.userId,
        ...Array(5).fill(`%${q.term}%`),
        q.from ?? null,
        q.from ?? null,
      ],
    ),
    new DatabaseSearchProvider(
      "channels",
      db,
      `SELECT ch.id,'# '||ch.name title,substr(ch.description,1,180) summary,c.name context,ch.updated_at date,${score("ch.name")} score,'/communities/'||c.slug||'?tab=channels&channel='||ch.id href FROM community_channels ch JOIN communities c ON c.id=ch.community_id AND c.lifecycle_status='active' JOIN community_memberships cm ON cm.community_id=c.id AND cm.user_id=? AND cm.status='active' WHERE ch.status='active' AND (lower(ch.name) LIKE lower(?) OR lower(ch.description) LIKE lower(?)) AND (? IS NULL OR ch.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 1, 2),
    ),
    new DatabaseSearchProvider(
      "discussions",
      db,
      `SELECT d.id,d.title,substr(d.body,1,180) summary,c.name context,d.updated_at date,${score("d.title")} score,'/communities/'||c.slug||'?tab=discussions&discussion='||d.id href FROM community_discussions d JOIN communities c ON c.id=d.community_id AND c.lifecycle_status='active' JOIN community_memberships cm ON cm.community_id=c.id AND cm.user_id=? AND cm.status='active' WHERE d.deleted_at IS NULL AND d.status<>'removed' AND (lower(d.title) LIKE lower(?) OR lower(d.body) LIKE lower(?)) AND (? IS NULL OR d.updated_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 1, 2),
    ),
    new DatabaseSearchProvider(
      "community_content",
      db,
      `SELECT m.id,u.display_name title,substr(m.body,1,180) summary,c.name||' · # '||ch.name context,m.created_at date,${score("m.body")} score,'/communities/'||c.slug||'?tab=channels&channel='||ch.id href FROM messages m JOIN community_channels ch ON ch.conversation_id=m.conversation_id AND ch.status='active' JOIN communities c ON c.id=ch.community_id AND c.lifecycle_status='active' JOIN community_memberships cm ON cm.community_id=c.id AND cm.user_id=? AND cm.status='active' JOIN user_profiles u ON u.id=m.sender_user_id WHERE m.deleted_at IS NULL AND lower(m.body) LIKE lower(?) AND (? IS NULL OR m.created_at>=?) ORDER BY score DESC,date DESC LIMIT 50`,
      (q) => values(q, 1, 1),
    ),
    new DatabaseSearchProvider(
      "files",
      db,
      `
    WITH RECURSIVE folder_tree(file_id, folder_id) AS (
      SELECT id, folder_id FROM logical_files WHERE folder_id IS NOT NULL
      UNION ALL
      SELECT tree.file_id, folder.parent_folder_id
      FROM folder_tree tree
      JOIN cloud_folders folder ON folder.id=tree.folder_id
      WHERE folder.parent_folder_id IS NOT NULL
    )
    SELECT DISTINCT
      lf.id,
      lf.display_name title,
      upper(lf.extension)||' · '||u.display_name summary,
      COALESCE(fl.context_type,'NEXACT Cloud') context,
      lf.created_at date,
      ${score("lf.display_name")} score,
      CASE fl.context_type
        WHEN 'group' THEN '/groups?context='||fl.context_id
        WHEN 'conversation' THEN '/conversations?context='||fl.context_id
        WHEN 'project' THEN '/projects?context='||fl.context_id
        ELSE '/cloud?file='||lf.id
      END href
    FROM logical_files lf
    JOIN user_profiles u ON u.id=lf.owner_user_id
    LEFT JOIN file_links fl ON fl.file_id=lf.id AND fl.deleted_at IS NULL
    WHERE lf.status='active'
      AND (
        (lf.owner_user_id=? AND NOT EXISTS (SELECT 1 FROM cloud_spaces owner_space WHERE owner_space.id=lf.cloud_space_id AND owner_space.scope_type='project'))
        OR (
          EXISTS (
            SELECT 1 FROM cloud_shares allow_grant
            WHERE allow_grant.cloud_space_id=lf.cloud_space_id
              AND allow_grant.effect='allow'
              AND allow_grant.status='active'
              AND allow_grant.revoked_at IS NULL
              AND (allow_grant.expires_at IS NULL OR julianday(allow_grant.expires_at)>julianday('now'))
              AND (
                (allow_grant.resource_type='file' AND allow_grant.resource_id=lf.id)
                OR (
                  allow_grant.resource_type='folder'
                  AND allow_grant.inherit=1
                  AND allow_grant.resource_id IN (
                    SELECT folder_id FROM folder_tree WHERE file_id=lf.id
                  )
                )
              )
              AND (
                (allow_grant.grantee_type='user' AND allow_grant.grantee_id=?)
                OR (
                  allow_grant.grantee_type='group'
                  AND EXISTS (
                    SELECT 1 FROM group_memberships gm
                    WHERE gm.group_id=allow_grant.grantee_id
                      AND gm.user_id=?
                      AND gm.status='active'
                  )
                )
              )
          )
          AND NOT EXISTS (
            SELECT 1 FROM cloud_shares deny_grant
            WHERE deny_grant.cloud_space_id=lf.cloud_space_id
              AND deny_grant.effect='deny'
              AND deny_grant.status='active'
              AND deny_grant.revoked_at IS NULL
              AND (deny_grant.expires_at IS NULL OR julianday(deny_grant.expires_at)>julianday('now'))
              AND (
                (deny_grant.resource_type='file' AND deny_grant.resource_id=lf.id)
                OR (
                  deny_grant.resource_type='folder'
                  AND deny_grant.inherit=1
                  AND deny_grant.resource_id IN (
                    SELECT folder_id FROM folder_tree WHERE file_id=lf.id
                  )
                )
              )
              AND (
                (deny_grant.grantee_type='user' AND deny_grant.grantee_id=?)
                OR (
                  deny_grant.grantee_type='group'
                  AND EXISTS (
                    SELECT 1 FROM group_memberships gm
                    WHERE gm.group_id=deny_grant.grantee_id
                      AND gm.user_id=?
                      AND gm.status='active'
                  )
                )
              )
          )
        )
        OR (
          fl.context_type='conversation'
          AND EXISTS (
            SELECT 1 FROM conversation_participants cp
            JOIN conversations c ON c.id=cp.conversation_id
            WHERE cp.conversation_id=fl.context_id
              AND cp.user_id=?
              AND cp.archived_at IS NULL
              AND c.status='active'
          )
        )
        OR (
          fl.context_type='group'
          AND EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON g.id=gm.group_id
            WHERE gm.group_id=fl.context_id
              AND gm.user_id=?
              AND gm.status='active'
              AND g.status='active'
          )
        )
        OR (
          fl.context_type='project'
          AND EXISTS (
            SELECT 1 FROM projects p
            JOIN workspace_contexts w ON w.id=p.workspace_id
            JOIN workspace_memberships wm ON wm.workspace_id=p.workspace_id
            WHERE p.id=fl.context_id
              AND wm.user_id=?
              AND wm.status='active'
              AND p.status!='archived'
              AND w.status='active'
              AND (p.visibility IN ('workspace','organization','public') OR p.owner_user_id=? OR wm.role IN ('owner','administrator') OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.project_id=p.id AND pm.user_id=? AND pm.status='active' AND (pm.expires_at IS NULL OR pm.expires_at>CURRENT_TIMESTAMP)) OR EXISTS (SELECT 1 FROM project_team_participations pt JOIN workspace_team_memberships tm ON tm.team_id=pt.team_id AND tm.user_id=? AND tm.status='active' JOIN workspace_teams t ON t.id=pt.team_id AND t.status='active' WHERE pt.project_id=p.id AND pt.status='active'))
          )
        )
      )
      AND (
        lower(lf.display_name) LIKE lower(?)
        OR lower(lf.extension) LIKE lower(?)
        OR lower(lf.mime_type) LIKE lower(?)
      )
      AND (? IS NULL OR lf.created_at>=?)
    ORDER BY score DESC,date DESC
    LIMIT 50
  `,
      (q) => values(q, 11, 3),
    ),
  ];
}
