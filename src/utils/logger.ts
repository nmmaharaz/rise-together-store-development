import winston from "winston";
import fs from "fs";
import path from "path";

const logDir = "logs";

// create logs folder for local development
if (!process.env.VERCEL) {
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
  }
}

// define transport type
const transports: winston.transport[] = [
  new winston.transports.Console()
];

if (!process.env.VERCEL) {
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, "error.log"),
      level: "error"
    })
  );

  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, "combined.log")
    })
  );
}

export const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ level, message, timestamp }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports
});