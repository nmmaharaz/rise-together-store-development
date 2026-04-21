// src/types/express.d.ts
import "express";
import { User } from "@prisma/client";

declare global {
  namespace Express {
    interface User {
      userId: string;
      email?: string;
      role?: string;
      customerStoreId?: string;
    }

    interface Request {
      user?: User;

      store?: {
        id: string;
        name: string;
        subdomain?: string;
      } | null;
    }
  }
  
}
