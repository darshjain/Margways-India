import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { CacheService } from '../utils/cacheService';
import { ExternalDataCache } from '../models/ExternalDataCache';

describe('CacheService Unit Tests', () => {
    let mongoServer: MongoMemoryServer;

    beforeAll(async () => {
        // Start in-memory MongoDB instance
        mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();
        
        // Connect to the in-memory database
        await mongoose.connect(mongoUri);
    });

    afterAll(async () => {
        // Clean up
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        // Clear cache before each test
        await ExternalDataCache.deleteMany({});
    });

    describe('Cache Key Generation', () => {
        it('should generate consistent cache keys for same parameters', () => {
            const params1 = { lat: '28.6139', lng: '77.2090', radius: '1000' };
            const params2 = { radius: '1000', lng: '77.2090', lat: '28.6139' }; // Different order
            
            const key1 = CacheService.generateCacheKey('road-details', params1);
            const key2 = CacheService.generateCacheKey('road-details', params2);
            
            expect(key1).toBe(key2);
        });

        it('should generate different cache keys for different data types', () => {
            const params = { lat: '28.6139', lng: '77.2090' };
            
            const key1 = CacheService.generateCacheKey('road-details', params);
            const key2 = CacheService.generateCacheKey('satellite', params);
            
            expect(key1).not.toBe(key2);
        });

        it('should generate different cache keys for different parameters', () => {
            const params1 = { lat: '28.6139', lng: '77.2090' };
            const params2 = { lat: '19.0760', lng: '72.8777' };
            
            const key1 = CacheService.generateCacheKey('road-details', params1);
            const key2 = CacheService.generateCacheKey('road-details', params2);
            
            expect(key1).not.toBe(key2);
        });
    });

    describe('Cache Operations', () => {
        it('should store and retrieve cached data', async () => {
            const dataType = 'test-cache';
            const params = { test: 'params' };
            const data = { message: 'test data', timestamp: new Date().toISOString() };
            
            // Store data
            await CacheService.setCachedData(dataType, params, data, { ttlHours: 1 });
            
            // Retrieve data
            const cachedData = await CacheService.getCachedData(dataType, params);
            
            expect(cachedData).toEqual(data);
        });

        it('should return null for non-existent cache entries', async () => {
            const dataType = 'non-existent';
            const params = { test: 'non-existent' };
            
            const cachedData = await CacheService.getCachedData(dataType, params);
            
            expect(cachedData).toBeNull();
        });

        it('should handle expired cache entries', async () => {
            const dataType = 'expired-test';
            const params = { test: 'expired' };
            const data = { message: 'expired data' };
            
            // Store data with very short TTL
            await CacheService.setCachedData(dataType, params, data, { ttlHours: 0.001 }); // ~3.6 seconds
            
            // Should be available immediately
            let cachedData = await CacheService.getCachedData(dataType, params);
            expect(cachedData).toEqual(data);
            
            // Wait for expiration
            await new Promise(resolve => setTimeout(resolve, 4000));
            
            // Should be expired now
            cachedData = await CacheService.getCachedData(dataType, params);
            expect(cachedData).toBeNull();
        });

        it('should handle force refresh option', async () => {
            const dataType = 'refresh-test';
            const params = { test: 'refresh' };
            const data = { message: 'original data' };
            
            // Store initial data
            await CacheService.setCachedData(dataType, params, data, { ttlHours: 1 });
            
            // Verify data is cached
            let cachedData = await CacheService.getCachedData(dataType, params);
            expect(cachedData).toEqual(data);
            
            // Force refresh should return null (not cached data)
            cachedData = await CacheService.getCachedData(dataType, params, { forceRefresh: true });
            expect(cachedData).toBeNull();
        });

        it('should update existing cache entries', async () => {
            const dataType = 'update-test';
            const params = { test: 'update' };
            const data1 = { message: 'original data' };
            const data2 = { message: 'updated data' };
            
            // Store initial data
            await CacheService.setCachedData(dataType, params, data1, { ttlHours: 1 });
            
            // Verify initial data
            let cachedData = await CacheService.getCachedData(dataType, params);
            expect(cachedData).toEqual(data1);
            
            // Update with new data
            await CacheService.setCachedData(dataType, params, data2, { ttlHours: 1 });
            
            // Verify updated data
            cachedData = await CacheService.getCachedData(dataType, params);
            expect(cachedData).toEqual(data2);
        });
    });

    describe('getOrFetch Method', () => {
        it('should fetch and cache data when not in cache', async () => {
            const dataType = 'fetch-test';
            const params = { test: 'fetch' };
            const expectedData = { message: 'fetched data', timestamp: new Date().toISOString() };
            
            let fetchCallCount = 0;
            const fetchFunction = async () => {
                fetchCallCount++;
                return expectedData;
            };
            
            // First call should fetch data
            const result = await CacheService.getOrFetch(dataType, params, fetchFunction, { ttlHours: 1 });
            
            expect(result).toEqual(expectedData);
            expect(fetchCallCount).toBe(1);
            
            // Second call should use cache
            const cachedResult = await CacheService.getOrFetch(dataType, params, fetchFunction, { ttlHours: 1 });
            
            expect(cachedResult).toEqual(expectedData);
            expect(fetchCallCount).toBe(1); // Should not call fetch function again
        });

        it('should force refresh when requested', async () => {
            const dataType = 'force-refresh-test';
            const params = { test: 'force-refresh' };
            const data1 = { message: 'original data' };
            const data2 = { message: 'refreshed data' };
            
            let fetchCallCount = 0;
            const fetchFunction = async () => {
                fetchCallCount++;
                return fetchCallCount === 1 ? data1 : data2;
            };
            
            // First call
            const result1 = await CacheService.getOrFetch(dataType, params, fetchFunction, { ttlHours: 1 });
            expect(result1).toEqual(data1);
            expect(fetchCallCount).toBe(1);
            
            // Second call with force refresh
            const result2 = await CacheService.getOrFetch(dataType, params, fetchFunction, { forceRefresh: true, ttlHours: 1 });
            expect(result2).toEqual(data2);
            expect(fetchCallCount).toBe(2);
        });
    });

    describe('Cache Management', () => {
        beforeEach(async () => {
            // Add test cache entries
            await CacheService.setCachedData('traffic', { roadId: 'test-1' }, { data: 'traffic-1' }, { ttlHours: 1 });
            await CacheService.setCachedData('traffic', { roadId: 'test-2' }, { data: 'traffic-2' }, { ttlHours: 1 });
            await CacheService.setCachedData('contractor', { contractorId: 'test-1' }, { data: 'contractor-1' }, { ttlHours: 1 });
            await CacheService.setCachedData('satellite', { lat: '28.6139', lng: '77.2090' }, { data: 'satellite-1' }, { ttlHours: 1 });
        });

        it('should clear specific cache entry', async () => {
            const params = { roadId: 'test-1' };
            
            // Verify data exists
            let cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toBeTruthy();
            
            // Clear specific entry
            await CacheService.clearCache('traffic', params);
            
            // Verify data is cleared
            cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toBeNull();
            
            // Verify other entries still exist
            const otherData = await CacheService.getCachedData('traffic', { roadId: 'test-2' });
            expect(otherData).toBeTruthy();
        });

        it('should clear all cache entries by type', async () => {
            // Verify traffic entries exist
            let stats = await CacheService.getCacheStats();
            expect(stats.entriesByType.traffic).toBe(2);
            
            // Clear all traffic entries
            await CacheService.clearCacheByType('traffic');
            
            // Verify traffic entries are cleared
            stats = await CacheService.getCacheStats();
            expect(stats.entriesByType.traffic || 0).toBe(0);
            
            // Verify other types still exist
            expect(stats.entriesByType.contractor).toBe(1);
            expect(stats.entriesByType.satellite).toBe(1);
        });

        it('should return cache statistics', async () => {
            const stats = await CacheService.getCacheStats();
            
            expect(stats).toHaveProperty('totalEntries');
            expect(stats).toHaveProperty('entriesByType');
            expect(stats).toHaveProperty('expiredEntries');
            
            expect(stats.totalEntries).toBe(4);
            expect(stats.entriesByType.traffic).toBe(2);
            expect(stats.entriesByType.contractor).toBe(1);
            expect(stats.entriesByType.satellite).toBe(1);
            expect(stats.expiredEntries).toBe(0);
        });

        it('should cleanup expired cache entries', async () => {
            // Create an expired entry manually
            await ExternalDataCache.create({
                cacheKey: 'expired-manual-test',
                dataType: 'traffic',
                data: { test: 'expired' },
                expiresAt: new Date(Date.now() - 1000) // Expired 1 second ago
            });
            
            // Verify expired entry exists
            let stats = await CacheService.getCacheStats();
            expect(stats.expiredEntries).toBe(1);
            
            // Cleanup expired entries
            const cleanedCount = await CacheService.cleanupExpiredCache();
            
            expect(cleanedCount).toBe(1);
            
            // Verify expired entry is removed
            stats = await CacheService.getCacheStats();
            expect(stats.expiredEntries).toBe(0);
        });
    });

    describe('Error Handling', () => {
        it('should handle database errors gracefully', async () => {
            // Mock database error by disconnecting
            await mongoose.disconnect();
            
            // Should not throw error
            const result = await CacheService.getCachedData('test', { test: 'params' });
            expect(result).toBeNull();
            
            // Reconnect for cleanup
            const mongoUri = mongoServer.getUri();
            await mongoose.connect(mongoUri);
        });

        it('should handle invalid parameters gracefully', async () => {
            const result = await CacheService.getCachedData('test', null as any);
            expect(result).toBeNull();
        });
    });
});
