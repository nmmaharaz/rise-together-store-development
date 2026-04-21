import { email, z } from "zod";

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

//  Strong password for SIGNUP + RESET (new password)
export const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters" })
  .regex(
    passwordRegex,
    "Password must be at least 8 characters and contain uppercase, lowercase, number, and special character",
  );

const createEmployeeValidation = z.object({
  body: z.object({
    userName: z.string().min(4, "Name must be at least 4 characters"),
    email: z
      .string()
      .email({ message: "Invalid email" })
      .min(5, "Email must be at least 5 characters")
      .max(50, "Email cannot exceed 50 characters"),
    password: passwordSchema,
  }),
});
