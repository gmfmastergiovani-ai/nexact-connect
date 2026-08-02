import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getDb(connection: D1Database) {
  return drizzle(connection, { schema });
}
