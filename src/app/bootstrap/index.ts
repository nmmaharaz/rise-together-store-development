import { prisma } from "../lib/prisma";
import { ensureSuperAdmin } from "./ensureSuperAdmin";

export async function bootstrapApp() {
  await prisma.$connect();
  console.log("Database connected");

  await ensureSuperAdmin();
}
