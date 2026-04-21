import crypto from "crypto";

const algorithm = "aes-256-gcm";
const ivLength = 16;

// Ensure secret key is exactly 32 bytes
const secretKeyRaw = process.env.CREDENTIAL_SECRET || "";
if (secretKeyRaw.length < 32) {
  throw new Error("CREDENTIAL_SECRET must be at least 32 characters long");
}
const secretKey = crypto.createHash("sha256").update(secretKeyRaw).digest(); // always 32 bytes

export const encrypt = (text: string) => {
  const iv = crypto.randomBytes(ivLength);
  const cipher = crypto.createCipheriv(algorithm, secretKey, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  // iv + authTag + encrypted
  return Buffer.concat([iv, authTag, encrypted]).toString("hex");
};

export const decrypt = (hash: string) => {
  const data = Buffer.from(hash, "hex");

  const iv = data.subarray(0, ivLength);
  const authTag = data.subarray(ivLength, ivLength + 16);
  const encryptedText = data.subarray(ivLength + 16);

  const decipher = crypto.createDecipheriv(algorithm, secretKey, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encryptedText),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
};