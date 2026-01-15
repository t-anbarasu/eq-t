import { defineConfig } from "drizzle-kit";

if (!process.env.MYSQL_URL) {
  throw new Error("MYSQL_URL must be set for MySQL database configuration");
}

export default defineConfig({
  out: "./migrations-mysql",
  schema: "./shared/schema-mysql.ts",
  dialect: "mysql",
  dbCredentials: {
    url: process.env.MYSQL_URL,
  },
});
