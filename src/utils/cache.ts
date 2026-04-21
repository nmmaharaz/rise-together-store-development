
import { getRedis } from "../app/config/redis";

const redis = getRedis();
export const getCache = async (key: string) => {
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

export const setCache = async (
  key: string,
  value: any,
  ttl = 30 // seconds
) => {
  await redis.set(key, JSON.stringify(value), "EX", ttl);
};

export const deleteCache = async (key: string) => {
  await redis.del(key);
};