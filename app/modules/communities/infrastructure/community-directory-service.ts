import { ForbiddenError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import { validateTaxonomy } from "../domain/taxonomy";

type DirectorySort = "relevance" | "recent" | "name" | "activity";
type DirectoryFilters = {
  q?: string; category?: string; language?: string; visibility?: string;
  membership?: string; trust?: string; sort?: string; cursor?: string; limit?: number; featured?: boolean;
};

type DirectoryRow = {
  id:string; ownerUserId:string; name:string; slug:string; description:string; categoryId:string|null;
  categorySlug:string|null; categoryName:string|null; language:string; visibility:string; lifecycleStatus:string;
  trustStatus:string; isFeatured:number; createdAt:string; updatedAt:string; memberCount:number; activityScore:number;
  lastActivityAt:string|null; membershipStatus:string|null; membershipRole:string|null; tags:string|null; relevance:number;
};

const SAFE_SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LANG=/^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const clean=(value:unknown,label:string,max:number)=>{if(typeof value!=="string")throw new ValidationError(`${label} is required`);const next=value.normalize("NFKC").replace(/\s+/g," ").trim();if(!next||next.length>max)throw new ValidationError(`${label} is invalid`);return next;};
const slug=(value:string)=>value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80);
const encode=(offset:number)=>btoa(JSON.stringify({offset}));
const decode=(cursor?:string)=>{if(!cursor)return 0;try{const value=JSON.parse(atob(cursor));return Number.isInteger(value.offset)&&value.offset>=0&&value.offset<=10_000?value.offset:0;}catch{return 0;}};

export class CommunityDirectoryService {
  constructor(private readonly db:D1Database) {}

  async categories(userId:string) {
    const started=Date.now();
    const rows=await this.db.prepare(`WITH visible AS (
      SELECT c.id FROM communities c LEFT JOIN community_memberships m ON m.community_id=c.id AND m.user_id=?
      WHERE c.lifecycle_status='active' AND (c.owner_user_id=? OR m.status='active' OR (c.visibility IN ('public','restricted') AND COALESCE(m.status,'none')<>'banned'))
    ) SELECT cc.id,cc.parent_id parentId,cc.slug,cc.name,cc.description,cc.icon_ref iconRef,cc.position,cc.status,cc.language,
      COUNT(DISTINCT CASE WHEN a.community_id IN (SELECT id FROM visible) THEN a.community_id END) communityCount
      FROM community_categories cc LEFT JOIN community_category_assignments a ON a.category_id=cc.id
      WHERE cc.status='active' GROUP BY cc.id ORDER BY cc.parent_id IS NOT NULL,cc.position,cc.name`).bind(userId,userId).all<Record<string,unknown>>();
    await this.metric(userId,"categories",null,rows.results.length,Date.now()-started);
    return {items:rows.results,maxDepth:3,taxonomyVersion:"2026.08",evolutive:true};
  }

  async directory(userId:string, raw:DirectoryFilters) {
    const started=Date.now();
    const q=(raw.q??"").normalize("NFKC").replace(/\s+/g," ").trim();
    if(q&&q.length<2)throw new ValidationError("A pesquisa deve conter ao menos 2 caracteres");
    if(q.length>120)throw new ValidationError("A pesquisa deve conter no máximo 120 caracteres");
    const limit=Math.min(Math.max(Number(raw.limit)||18,1),30),offset=decode(raw.cursor);
    const sort=(raw.sort??(q?"relevance":"activity")) as DirectorySort;
    if(!["relevance","recent","name","activity"].includes(sort))throw new ValidationError("Ordenação inválida");
    const where=["c.lifecycle_status='active'",`(c.owner_user_id=? OR m.status='active' OR (c.visibility IN ('public','restricted') AND COALESCE(m.status,'none')<>'banned'))`];
    const binds:unknown[]=[userId,userId];
    if(q){where.push("(lower(c.name) LIKE lower(?) OR lower(c.description) LIKE lower(?) OR lower(cc.name) LIKE lower(?) OR EXISTS (SELECT 1 FROM community_tag_assignments qa JOIN community_tags qt ON qt.id=qa.tag_id AND qt.status='active' WHERE qa.community_id=c.id AND lower(qt.name) LIKE lower(?)))");binds.push(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`);}
    if(raw.category){where.push(`a.category_id IN (WITH RECURSIVE descendants(id) AS (SELECT id FROM community_categories WHERE status='active' AND (id=? OR slug=?) UNION ALL SELECT child.id FROM community_categories child JOIN descendants parent ON child.parent_id=parent.id WHERE child.status='active') SELECT id FROM descendants)`);binds.push(raw.category,raw.category);}
    if(raw.language){if(!LANG.test(raw.language))throw new ValidationError("Idioma inválido");where.push("c.language=?");binds.push(raw.language);}
    if(raw.visibility){if(!["public","restricted","private"].includes(raw.visibility))throw new ValidationError("Visibilidade inválida");where.push("c.visibility=?");binds.push(raw.visibility);}
    if(raw.membership){if(!["participating","administering","none"].includes(raw.membership))throw new ValidationError("Participação inválida");where.push(raw.membership==="participating"?"m.status='active'":raw.membership==="administering"?"m.status='active' AND m.role IN ('owner','administrator')":"m.id IS NULL");}
    if(raw.trust){if(!["official","verified"].includes(raw.trust))throw new ValidationError("Confiança inválida");where.push("c.trust_status=?");binds.push(raw.trust);}
    if(raw.featured)where.push("c.is_featured=1");
    const relevance=q?`(CASE WHEN lower(c.name)=lower(?) THEN 100 WHEN lower(c.name) LIKE lower(?) THEN 75 WHEN lower(c.name) LIKE lower(?) THEN 60 ELSE 0 END + CASE WHEN lower(cc.name) LIKE lower(?) THEN 25 ELSE 0 END + CASE WHEN EXISTS (SELECT 1 FROM community_tag_assignments sa JOIN community_tags st ON st.id=sa.tag_id WHERE sa.community_id=c.id AND lower(st.name) LIKE lower(?)) THEN 20 ELSE 0 END + CASE c.trust_status WHEN 'official' THEN 12 WHEN 'verified' THEN 6 ELSE 0 END + CASE WHEN m.status='active' THEN 10 ELSE 0 END + MIN(COALESCE(s.activity_score,0),20))`:`(CASE c.trust_status WHEN 'official' THEN 12 WHEN 'verified' THEN 6 ELSE 0 END + CASE WHEN m.status='active' THEN 10 ELSE 0 END + MIN(COALESCE(s.activity_score,0),20))`;
    const scoreBinds=q?[q,`${q}%`,`%${q}%`,`%${q}%`,`%${q}%`]:[];
    const orders={relevance:"relevance DESC,c.updated_at DESC,c.id",recent:"c.created_at DESC,c.id",name:"c.name COLLATE NOCASE,c.id",activity:"COALESCE(s.activity_score,0) DESC,COALESCE(s.last_activity_at,c.updated_at) DESC,c.id"};
    const sql=`SELECT c.id,c.owner_user_id ownerUserId,c.name,c.slug,c.description,a.category_id categoryId,cc.slug categorySlug,cc.name categoryName,c.language,c.visibility,c.lifecycle_status lifecycleStatus,c.trust_status trustStatus,c.is_featured isFeatured,c.created_at createdAt,c.updated_at updatedAt,COALESCE(s.member_count,0) memberCount,COALESCE(s.activity_score,0) activityScore,s.last_activity_at lastActivityAt,m.status membershipStatus,m.role membershipRole,GROUP_CONCAT(DISTINCT t.name) tags,${relevance} relevance FROM communities c LEFT JOIN community_memberships m ON m.community_id=c.id AND m.user_id=? LEFT JOIN community_category_assignments a ON a.community_id=c.id AND a.is_primary=1 LEFT JOIN community_categories cc ON cc.id=a.category_id AND cc.status='active' LEFT JOIN community_tag_assignments ta ON ta.community_id=c.id LEFT JOIN community_tags t ON t.id=ta.tag_id AND t.status='active' LEFT JOIN community_directory_stats s ON s.community_id=c.id WHERE ${where.join(" AND ")} GROUP BY c.id ORDER BY ${orders[sort]} LIMIT ? OFFSET ?`;
    const rows=await this.db.prepare(sql).bind(...scoreBinds,...binds,limit+1,offset).all<DirectoryRow>();
    const items=rows.results.slice(0,limit).map(row=>({...row,isFeatured:Boolean(row.isFeatured),tags:row.tags?row.tags.split(","):[]}));
    await this.metric(userId,q?"search":"directory",raw.category??null,items.length,Date.now()-started);
    return {items,nextCursor:rows.results.length>limit?encode(offset+limit):null,sort,explanation:"relevância = texto + confiança institucional controlada + participação + atividade agregada limitada; sem IA ou perfilamento"};
  }

  async sections(userId:string){
    const [featured,recent,mine]=await Promise.all([
      this.directory(userId,{featured:true,sort:"activity",limit:6}),this.directory(userId,{sort:"recent",limit:6}),this.directory(userId,{membership:"participating",sort:"activity",limit:6}),
    ]);
    return {featured,recent,mine};
  }

  async autocomplete(userId:string,q:string){
    const result=await this.directory(userId,{q,sort:"relevance",limit:8});
    return {items:result.items.map(item=>({id:item.id,label:item.name,category:item.categoryName,href:`/communities/${item.slug}`}))};
  }

  async related(userId:string,communityId:string){
    const source=await this.db.prepare("SELECT a.category_id categoryId FROM communities c JOIN community_category_assignments a ON a.community_id=c.id AND a.is_primary=1 LEFT JOIN community_memberships m ON m.community_id=c.id AND m.user_id=? WHERE c.id=? AND c.lifecycle_status='active' AND (c.owner_user_id=? OR m.status='active' OR (c.visibility IN ('public','restricted') AND COALESCE(m.status,'none')<>'banned'))").bind(userId,communityId,userId).first<{categoryId:string}>();
    if(!source)throw new NotFoundError("Community");
    const result=await this.directory(userId,{category:source.categoryId,sort:"relevance",limit:8});
    return {items:result.items.filter(item=>item.id!==communityId).slice(0,6),basis:["categoria","subcategoria","tags"]};
  }

  async createCategory(userId:string,raw:Record<string,unknown>,correlationId:string){
    await this.requireAdmin(userId);const name=clean(raw.name,"Name",80),categorySlug=raw.slug?slug(clean(raw.slug,"Slug",80)):slug(name);if(!SAFE_SLUG.test(categorySlug))throw new ValidationError("Slug inválido");const parentId=typeof raw.parentId==="string"&&raw.parentId?raw.parentId:null;await this.assertParent(parentId,null);const now=new Date().toISOString(),id=crypto.randomUUID();await this.validateTree({id,parentId});
    await this.db.batch([this.db.prepare("INSERT INTO community_categories (id,parent_id,slug,name,description,icon_ref,position,status,language,translations_json,metadata_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'active',?,'{}','{}',?,?)").bind(id,parentId,categorySlug,name,typeof raw.description==="string"?raw.description.slice(0,500):"",typeof raw.iconRef==="string"?raw.iconRef.slice(0,80):null,Number(raw.position)||0,typeof raw.language==="string"&&LANG.test(raw.language)?raw.language:"pt-BR",now,now),this.audit(userId,"community.category.created",id,correlationId)]);return this.category(id);
  }

  async updateCategory(userId:string,id:string,raw:Record<string,unknown>,correlationId:string){
    await this.requireAdmin(userId);const current=await this.category(id);const parentId:string|null=raw.parentId===undefined?(typeof current.parentId==="string"?current.parentId:null):typeof raw.parentId==="string"&&raw.parentId?raw.parentId:null;await this.assertParent(parentId,id);await this.validateTree({id,parentId});const name=raw.name===undefined?String(current.name):clean(raw.name,"Name",80),status=raw.status===undefined?String(current.status):String(raw.status);if(!["active","archived"].includes(status))throw new ValidationError("Status inválido");await this.db.batch([this.db.prepare("UPDATE community_categories SET parent_id=?,name=?,description=?,position=?,status=?,updated_at=? WHERE id=?").bind(parentId,name,raw.description===undefined?String(current.description):String(raw.description).slice(0,500),raw.position===undefined?Number(current.position):Number(raw.position)||0,status,new Date().toISOString(),id),this.audit(userId,"community.category.updated",id,correlationId)]);return this.category(id);
  }

  private async category(id:string){const row=await this.db.prepare("SELECT id,parent_id parentId,slug,name,description,icon_ref iconRef,position,status,language,created_at createdAt,updated_at updatedAt FROM community_categories WHERE id=?").bind(id).first<Record<string,unknown>>();if(!row)throw new NotFoundError("Category");return row;}
  private async assertParent(parentId:string|null,selfId:string|null){if(!parentId)return;if(parentId===selfId)throw new ValidationError("Categoria não pode ser pai de si mesma");const chain=await this.db.prepare("WITH RECURSIVE ancestors(id,depth) AS (SELECT id,1 FROM community_categories WHERE id=? AND status='active' UNION ALL SELECT c.parent_id,depth+1 FROM community_categories c JOIN ancestors a ON c.id=a.id WHERE c.parent_id IS NOT NULL AND depth<4) SELECT id,MAX(depth) depth FROM ancestors").bind(parentId).first<{id:string;depth:number}>();if(!chain?.id)throw new ValidationError("Categoria pai inválida");if(Number(chain.depth)>=3)throw new ValidationError("Profundidade máxima da taxonomia excedida");if(selfId){const cycle=await this.db.prepare("WITH RECURSIVE descendants(id) AS (SELECT id FROM community_categories WHERE parent_id=? UNION ALL SELECT c.id FROM community_categories c JOIN descendants d ON c.parent_id=d.id) SELECT 1 found FROM descendants WHERE id=? LIMIT 1").bind(selfId,parentId).first();if(cycle)throw new ValidationError("Ciclo de categorias não permitido");}}
  private async validateTree(proposed:{id:string;parentId:string|null}){const rows=await this.db.prepare("SELECT id,parent_id parentId FROM community_categories WHERE status='active' AND id<>?").bind(proposed.id).all<{id:string;parentId:string|null}>();const result=validateTaxonomy([...rows.results,proposed],3);if(!result.valid)throw new ValidationError(`Taxonomia inválida: ${result.reason}`);}
  private async requireAdmin(userId:string){const row=await this.db.prepare("SELECT 1 ok FROM platform_admin_assignments WHERE user_id=? AND status='active' AND (expires_at IS NULL OR expires_at>?) AND role IN ('taxonomy_admin','platform_admin')").bind(userId,new Date().toISOString()).first();if(!row)throw new ForbiddenError("Trusted administrative context required");}
  private metric(userId:string,operation:string,categoryId:string|null,resultCount:number,latencyMs:number){return this.db.prepare("INSERT INTO community_discovery_metrics (id,user_id,operation,category_id,result_count,latency_ms,created_at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),userId,operation,categoryId,resultCount,latencyMs,new Date().toISOString()).run().then(()=>undefined);}
  private audit(userId:string,action:string,resourceId:string,correlationId:string){return this.db.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json) VALUES (?,?,?,'community_category',?,'success',?,'connect-api','{}')").bind(crypto.randomUUID(),userId,action,resourceId,correlationId);}
}
