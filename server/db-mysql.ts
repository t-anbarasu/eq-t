import { drizzle } from "drizzle-orm/mysql2";
// @ts-ignore - mysql2 types are included in the package
import mysql from "mysql2/promise";
import * as schema from "../shared/schema-mysql";

// MySQL connection for production deployment
// Set MYSQL_URL environment variable with your MySQL connection string
// Format: mysql://user:password@host:port/database

if (!process.env.MYSQL_URL) {
  throw new Error(
    "MYSQL_URL must be set for MySQL database connection.",
  );
}

export const pool = mysql.createPool(process.env.MYSQL_URL);
export const db = drizzle(pool, { schema, mode: "default" });
