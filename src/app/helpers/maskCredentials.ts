import { decrypt } from "../../utils/encryption";

export const maskCredentials = (
  encryptedCredentials: string | null,
): Record<string, string> | null => {
  if (!encryptedCredentials) return null;

  try {
    const decrypted = decrypt(encryptedCredentials);
    const parsed = JSON.parse(decrypted);

    const masked: Record<string, string> = {};

    for (const key in parsed) {
      const value = parsed[key];

      if (typeof value === "string") {
        if (value.length <= 8) {
          masked[key] = "*******";
        } else {
          masked[key] = value.slice(0, 3) + "*******" + value.slice(-3);
        }
      } else {
        masked[key] = "*******";
      }
    }

    return masked;
  } catch (error) {
    return null;
  }
};
