import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const [databasePath,migrationPath]=process.argv.slice(2);
if(!databasePath||!migrationPath)throw new Error("usage: apply-local-migration <database> <migration>");
const db=new DatabaseSync(databasePath),sql=await readFile(migrationPath,"utf8");
for(const statement of sql.split("--> statement-breakpoint").map(value=>value.trim()).filter(Boolean))db.exec(statement);
console.log(db.prepare("SELECT count(*) count FROM sqlite_master WHERE name LIKE 'technical_%'").get());
db.close();
