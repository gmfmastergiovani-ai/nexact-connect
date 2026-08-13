export const TECHNICAL_ITEM_TYPES=["comment","issue","request","review"] as const;
export const TECHNICAL_PRIORITIES=["low","normal","high","critical"] as const;
export const TECHNICAL_STATUSES=["open","in_progress","closed","cancelled"] as const;
export const TECHNICAL_RESOURCE_TYPES=["project","file","file_version","folder"] as const;
export type TechnicalItemType=(typeof TECHNICAL_ITEM_TYPES)[number];
export type TechnicalPriority=(typeof TECHNICAL_PRIORITIES)[number];
export type TechnicalStatus=(typeof TECHNICAL_STATUSES)[number];
export type TechnicalResourceType=(typeof TECHNICAL_RESOURCE_TYPES)[number];
export type TechnicalCapability="VIEW_TECHNICAL_CONTEXT"|"CREATE_TECHNICAL_ITEM"|"EDIT_TECHNICAL_ITEM"|"ASSIGN_TECHNICAL_ITEM"|"CHANGE_TECHNICAL_STATUS"|"ARCHIVE_TECHNICAL_ITEM";
export const TECHNICAL_TRANSITIONS:Readonly<Record<TechnicalStatus,readonly TechnicalStatus[]>>={open:["in_progress","closed","cancelled"],in_progress:["open","closed","cancelled"],closed:[],cancelled:[]};
export function canTransitionTechnicalItem(from:TechnicalStatus,to:TechnicalStatus){return TECHNICAL_TRANSITIONS[from].includes(to);}

