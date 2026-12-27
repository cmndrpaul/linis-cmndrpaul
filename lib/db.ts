import "server-only";
import { neon } from "@neondatabase/serverless";
/** Tagged template: values are always sent as parameters, never joined into the SQL. */
export const sql = neon(process.env.DATABASE_URL!);
