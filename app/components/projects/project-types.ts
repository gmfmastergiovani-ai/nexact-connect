export interface ProjectView {
  id:string;workspaceId:string;workspaceName:string;name:string;code:string|null;description:string;type:string;primaryDiscipline:string;relatedDisciplines:string[];
  responsibleUserId:string|null;responsibleName:string|null;status:"draft"|"active"|"on_hold"|"completed"|"archived";visibility:string;language:string;timezone:string;
  startDate:string|null;targetDate:string|null;completedAt:string|null;cloudRootFolderId:string|null;metadata:Record<string,string>;updatedAt:string;createdAt:string;archivedAt:string|null;
  capabilities:{view:boolean;edit:boolean;archive:boolean;manage:boolean};
}
export type ProjectsResponse={data:{items:ProjectView[];nextCursor:string|null}};
export type ProjectResponse={data:{project:ProjectView}};

export const STATUS_LABEL:Record<string,string>={draft:"Rascunho",active:"Em andamento",on_hold:"Em espera",completed:"Concluído",archived:"Arquivado"};
export const TYPE_LABEL:Record<string,string>={design:"Projeto",construction:"Construção",inspection:"Inspeção",survey:"Levantamento",study:"Estudo",other:"Outro"};
export const DISCIPLINE_LABEL:Record<string,string>={architecture:"Arquitetura",structures:"Estruturas",hydraulics:"Hidráulica",electrical:"Elétrica",topography:"Topografia",geotechnics:"Geotecnia",infrastructure:"Infraestrutura",sanitation:"Saneamento",multidisciplinary:"Multidisciplinar"};
