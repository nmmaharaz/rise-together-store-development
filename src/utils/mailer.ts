// mailer.ts
import nodemailer from "nodemailer";
import config from "../app/config";

export const mailTransporter = nodemailer.createTransport({
  host: config.email_host,
  port: Number(config.email_port),
  secure: false,
  auth: { user: config.email_user, pass: config.email_pass },
});
mailTransporter.verify((error, success) => {
  if (error) {
    console.log('❌ Email server connection failed:', error);
  } else {
    console.log('✅ Email server is ready');
  }
});

