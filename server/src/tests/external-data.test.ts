import request from 'supertest';
import { Express } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../index';
import { CacheService } from '../utils/cacheService';
import { ExternalDataCache } from '../models/ExternalDataCache';

describe('External Data API Tests', () => {
    let app: Express;
    let mongoServer: MongoMemoryServer;

    beforeAll(async () => {
        // Start in-memory MongoDB instance
        mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();
        
        // Connect to the in-memory database
        await mongoose.connect(mongoUri);
        
        // Create Express app
        app = createApp();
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

    describe('Traffic Data API', () => {
        it('should fetch traffic data and cache it', async () => {
            const roadId = 'test-road-123';
            
            const response = await request(app)
                .get(`/api/external-data/traffic/${roadId}`)
                .expect(200);

            expect(response.body).toHaveProperty('roadId', roadId);
            expect(response.body).toHaveProperty('congestion');
            expect(response.body).toHaveProperty('averageSpeed');
            expect(response.body).toHaveProperty('incidents');
            expect(response.body).toHaveProperty('lastUpdated');

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('traffic', { roadId });
            expect(cachedData).toBeTruthy();
            expect(cachedData.roadId).toBe(roadId);
        });

        it('should return cached data on subsequent requests', async () => {
            const roadId = 'test-road-456';
            
            // First request
            const response1 = await request(app)
                .get(`/api/external-data/traffic/${roadId}`)
                .expect(200);

            // Second request should return cached data
            const response2 = await request(app)
                .get(`/api/external-data/traffic/${roadId}`)
                .expect(200);

            // Data should be identical (since it's cached)
            expect(response1.body.roadId).toBe(response2.body.roadId);
            expect(response1.body.congestion).toBe(response2.body.congestion);
            expect(response1.body.averageSpeed).toBe(response2.body.averageSpeed);
        });

        it('should force refresh when refresh=true', async () => {
            const roadId = 'test-road-789';
            
            // First request
            await request(app)
                .get(`/api/external-data/traffic/${roadId}`)
                .expect(200);

            // Force refresh request
            const response = await request(app)
                .get(`/api/external-data/traffic/${roadId}?refresh=true`)
                .expect(200);

            expect(response.body).toHaveProperty('roadId', roadId);
        });
    });

    describe('Road Details API', () => {
        it('should fetch road details from OpenStreetMap and cache them', async () => {
            const lat = '28.6139';
            const lng = '77.2090';
            const radius = '1000';
            
            const response = await request(app)
                .get(`/api/external-data/road-details/${lat}/${lng}?radius=${radius}`)
                .expect(200);

            expect(response.body).toHaveProperty('roads');
            expect(response.body).toHaveProperty('totalFound');
            expect(response.body).toHaveProperty('searchRadius', radius);
            expect(response.body).toHaveProperty('coordinates');
            expect(response.body.coordinates).toEqual({
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            });

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('road-details', { lat, lng, radius });
            expect(cachedData).toBeTruthy();
            expect(cachedData.coordinates).toEqual({
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            });
        });
    });

    describe('Contractor Data API', () => {
        it('should fetch contractor information and cache it', async () => {
            const contractorId = 'contractor-123';
            
            const response = await request(app)
                .get(`/api/external-data/contractor/${contractorId}`)
                .expect(200);

            expect(response.body).toHaveProperty('contractorId', contractorId);
            expect(response.body).toHaveProperty('companyName');
            expect(response.body).toHaveProperty('registrationNumber');
            expect(response.body).toHaveProperty('licenseType');
            expect(response.body).toHaveProperty('contactInfo');
            expect(response.body).toHaveProperty('certifications');
            expect(response.body).toHaveProperty('specializations');
            expect(response.body).toHaveProperty('financialInfo');

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('contractor', { contractorId });
            expect(cachedData).toBeTruthy();
            expect(cachedData.contractorId).toBe(contractorId);
        });

        it('should fetch contractor history and cache it', async () => {
            const contractorId = 'contractor-456';
            const limit = 5;
            
            const response = await request(app)
                .get(`/api/external-data/contractor-history/${contractorId}?limit=${limit}`)
                .expect(200);

            expect(response.body).toHaveProperty('contractorId', contractorId);
            expect(response.body).toHaveProperty('totalProjects');
            expect(response.body).toHaveProperty('projects');
            expect(response.body).toHaveProperty('summary');
            expect(response.body.projects).toHaveLength(limit);

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('contractor-history', { contractorId, limit });
            expect(cachedData).toBeTruthy();
            expect(cachedData.contractorId).toBe(contractorId);
        });
    });

    describe('Road History API', () => {
        it('should fetch road history and cache it', async () => {
            const roadId = 'road-history-123';
            
            const response = await request(app)
                .get(`/api/external-data/road-history/${roadId}`)
                .expect(200);

            expect(response.body).toHaveProperty('roadId', roadId);
            expect(response.body).toHaveProperty('roadName');
            expect(response.body).toHaveProperty('constructionTimeline');
            expect(response.body).toHaveProperty('milestones');
            expect(response.body).toHaveProperty('contractors');
            expect(response.body).toHaveProperty('statistics');

            // Verify timeline structure
            expect(Array.isArray(response.body.constructionTimeline)).toBe(true);
            expect(response.body.constructionTimeline.length).toBeGreaterThan(0);
            
            // Verify milestones structure
            expect(Array.isArray(response.body.milestones)).toBe(true);
            expect(response.body.milestones.length).toBeGreaterThan(0);

            // Verify contractors structure
            expect(Array.isArray(response.body.contractors)).toBe(true);
            expect(response.body.contractors.length).toBeGreaterThan(0);

            // Verify statistics structure
            expect(response.body.statistics).toHaveProperty('totalCost');
            expect(response.body.statistics).toHaveProperty('totalLength');
            expect(response.body.statistics).toHaveProperty('constructionTime');

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('road-history', { roadId });
            expect(cachedData).toBeTruthy();
            expect(cachedData.roadId).toBe(roadId);
        });
    });

    describe('Road Conditions API', () => {
        it('should fetch road conditions and cache them', async () => {
            const lat = '19.0760';
            const lng = '72.8777';
            
            const response = await request(app)
                .get(`/api/external-data/road-conditions/${lat}/${lng}`)
                .expect(200);

            expect(response.body).toHaveProperty('coordinates');
            expect(response.body).toHaveProperty('timestamp');
            expect(response.body).toHaveProperty('trafficConditions');
            expect(response.body).toHaveProperty('roadConditions');
            expect(response.body).toHaveProperty('incidents');
            expect(response.body).toHaveProperty('weather');
            expect(response.body).toHaveProperty('maintenance');

            // Verify coordinates
            expect(response.body.coordinates).toEqual({
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            });

            // Verify traffic conditions structure
            expect(response.body.trafficConditions).toHaveProperty('congestionLevel');
            expect(response.body.trafficConditions).toHaveProperty('averageSpeed');
            expect(response.body.trafficConditions).toHaveProperty('estimatedDelay');
            expect(response.body.trafficConditions).toHaveProperty('flowRate');

            // Verify road conditions structure
            expect(response.body.roadConditions).toHaveProperty('surfaceCondition');
            expect(response.body.roadConditions).toHaveProperty('potholes');
            expect(response.body.roadConditions).toHaveProperty('cracks');
            expect(response.body.roadConditions).toHaveProperty('roughness');

            // Verify weather structure
            expect(response.body.weather).toHaveProperty('condition');
            expect(response.body.weather).toHaveProperty('temperature');
            expect(response.body.weather).toHaveProperty('visibility');
            expect(response.body.weather).toHaveProperty('precipitation');

            // Verify maintenance structure
            expect(response.body.maintenance).toHaveProperty('lastMaintenance');
            expect(response.body.maintenance).toHaveProperty('nextScheduled');
            expect(response.body.maintenance).toHaveProperty('maintenanceType');

            // Verify data is cached
            const cachedData = await CacheService.getCachedData('road-conditions', { lat, lng });
            expect(cachedData).toBeTruthy();
            expect(cachedData.coordinates).toEqual({
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            });
        });
    });

    describe('Cache Management API', () => {
        beforeEach(async () => {
            // Add some test cache entries
            await CacheService.setCachedData('traffic', { roadId: 'test-1' }, { test: 'data1' }, { ttlHours: 1 });
            await CacheService.setCachedData('traffic', { roadId: 'test-2' }, { test: 'data2' }, { ttlHours: 1 });
            await CacheService.setCachedData('contractor', { contractorId: 'test-1' }, { test: 'data3' }, { ttlHours: 1 });
        });

        it('should return cache statistics', async () => {
            const response = await request(app)
                .get('/api/external-data/cache/stats')
                .expect(200);

            expect(response.body).toHaveProperty('totalEntries');
            expect(response.body).toHaveProperty('entriesByType');
            expect(response.body).toHaveProperty('expiredEntries');
            expect(response.body.totalEntries).toBeGreaterThan(0);
            expect(response.body.entriesByType).toHaveProperty('traffic');
            expect(response.body.entriesByType).toHaveProperty('contractor');
        });

        it('should cleanup expired cache entries', async () => {
            // Create an expired cache entry
            await ExternalDataCache.create({
                cacheKey: 'expired-test',
                dataType: 'traffic',
                data: { test: 'expired' },
                expiresAt: new Date(Date.now() - 1000) // Expired 1 second ago
            });

            const response = await request(app)
                .post('/api/external-data/cache/cleanup')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('cleanedCount');
            expect(response.body.cleanedCount).toBeGreaterThan(0);
        });

        it('should clear cache by data type', async () => {
            const response = await request(app)
                .delete('/api/external-data/cache/traffic')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('dataType', 'traffic');

            // Verify traffic cache entries are cleared
            const stats = await CacheService.getCacheStats();
            expect(stats.entriesByType.traffic || 0).toBe(0);
        });

        it('should clear specific cache entry', async () => {
            const params = { roadId: 'test-1' };
            const encodedKey = encodeURIComponent(JSON.stringify(params));
            
            const response = await request(app)
                .delete(`/api/external-data/cache/traffic/${encodedKey}`)
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('dataType', 'traffic');
            expect(response.body).toHaveProperty('params');

            // Verify specific cache entry is cleared
            const cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toBeNull();
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid coordinates gracefully', async () => {
            const response = await request(app)
                .get('/api/external-data/road-details/invalid/lat')
                .expect(500);

            expect(response.body).toHaveProperty('error');
        });

        it('should handle missing parameters gracefully', async () => {
            const response = await request(app)
                .get('/api/external-data/contractor/')
                .expect(404);
        });
    });

    describe('Cache Service Unit Tests', () => {
        it('should generate consistent cache keys', () => {
            const params1 = { lat: '28.6139', lng: '77.2090', radius: '1000' };
            const params2 = { radius: '1000', lng: '77.2090', lat: '28.6139' }; // Different order
            
            const key1 = CacheService.generateCacheKey('road-details', params1);
            const key2 = CacheService.generateCacheKey('road-details', params2);
            
            expect(key1).toBe(key2);
        });

        it('should handle cache expiration correctly', async () => {
            const params = { test: 'expiration' };
            const data = { test: 'data' };
            
            // Set cache with very short TTL
            await CacheService.setCachedData('traffic', params, data, { ttlHours: 0.001 }); // ~3.6 seconds
            
            // Should be available immediately
            let cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toBeTruthy();
            
            // Wait for expiration
            await new Promise(resolve => setTimeout(resolve, 4000));
            
            // Should be expired now
            cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toBeNull();
        });

        it('should handle force refresh correctly', async () => {
            const params = { test: 'refresh' };
            const data1 = { test: 'data1' };
            const data2 = { test: 'data2' };
            
            // Set initial cache
            await CacheService.setCachedData('traffic', params, data1, { ttlHours: 1 });
            
            // Verify initial data
            let cachedData = await CacheService.getCachedData('traffic', params);
            expect(cachedData).toEqual(data1);
            
            // Force refresh should return null (not cached data)
            cachedData = await CacheService.getCachedData('traffic', params, { forceRefresh: true });
            expect(cachedData).toBeNull();
        });
    });
});
