import { z } from "zod";

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

//  Strong password for SIGNUP + RESET (new password)
export const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters" })
  .regex(
    passwordRegex,
    "Password must be at least 8 characters and contain uppercase, lowercase, number, and special character",
  );

export const signupSchema = z.object({
  body: z.object({
    name: z.string().min(4, "Name must be at least 4 characters"),
    email: z
      .string()
      .email({ message: "Invalid email" })
      .min(5, "Email must be at least 5 characters")
      .max(50, "Email cannot exceed 50 characters"),
    password: passwordSchema,
    roleName: z.enum(["SUPER_ADMIN", "ADMIN", "VENDOR", "CUSTOMER"]).optional(),
  }),
});

//  Login: password only required (NO regex)
export const signinSchema = z.object({
  body: z.object({
    email: z.string().email({ message: "Invalid email" }),
    password: z.string().min(1, "Password is required"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email({ message: "Invalid email" }),
  }),
});

//  Reset password: newPassword should follow strong rules
export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string(),
    newPassword: passwordSchema,
  }),
});

// TYPES
export type SignupRequest = z.infer<typeof signupSchema>["body"];
export type SigninRequest = z.infer<typeof signinSchema>["body"];
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordSchema>["body"];
export type ResetPasswordRequest = z.infer<typeof resetPasswordSchema>["body"];