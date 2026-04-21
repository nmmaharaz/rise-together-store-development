// // src/customerAuth/customerAuth.service.ts
// //
// // Handles register and login for store customers.
// // Every function is scoped to a storeId — customers from
// // different stores are completely isolated from each other.

// import bcrypt      from "bcrypt";
// import jwt         from "jsonwebtoken";
// import httpStatus  from "http-status";
// import { prisma } from "../../lib/prisma";
// import ApiError from "../../../utils/apiErrors";

// // ─── Types ────────────────────────────────────────────────────────────────────

// type RegisterInput = {
//   email:    string;
//   password: string;
//   name?:    string;
// };

// type LoginInput = {
//   email:    string;
//   password: string;
// };

// // What gets encoded in the customer JWT
// type CustomerTokenPayload = {
//   userId:          string;
//   email:           string;
//   role:            "CUSTOMER";
//   customerStoreId: string;   // ← this is what makes it a store-scoped token
// };

// // ─── Helpers ──────────────────────────────────────────────────────────────────

// function generateCustomerToken(payload: CustomerTokenPayload): string {
//   return jwt.sign(payload, process.env.JWT_SECRET as string, {
//     expiresIn: "7d",
//   });
// }

// const CUSTOMER_ROLE_NAME = "CUSTOMER";

// // Get or create the CUSTOMER role
// // This ensures the role exists without you having to seed it manually
// async function getCustomerRole() {
//   const role = await prisma.role.upsert({
//     where:  { name: CUSTOMER_ROLE_NAME },
//     update: {},
//     create: { name: CUSTOMER_ROLE_NAME },
//   });
//   return role;
// }

// // ─── Register ─────────────────────────────────────────────────────────────────

// export async function registerCustomer(
//   input: RegisterInput,
//   storeId: string       // comes from req.store.id set by resolveStore middleware
// ) {
//   // Check if email already exists in THIS store
//   // Same email is allowed in different stores — that's the point of @@unique([email, customerStoreId])
//   const existingUser = await prisma.user.findUnique({
//     where: {
//       email_customerStoreId: {   // this is the compound unique index name Prisma generates
//         email:           input.email,
//         customerStoreId: storeId,
//       },
//     },
//   });

//   if (existingUser) {
//     throw new ApiError(httpStatus.CONFLICT, "Email already registered in this store");
//   }

//   const hashedPassword = await bcrypt.hash(input.password, 10);
//   const customerRole   = await getCustomerRole();

//   const user = await prisma.user.create({
//     data: {
//       email:           input.email,
//       password:        hashedPassword,
//       name:            input.name,
//       roleId:          customerRole.id,
//       customerStoreId: storeId,    // ← scoped to this store
//       isActive:        true,
//       emailVerified:   false,
//     },
//     select: {
//       id:              true,
//       email:           true,
//       name:            true,
//       customerStoreId: true,
//     },
//   });

//   // Generate token immediately so customer is logged in after register
//   const token = generateCustomerToken({
//     userId:          user.id,
//     email:           user.email,
//     role:            "CUSTOMER",
//     customerStoreId: storeId,
//   });

//   return { user, token };
// }

// // ─── Login ────────────────────────────────────────────────────────────────────

// export async function loginCustomer(
//   input: LoginInput,
//   storeId: string       // comes from req.store.id set by resolveStore middleware
// ) {
//   // Find user by email + storeId — NOT just email
//   // This ensures vendor-a's customer can't accidentally log into vendor-b
//   const user = await prisma.user.findUnique({
//     where: {
//       email_customerStoreId: {
//         email:           input.email,
//         customerStoreId: storeId,
//       },
//     },
//   });

//   if (!user) {
//     // Don't say "email not found" — that leaks info
//     throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
//   }

//   if (!user.isActive || user.isDeleted) {
//     throw new ApiError(httpStatus.FORBIDDEN, "Account is inactive");
//   }

//   const passwordMatch = await bcrypt.compare(input.password, user.password);
//   if (!passwordMatch) {
//     throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
//   }

//   const token = generateCustomerToken({
//     userId:          user.id,
//     email:           user.email,
//     role:            "CUSTOMER",
//     customerStoreId: storeId,   // ← store is baked into the token
//   });

//   return {
//     token,
//     user: {
//       id:              user.id,
//       email:           user.email,
//       name:            user.name,
//       customerStoreId: user.customerStoreId,
//     },
//   };
// }



// // ─── Get Profile ──────────────────────────────────────────────────────────────

// export async function getCustomerProfile(
//   userId:  string,
//   storeId: string   // extra safety — verify they belong to this store
// ) {
//   const user = await prisma.user.findFirst({
//     where: {
//       id:              userId,
//       customerStoreId: storeId,   // ← can't fetch another store's customer
//     },
//     select: {
//       id:              true,
//       email:           true,
//       name:            true,
//       customerStoreId: true,
//       createdAt:       true,
//       userProfile:     true,
//     },
//   });

//   if (!user) {
//     throw new ApiError(httpStatus.NOT_FOUND, "Customer not found");
//   }

//   return user;
// }