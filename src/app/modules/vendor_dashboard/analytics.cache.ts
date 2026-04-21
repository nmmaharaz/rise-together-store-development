// ============================================
// FILE: src/modules/analytics/analytics.cache.ts
// PURPOSE: Cache invalidation for analytics
// ============================================

import { CacheService } from '../../../utils/cacheService';

/**
 * Invalidate all analytics cache for a specific store
 * Call this when a new order is created
 */
export const invalidateAnalyticsCache = async (storeId: string) => {
  console.log('🗑️  Invalidating analytics cache for store:', storeId);

  await Promise.all([
    // Delete all analytics cache keys for this store
    CacheService.deletePattern(`analytics:*:${storeId}*`),
    
    // Delete by tags if you use them
    CacheService.deleteByTag('analytics'),
    CacheService.deleteByTag(`store:${storeId}`),
  ]);

  console.log('✅ Analytics cache invalidated');
};

/**
 * Invalidate specific analytics cache types
 */
export const invalidateRevenueCache = async (storeId: string) => {
  await CacheService.deletePattern(`analytics:revenue:${storeId}*`);
  await CacheService.deletePattern(`analytics:overview:${storeId}*`);
};

export const invalidateProductCache = async (storeId: string) => {
  await CacheService.deletePattern(`analytics:top-sellers:${storeId}*`);
  await CacheService.deletePattern(`analytics:top-revenue:${storeId}*`);
  await CacheService.deletePattern(`analytics:categories:${storeId}*`);
};

export const invalidateCustomerCache = async (storeId: string) => {
  await CacheService.deletePattern(`analytics:top-customers:${storeId}*`);
  await CacheService.deletePattern(`analytics:retention:${storeId}*`);
  await CacheService.deletePattern(`analytics:ltv:${storeId}*`);
  await CacheService.deletePattern(`analytics:repeat-rate:${storeId}*`);
};