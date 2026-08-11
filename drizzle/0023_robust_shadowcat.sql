CREATE TABLE `community_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`parent_id` text,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`icon_ref` text,
	`position` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`language` text DEFAULT 'pt-BR' NOT NULL,
	`translations_json` text DEFAULT '{}' NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_categories_slug` ON `community_categories` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_community_categories_parent_status_position` ON `community_categories` (`parent_id`,`status`,`position`);--> statement-breakpoint
CREATE TABLE `community_category_assignments` (
	`community_id` text NOT NULL,
	`category_id` text NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `community_categories`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_category_assignment` ON `community_category_assignments` (`community_id`,`category_id`);--> statement-breakpoint
CREATE INDEX `idx_community_category_assignments_category_primary` ON `community_category_assignments` (`category_id`,`is_primary`,`community_id`);--> statement-breakpoint
CREATE TABLE `community_directory_stats` (
	`community_id` text PRIMARY KEY NOT NULL,
	`member_count` integer DEFAULT 0 NOT NULL,
	`message_count` integer DEFAULT 0 NOT NULL,
	`discussion_count` integer DEFAULT 0 NOT NULL,
	`activity_score` integer DEFAULT 0 NOT NULL,
	`last_activity_at` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_community_directory_stats_activity` ON `community_directory_stats` (`activity_score`,`last_activity_at`);--> statement-breakpoint
CREATE TABLE `community_discovery_metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`operation` text NOT NULL,
	`category_id` text,
	`result_count` integer DEFAULT 0 NOT NULL,
	`latency_ms` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_community_discovery_metrics_operation_created` ON `community_discovery_metrics` (`operation`,`created_at`);--> statement-breakpoint
CREATE TABLE `community_tag_assignments` (
	`community_id` text NOT NULL,
	`tag_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `community_tags`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_tag_assignment` ON `community_tag_assignments` (`community_id`,`tag_id`);--> statement-breakpoint
CREATE INDEX `idx_community_tag_assignments_tag_community` ON `community_tag_assignments` (`tag_id`,`community_id`);--> statement-breakpoint
CREATE TABLE `community_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`language` text DEFAULT 'pt-BR' NOT NULL,
	`metadata_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_community_tags_slug` ON `community_tags` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_community_tags_status_name` ON `community_tags` (`status`,`name`);--> statement-breakpoint
CREATE TABLE `platform_admin_assignments` (
	`user_id` text PRIMARY KEY NOT NULL,
	`role` text DEFAULT 'taxonomy_admin' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`expires_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `communities` ADD `is_featured` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `communities` ADD `featured_at` text;--> statement-breakpoint
CREATE INDEX `idx_communities_featured_visibility` ON `communities` (`is_featured`,`visibility`,`lifecycle_status`,`updated_at`);
--> statement-breakpoint
INSERT INTO community_categories (id,parent_id,slug,name,description,position,status,language,translations_json,metadata_json,created_at,updated_at) VALUES
('00000000-0000-4000-8000-000000000001',NULL,'general','Conhecimento técnico','Categoria geral evolutiva',0,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000010',NULL,'engenharia-civil','Engenharia Civil','Engenharia e construção civil',10,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000020',NULL,'arquitetura','Arquitetura','Projeto, interiores e paisagismo',20,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000030',NULL,'cad','CAD','Desenho assistido por computador',30,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000040',NULL,'bim','BIM','Modelagem da informação da construção',40,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000050',NULL,'topografia','Topografia','Levantamento e representação territorial',50,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000060',NULL,'seguranca-do-trabalho','Segurança do Trabalho','Segurança aplicada ao ambiente profissional',60,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000070',NULL,'gestao-de-obras','Gestão de Obras','Planejamento e execução de obras',70,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000080',NULL,'tecnologia-construcao','Tecnologia aplicada à construção','Tecnologia para o setor construtivo',80,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000010','estruturas','Estruturas','Estruturas e sistemas resistentes',10,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000010','geotecnia','Geotecnia','Solos e fundações',20,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000010','saneamento','Saneamento','Sistemas de saneamento',30,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000010','infraestrutura','Infraestrutura','Infraestrutura urbana e territorial',40,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000015','00000000-0000-4000-8000-000000000010','instalacoes','Instalações','Instalações prediais',50,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000020','projeto-arquitetonico','Projeto','Projeto arquitetônico',10,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000022','00000000-0000-4000-8000-000000000020','interiores','Interiores','Arquitetura de interiores',20,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000023','00000000-0000-4000-8000-000000000020','paisagismo','Paisagismo','Projeto da paisagem',30,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000051','00000000-0000-4000-8000-000000000050','gnss','GNSS','Posicionamento por satélite',10,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000052','00000000-0000-4000-8000-000000000050','georreferenciamento','Georreferenciamento','Referenciamento territorial',20,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000053','00000000-0000-4000-8000-000000000050','drones','Drones','Aerolevantamento e drones',30,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('00000000-0000-4000-8000-000000000054','00000000-0000-4000-8000-000000000050','terraplenagem','Terraplenagem','Modelagem e movimentação de terra',40,'active','pt-BR','{}','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
--> statement-breakpoint
INSERT INTO community_tags (id,slug,name,status,language,metadata_json,created_at,updated_at) VALUES
('10000000-0000-4000-8000-000000000001','gnss','GNSS','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000002','drones','Drones','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000003','georreferenciamento','Georreferenciamento','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000004','terraplenagem','Terraplenagem','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000005','estruturas','Estruturas','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000006','bim','BIM','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000007','cad','CAD','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('10000000-0000-4000-8000-000000000008','gestao-de-obras','Gestão de Obras','active','pt-BR','{}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
--> statement-breakpoint
INSERT INTO community_category_assignments (community_id,category_id,is_primary,created_at)
SELECT c.id,COALESCE((SELECT cc.id FROM community_categories cc WHERE cc.slug=CASE c.category_id WHEN 'engineering' THEN 'engenharia-civil' WHEN 'cad-bim' THEN 'bim' WHEN 'topography' THEN 'topografia' ELSE c.category_id END LIMIT 1),'00000000-0000-4000-8000-000000000001'),1,CURRENT_TIMESTAMP FROM communities c;
--> statement-breakpoint
INSERT INTO community_directory_stats (community_id,member_count,message_count,discussion_count,activity_score,last_activity_at,updated_at)
SELECT c.id,(SELECT COUNT(*) FROM community_memberships m WHERE m.community_id=c.id AND m.status='active'),(SELECT COUNT(*) FROM messages m JOIN community_channels ch ON ch.conversation_id=m.conversation_id WHERE ch.community_id=c.id AND m.deleted_at IS NULL),(SELECT COUNT(*) FROM community_discussions d WHERE d.community_id=c.id AND d.deleted_at IS NULL),0,c.updated_at,CURRENT_TIMESTAMP FROM communities c;
--> statement-breakpoint
CREATE TRIGGER trg_community_membership_stats_insert AFTER INSERT ON community_memberships BEGIN UPDATE community_directory_stats SET member_count=(SELECT COUNT(*) FROM community_memberships WHERE community_id=NEW.community_id AND status='active'),updated_at=CURRENT_TIMESTAMP WHERE community_id=NEW.community_id; END;
--> statement-breakpoint
CREATE TRIGGER trg_community_membership_stats_update AFTER UPDATE OF status ON community_memberships BEGIN UPDATE community_directory_stats SET member_count=(SELECT COUNT(*) FROM community_memberships WHERE community_id=NEW.community_id AND status='active'),updated_at=CURRENT_TIMESTAMP WHERE community_id=NEW.community_id; END;
--> statement-breakpoint
CREATE TRIGGER trg_community_message_stats_insert AFTER INSERT ON messages WHEN EXISTS (SELECT 1 FROM community_channels ch WHERE ch.conversation_id=NEW.conversation_id) BEGIN UPDATE community_directory_stats SET message_count=message_count+1,activity_score=activity_score+1,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=(SELECT community_id FROM community_channels WHERE conversation_id=NEW.conversation_id); END;
--> statement-breakpoint
CREATE TRIGGER trg_community_discussion_stats_insert AFTER INSERT ON community_discussions BEGIN UPDATE community_directory_stats SET discussion_count=discussion_count+1,activity_score=activity_score+5,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=NEW.community_id; END;
--> statement-breakpoint
CREATE TRIGGER trg_community_reply_stats_insert AFTER INSERT ON community_discussion_replies BEGIN UPDATE community_directory_stats SET activity_score=activity_score+2,last_activity_at=NEW.created_at,updated_at=NEW.created_at WHERE community_id=(SELECT community_id FROM community_discussions WHERE id=NEW.discussion_id); END;
--> statement-breakpoint
PRAGMA optimize;
