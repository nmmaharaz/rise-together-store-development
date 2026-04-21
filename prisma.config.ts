// import "dotenv/config";
// import { defineConfig } from "prisma/config";

// if (!process.env.DATABASE_URL) {
//   throw new Error("DATABASE_URL is not defined");
// }

// export default defineConfig({
//   schema: "prisma/schema.prisma",

//   datasource: {
//     url: process.env.DATABASE_URL,
//   },

//   migrations: {
//     path: "prisma/migrations",
//     seed: "npx tsx prisma/seed.ts",
//   },
// });

import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
    // seed: "npx tsx prisma/admin-seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
