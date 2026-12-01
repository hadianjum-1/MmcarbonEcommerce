import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@prisma/config";

const envLocalPath = path.join(process.cwd(), ".env.local");
if (!process.env.DATABASE_URL && fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

function normalizeSslMode(url: string): string {
  if (!url.includes("uselibpqcompat=")) {
    return url.replace(
      /([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/g,
      "$1sslmode=verify-full"
    );
  }
  return url;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: normalizeSslMode(
      process.env.DATABASE_URL || "postgresql://user:pass@localhost:5432/db"
    ),
  },
});
