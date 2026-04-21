import zlib from "zlib";
import { promisify } from "util";
import { getRedis } from "../app/config/redis";

const redis = getRedis();
const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

// Cache configuration
export const CACHE_CONFIG = {
  PRODUCT_DETAIL: { ttl: 300, staleTime: 60, compress: false },
  PRODUCT_LIST: { ttl: 180, staleTime: 30, compress: true },
  USER_PROFILE: { ttl: 600, staleTime: 120, compress: false },
  SEARCH_RESULTS: { ttl: 120, staleTime: 20, compress: true },
  STATIC_CONTENT: { ttl: 3600, staleTime: 600, compress: false },
};

// Metrics tracking
export class CacheMetrics {
  static async recordHit(key: string) {
    await redis.incr("cache:hits");
    await redis.hincrby("cache:hit:keys", key, 1);
  }

  static async recordMiss(key: string) {
    await redis.incr("cache:misses");
    await redis.hincrby("cache:miss:keys", key, 1);
  }

  static async getStats() {
    const hits = parseInt((await redis.get("cache:hits")) || "0");
    const misses = parseInt((await redis.get("cache:misses")) || "0");
    const total = hits + misses;
    const hitRate = total > 0 ? ((hits / total) * 100).toFixed(2) : "0";

    return {
      hits,
      misses,
      total,
      hitRate: `${hitRate}%`,
      topHitKeys: await redis.hgetall("cache:hit:keys"),
      topMissKeys: await redis.hgetall("cache:miss:keys"),
    };
  }

  static async reset() {
    await redis.del("cache:hits", "cache:misses", "cache:hit:keys", "cache:miss:keys");
  }
}

// Main cache service
export class CacheService {
  // Get cache with optional compression
  static async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.getBuffer(key);
      if (!data) {
        await CacheMetrics.recordMiss(key);
        return null;
      }

      const isCompressed = await redis.get(`${key}:compressed`);

      let jsonString: string;
      if (isCompressed === "1") {
        const decompressed = await gunzip(data);
        jsonString = decompressed.toString();
      } else {
        jsonString = data.toString();
      }

      await CacheMetrics.recordHit(key);
      return JSON.parse(jsonString);
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  // Set cache with optional compression and tags
  static async set(
    key: string,
    value: any,
    options: {
      ttl?: number;
      compress?: boolean;
      tags?: string[];
    } = {}
  ): Promise<void> {
    try {
      const { ttl = 300, compress = false, tags = [] } = options;
      const json = JSON.stringify(value);

      if (compress && json.length > 1024) {
        const compressed = await gzip(json);
        await redis.setex(key, ttl, compressed);
        await redis.setex(`${key}:compressed`, ttl, "1");
      } else {
        await redis.setex(key, ttl, json);
      }

      // Handle tags for group invalidation
      if (tags.length > 0) {
        const pipeline = redis.pipeline();
        tags.forEach((tag) => {
          pipeline.sadd(`tag:${tag}`, key);
          pipeline.expire(`tag:${tag}`, ttl);
        });
        await pipeline.exec();
      }
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
    }
  }

  // Get with automatic refresh (stale-while-revalidate pattern)
  static async getOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    options: {
      ttl?: number;
      staleTime?: number;
      compress?: boolean;
      tags?: string[];
    } = {}
  ): Promise<T> {
    const { ttl = 300, staleTime = 60, compress = false, tags = [] } = options;

    // Try to get from cache
    const cached = await this.get<T>(key);

    if (cached) {
      // Check if cache is stale
      const remainingTtl = await redis.ttl(key);

      // If stale, refresh in background
      if (remainingTtl > 0 && remainingTtl < staleTime) {
        fetchFn()
          .then((freshData) => {
            this.set(key, freshData, { ttl, compress, tags });
          })
          .catch((err) => console.error("Background refresh failed:", err));
      }

      return cached;
    }

    // Cache miss - fetch and cache
    const freshData = await fetchFn();
    await this.set(key, freshData, { ttl, compress, tags });
    return freshData;
  }

  // Delete single key
  static async delete(key: string): Promise<void> {
    try {
      await redis.del(key, `${key}:compressed`);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
    }
  }

  // Delete by pattern
  static async deletePattern(pattern: string): Promise<number> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) return 0;

      await redis.del(...keys);
      return keys.length;
    } catch (error) {
      console.error(`Cache delete pattern error for ${pattern}:`, error);
      return 0;
    }
  }

  // Delete by tag
  static async deleteByTag(tag: string): Promise<number> {
    try {
      const keys = await redis.smembers(`tag:${tag}`);
      if (keys.length === 0) return 0;

      await redis.del(...keys, `tag:${tag}`);
      return keys.length;
    } catch (error) {
      console.error(`Cache delete by tag error for ${tag}:`, error);
      return 0;
    }
  }

  // Bulk set (pipeline for better performance)
  static async bulkSet(
    items: Array<{ key: string; value: any; ttl?: number }>
  ): Promise<void> {
    try {
      const pipeline = redis.pipeline();

      items.forEach(({ key, value, ttl = 300 }) => {
        pipeline.setex(key, ttl, JSON.stringify(value));
      });

      await pipeline.exec();
    } catch (error) {
      console.error("Cache bulk set error:", error);
    }
  }

  // Bulk get (pipeline for better performance)
  static async bulkGet<T>(keys: string[]): Promise<Map<string, T>> {
    try {
      const pipeline = redis.pipeline();
      keys.forEach((key) => pipeline.get(key));

      const results = await pipeline.exec();
      const map = new Map<string, T>();

      results?.forEach(([err, data], index) => {
        if (!err && data) {
          try {
            map.set(keys[index], JSON.parse(data as string));
          } catch (e) {
            console.error(`Parse error for key ${keys[index]}`);
          }
        }
      });

      return map;
    } catch (error) {
      console.error("Cache bulk get error:", error);
      return new Map();
    }
  }

  // Cache warming
  static async warm(
    items: Array<{
      key: string;
      fetchFn: () => Promise<any>;
      ttl?: number;
      compress?: boolean;
    }>
  ): Promise<void> {
    console.log(`🔥 Warming ${items.length} cache entries...`);

    const results = await Promise.allSettled(
      items.map(async ({ key, fetchFn, ttl, compress }) => {
        const data = await fetchFn();
        await this.set(key, data, { ttl, compress });
        return key;
      })
    );

    const successful = results.filter((r) => r.status === "fulfilled").length;
    console.log(`✅ Warmed ${successful}/${items.length} cache entries`);
  }

  // Clear all cache (use carefully!)
  static async flush(): Promise<void> {
    try {
      await redis.flushdb();
      await CacheMetrics.reset();
      console.log("🗑️  Cache flushed");
    } catch (error) {
      console.error("Cache flush error:", error);
    }
  }

  // Get cache size info
  static async getInfo() {
    const dbSize = await redis.dbsize();
    const memory = await redis.info("memory");
    const stats = await CacheMetrics.getStats();

    return {
      totalKeys: dbSize,
      memoryInfo: memory,
      metrics: stats,
    };
  }
}


