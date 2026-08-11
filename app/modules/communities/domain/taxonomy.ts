export type TaxonomyNode={id:string;parentId:string|null};
export function validateTaxonomy(nodes:readonly TaxonomyNode[],maxDepth=3):{valid:true}|{valid:false;reason:"self_parent"|"missing_parent"|"cycle"|"depth"}{
  const byId=new Map(nodes.map(node=>[node.id,node]));
  for(const node of nodes){
    if(node.parentId===node.id)return{valid:false,reason:"self_parent"};
    if(node.parentId&&!byId.has(node.parentId))return{valid:false,reason:"missing_parent"};
    const visited=new Set<string>([node.id]);let current=node,depth=1;
    while(current.parentId){if(visited.has(current.parentId))return{valid:false,reason:"cycle"};visited.add(current.parentId);const parent=byId.get(current.parentId);if(!parent)return{valid:false,reason:"missing_parent"};depth+=1;if(depth>maxDepth)return{valid:false,reason:"depth"};current=parent;}
  }
  return{valid:true};
}
