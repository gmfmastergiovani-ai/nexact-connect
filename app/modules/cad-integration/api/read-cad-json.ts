import { ValidationError } from "@/app/core/http/errors";

export async function readCadJson(request:Request):Promise<Record<string,unknown>>{
  const value:unknown=await request.json().catch(()=>null);
  if(!value||typeof value!=="object"||Array.isArray(value))throw new ValidationError("CAD request body must be a JSON object");
  return value as Record<string,unknown>;
}
