import jwt from "jsonwebtoken";
import config from "../app/config";
import { AccessTokenPayload } from "../interface/jwtInterface";

export const generateAccessToken = (payload: AccessTokenPayload) => {
  return jwt.sign(payload, config.jwt_secret as string, {
    // expiresIn: "15m",
    expiresIn: "15d",
  });
};

export const generateRefreshToken = (payload: { userId: string }) => {
  return jwt.sign(payload, config.jwt_refresh_secret as string, {
    // expiresIn: "7d",
    expiresIn: "30d",
  });
};
