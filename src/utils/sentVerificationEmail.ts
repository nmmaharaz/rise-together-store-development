// sendVerificationEmail.ts
import { mailTransporter } from "./mailer";
import config from "../app/config/index";
import { email } from "zod";

// EMAIL VERIFICATION
export const sendEmailVerificationCode = async (
  email: string,
  code: string,
) => {
  await mailTransporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Your Email Verification Code",
    html: `
      <h2>Email Verification</h2>
      <p>Your 6-digit verification code is:</p>
      <h1 style="letter-spacing: 8px; font-size: 36px;">${code}</h1>
      <p>This code expires in <strong>10 minutes</strong>.</p>
    `,
  });
};

// PASSWORD RESET CODE
export const sendPasswordResetEmail = async (email: string, code: string) => {
  await mailTransporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Your Password Reset Code",
    html: `
      <h2>Password Reset</h2>
      <p>Your 6-digit reset code is:</p>
      <h1 style="letter-spacing: 8px; font-size: 36px;">${code}</h1>
      <p>This code expires in <strong>2 minutes</strong>.</p>
      <p>If you didn't request this, ignore this email.</p>
    `,
  });
};

// EMPLOYEE CREATION VERIFICATION
export const sendVerificationEmailForEmployee = async (
  email: string,
  subject: string,
  html: string,
) => {
  await mailTransporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: subject,
    html: html,
  });
};
