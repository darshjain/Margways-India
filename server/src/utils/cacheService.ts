import { ExternalDataCache, IExternalDataCache } from '../models/ExternalDataCache';

export interface CacheOptions {
  ttlHours?: number; // Time to live in hours
  forceRefresh?: boolean; // Force refresh even if cache exists
}

export class CacheService {
  private static readonly DEFAULT_TTL_HOURS = 24; // 24 hours default cache

  /**
   * Generate a unique cache key based on data type and parameters
   */
  static generateCacheKey(
    dataType: string, 
    params: Record<string, any>
  ): string {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {} as Record<string, any>);
    
    return `${dataType}:${JSON.stringify(sortedParams)}`;
  }

  /**
   * Get cached data if it exists and is not expired
   */
  static async getCachedData<T>(
    dataType: string,
    params: Record<string, any>,
    options: CacheOptions = {}
  ): Promise<T | null> {
    try {
      const cacheKey = this.generateCacheKey(dataType, params);
      
      const cachedData = await ExternalDataCache.findOne({
        cacheKey,
        expiresAt: { $gt: new Date() }
      });

      if (cachedData && !options.forceRefresh) {
        console.log(`Cache hit for ${dataType}: ${cacheKey}`);
        return cachedData.data as T;
      }

      console.log(`Cache miss for ${dataType}: ${cacheKey}`);
      return null;
    } catch (error) {
      console.error('Error getting cached data:', error);
      return null;
    }
  }

  /**
   * Store data in cache with TTL
   */
  static async setCachedData<T>(
    dataType: string,
    params: Record<string, any>,
    data: T,
    options: CacheOptions = {}
  ): Promise<void> {
    try {
      const cacheKey = this.generateCacheKey(dataType, params);
      const ttlHours = options.ttlHours || this.DEFAULT_TTL_HOURS;
      const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

      // Prepare cache document
      const cacheDoc: Partial<IExternalDataCache> = {
        cacheKey,
        dataType: dataType as any,
        data,
        expiresAt
      };

      // Add specific fields based on data type
      if (params.lat && params.lng) {
        cacheDoc.coordinates = {
          lat: parseFloat(params.lat),
          lng: parseFloat(params.lng)
        };
      }
      if (params.radius) {
        cacheDoc.searchRadius = parseInt(params.radius);
      }
      if (params.contractorId) {
        cacheDoc.contractorId = params.contractorId;
      }
      if (params.roadId) {
        cacheDoc.roadId = params.roadId;
      }
      if (params.state) {
        cacheDoc.state = params.state;
      }

      // Upsert the cache entry
      await ExternalDataCache.findOneAndUpdate(
        { cacheKey },
        cacheDoc,
        { upsert: true, new: true }
      );

      console.log(`Cached data for ${dataType}: ${cacheKey} (expires: ${expiresAt.toISOString()})`);
    } catch (error) {
      console.error('Error setting cached data:', error);
    }
  }

  /**
   * Get or fetch data with caching
   */
  static async getOrFetch<T>(
    dataType: string,
    params: Record<string, any>,
    fetchFunction: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    // Try to get from cache first
    const cachedData = await this.getCachedData<T>(dataType, params, options);
    
    if (cachedData && !options.forceRefresh) {
      return cachedData;
    }

    // Fetch fresh data
    console.log(`Fetching fresh data for ${dataType}`);
    const freshData = await fetchFunction();
    
    // Cache the fresh data
    await this.setCachedData(dataType, params, freshData, options);
    
    return freshData;
  }

  /**
   * Clear cache for specific data type and parameters
   */
  static async clearCache(
    dataType: string,
    params: Record<string, any>
  ): Promise<void> {
    try {
      const cacheKey = this.generateCacheKey(dataType, params);
      await ExternalDataCache.deleteOne({ cacheKey });
      console.log(`Cleared cache for ${dataType}: ${cacheKey}`);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Clear all cache for a specific data type
   */
  static async clearCacheByType(dataType: string): Promise<void> {
    try {
      const result = await ExternalDataCache.deleteMany({ dataType });
      console.log(`Cleared ${result.deletedCount} cache entries for ${dataType}`);
    } catch (error) {
      console.error('Error clearing cache by type:', error);
    }
  }

  /**
   * Get cache statistics
   */
  static async getCacheStats(): Promise<{
    totalEntries: number;
    entriesByType: Record<string, number>;
    expiredEntries: number;
  }> {
    try {
      const totalEntries = await ExternalDataCache.countDocuments();
      const expiredEntries = await ExternalDataCache.countDocuments({
        expiresAt: { $lt: new Date() }
      });

      const entriesByType = await ExternalDataCache.aggregate([
        {
          $group: {
            _id: '$dataType',
            count: { $sum: 1 }
          }
        }
      ]);

      const entriesByTypeMap = entriesByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {} as Record<string, number>);

      return {
        totalEntries,
        entriesByType: entriesByTypeMap,
        expiredEntries
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return {
        totalEntries: 0,
        entriesByType: {},
        expiredEntries: 0
      };
    }
  }

  /**
   * Clean up expired cache entries
   */
  static async cleanupExpiredCache(): Promise<number> {
    try {
      const result = await ExternalDataCache.deleteMany({
        expiresAt: { $lt: new Date() }
      });
      console.log(`Cleaned up ${result.deletedCount} expired cache entries`);
      return result.deletedCount || 0;
    } catch (error) {
      console.error('Error cleaning up expired cache:', error);
      return 0;
    }
  }
}
