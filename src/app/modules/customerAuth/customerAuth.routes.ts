// // src/customerAuth/customerAuth.routes.ts
// //
// // All customer routes are prefixed with /api/v1/customer
// // resolveStore runs first on every route — identifies the store from subdomain
// // customerAuthMiddleware runs on protected routes — verifies the token

// import { Router }                   from "express";
// import * as customerAuthController  from "./customerAuth.controller";
// import { customerAuthMiddleware } from "../../middlewares/customerAuth.middleware";
// import { resolveStore } from "../../middlewares/resolveStore";

// const router = Router();

// // resolveStore runs on ALL customer routes
// // It reads x-subdomain header and attaches req.store
// router.use(resolveStore);

// // ── Public routes (no token needed) ──────────────────────────────────────────
// router.post("/signup", customerAuthController.signup);
// router.post("/signin",    customerAuthController.signin);

// // ── Protected routes (token required) ────────────────────────────────────────
// router.get("/profile",   customerAuthMiddleware, customerAuthController.getProfile);

// export const customerRoutes = router;