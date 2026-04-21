import { prisma } from "../../lib/prisma";
import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import config from "../../config";

interface PathaoTokenResponse {
  token_type: string;
  expires_in: number;
  access_token: string;
  refresh_token: string;
}

const TOKEN_BUFFER_MS = 60 * 1000;

const issuePathaoToken = async (
  clientId: string,
  clientSecret: string,
  username: string,
  password: string,
  baseUrl: string,
): Promise<PathaoTokenResponse> => {
  const response = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "password",
      username,
      password,
    }),
  });
    console.log(baseUrl)


  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(
      httpStatus.BAD_GATEWAY,
      error?.message || "Failed to issue Pathao token",
    );
  }

  return response.json();
};

const refreshPathaoToken = async (
  clientId: string,
  clientSecret: string,
  refreshToken: string,
  baseUrl: string,
): Promise<PathaoTokenResponse> => {
  const response = await fetch(
    `${baseUrl}/aladdin/api/v1/issue-token-from-refresh-token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    },
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(
      httpStatus.BAD_GATEWAY,
      error?.message || "Failed to refresh Pathao token",
    );
  }

  return response.json();
};

const getValidPathaoToken = async (
  storeId: string,
  courierId: string,
): Promise<string> => {
  const vendorCourier = await prisma.vendorCourier.findUnique({
    where: {
      storeId_courierId: {
        storeId,
        courierId,
      },
    },
    include: {
      courier: true,
    },
  });

  if (!vendorCourier) {
    throw new ApiError(httpStatus.NOT_FOUND, "Vendor courier not found");
  }

  if (!vendorCourier.apiKey || !vendorCourier.apiSecret) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Pathao API credentials are missing for this vendor courier",
    );
  }

  if (!vendorCourier.courier?.apiBaseUrl) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Pathao API base URL is not configured",
    );
  }

  const storedToken = await prisma.courierToken.findUnique({
    where: {
      vendorCourierId: vendorCourier.id,
    },
  });

  const now = Date.now();

  if (storedToken && storedToken.expiresAt.getTime() - TOKEN_BUFFER_MS > now) {
    return storedToken.accessToken;
  }

  if (storedToken?.refreshToken) {
    try {
      const newToken = await refreshPathaoToken(
        vendorCourier.apiKey,
        vendorCourier.apiSecret,
        storedToken.refreshToken,
        vendorCourier.courier.apiBaseUrl,
      );

      await prisma.courierToken.update({
        where: { id: storedToken.id },
        data: {
          accessToken: newToken.access_token,
          refreshToken: newToken.refresh_token,
          expiresAt: new Date(Date.now() + newToken.expires_in * 1000),
        },
      });

      return newToken.access_token;
    } catch {
      // refresh fail হলে নিচে issue-token হবে
    }
  }

  const username = config.pathao?.username || process.env.PATHAO_USERNAME;
  const password = config.pathao?.password || process.env.PATHAO_PASSWORD;

  if (!username || !password) {
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Pathao credentials are not configured",
    );
  }

  const newToken = await issuePathaoToken(
    vendorCourier.apiKey,
    vendorCourier.apiSecret,
    username,
    password,
    vendorCourier.courier.apiBaseUrl,
  );

  await prisma.courierToken.upsert({
    where: {
      vendorCourierId: vendorCourier.id,
    },
    create: {
      vendorCourierId: vendorCourier.id,
      accessToken: newToken.access_token,
      refreshToken: newToken.refresh_token,
      expiresAt: new Date(Date.now() + newToken.expires_in * 1000),
    },
    update: {
      accessToken: newToken.access_token,
      refreshToken: newToken.refresh_token,
      expiresAt: new Date(Date.now() + newToken.expires_in * 1000),
    },
  });

  return newToken.access_token;
};

export const PathaoTokenService = {
  getValidPathaoToken,
};