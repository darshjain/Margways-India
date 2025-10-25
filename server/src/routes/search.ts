import express from 'express';
import axios from 'axios';
import { asyncHandler, ExternalServiceError } from '../utils/errorHandler';
import { logExternalApiCall } from '../utils/logger';
import { CacheService } from '../utils/cacheService';
import { Road } from '../models/Road';
import { Contractor } from '../models/Contractor';
import { Project } from '../models/Project';

const router = express.Router();

// Search suggestions endpoint
router.get('/suggestions', asyncHandler(async (req, res) => {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
        return res.json({ suggestions: [] });
    }

    const query = q.toLowerCase().trim();
    const suggestions: string[] = [];

    try {
        // Search roads
        const roads = await Road.find({
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { state: { $regex: query, $options: 'i' } },
                { district: { $regex: query, $options: 'i' } },
                { roadType: { $regex: query, $options: 'i' } }
            ]
        }).limit(5);

        roads.forEach(road => {
            suggestions.push(`${road.name} (${road.roadType})`);
            suggestions.push(`${road.name} - ${road.state}`);
            suggestions.push(`${road.district}, ${road.state}`);
        });

        // Search contractors
        const contractors = await Contractor.find({
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { companyName: { $regex: query, $options: 'i' } },
                { 'contactInfo.address': { $regex: query, $options: 'i' } }
            ]
        }).limit(5);

        contractors.forEach(contractor => {
            suggestions.push(`${contractor.companyName}`);
            suggestions.push(`${contractor.name} - ${contractor.companyName}`);
        });

        // Search projects
        const projects = await Project.find({
            $or: [
                { projectName: { $regex: query, $options: 'i' } },
                { description: { $regex: query, $options: 'i' } }
            ]
        }).limit(5);

        projects.forEach(project => {
            suggestions.push(`${project.projectName} (Project)`);
        });

        // Remove duplicates and limit results
        const uniqueSuggestions = [...new Set(suggestions)].slice(0, 10);

        res.json({ suggestions: uniqueSuggestions });

    } catch (error) {
        throw new ExternalServiceError('Search Service', 'Failed to fetch suggestions', error);
    }
}));

// Main search endpoint
router.get('/', asyncHandler(async (req, res) => {
    const { q, filters } = req.query;

    if (!q || typeof q !== 'string') {
        return res.json({ results: [] });
    }

    const query = q.toLowerCase().trim();
    const searchFilters = filters ? JSON.parse(filters as string) : {};
    const results: any[] = [];

    try {
        logExternalApiCall('SearchService', 'search', { query, filters: searchFilters });

        // Search roads
        if (!searchFilters.type || searchFilters.type === 'all' || searchFilters.type === 'road') {
            const roadQuery: any = {
                $or: [
                    { name: { $regex: query, $options: 'i' } },
                    { state: { $regex: query, $options: 'i' } },
                    { district: { $regex: query, $options: 'i' } },
                    { roadType: { $regex: query, $options: 'i' } }
                ]
            };

            // Apply filters
            if (searchFilters.status && searchFilters.status !== 'all') {
                roadQuery.status = searchFilters.status;
            }
            if (searchFilters.state) {
                roadQuery.state = { $regex: searchFilters.state, $options: 'i' };
            }
            if (searchFilters.district) {
                roadQuery.district = { $regex: searchFilters.district, $options: 'i' };
            }

            const roads = await Road.find(roadQuery).limit(10);

            roads.forEach(road => {
                results.push({
                    id: `road-${road._id}`,
                    type: 'road',
                    title: road.name,
                    subtitle: `${road.roadType} • ${road.state}`,
                    description: `${road.length} km road in ${road.district}, ${road.state}`,
                    location: `${road.district}, ${road.state}`,
                    status: road.status,
                    metadata: {
                        roadId: road.roadId,
                        coordinates: road.coordinates[0],
                        state: road.state,
                        district: road.district,
                        roadType: road.roadType
                    }
                });
            });
        }

        // Search contractors
        if (!searchFilters.type || searchFilters.type === 'all' || searchFilters.type === 'contractor') {
            const contractorQuery: any = {
                $or: [
                    { name: { $regex: query, $options: 'i' } },
                    { companyName: { $regex: query, $options: 'i' } },
                    { 'contactInfo.address': { $regex: query, $options: 'i' } },
                    { specialization: { $in: [new RegExp(query, 'i')] } }
                ]
            };

            // Apply rating filter
            if (searchFilters.rating && searchFilters.rating > 0) {
                contractorQuery.rating = { $gte: searchFilters.rating };
            }

            const contractors = await Contractor.find(contractorQuery).limit(10);

            contractors.forEach(contractor => {
                results.push({
                    id: `contractor-${contractor._id}`,
                    type: 'contractor',
                    title: contractor.companyName,
                    subtitle: `${contractor.name} • ${contractor.experience} years experience`,
                    description: `Specializes in: ${contractor.specialization.join(', ')}`,
                    location: contractor.contactInfo.address,
                    rating: contractor.rating,
                    metadata: {
                        contractorId: contractor.contractorId,
                        companyName: contractor.companyName,
                        state: contractor.contactInfo.address.split(',').pop()?.trim(),
                        district: contractor.contactInfo.address.split(',').slice(-2, -1)[0]?.trim()
                    }
                });
            });
        }

        // Search projects
        if (!searchFilters.type || searchFilters.type === 'all' || searchFilters.type === 'project') {
            const projectQuery: any = {
                $or: [
                    { projectName: { $regex: query, $options: 'i' } },
                    { description: { $regex: query, $options: 'i' } }
                ]
            };

            // Apply status filter
            if (searchFilters.status && searchFilters.status !== 'all') {
                projectQuery.status = searchFilters.status;
            }

            const projects = await Project.find(projectQuery).limit(10);

            projects.forEach(project => {
                results.push({
                    id: `project-${project._id}`,
                    type: 'project',
                    title: project.projectName,
                    subtitle: `${project.status} • ${project.progress}% complete`,
                    description: project.description || 'Road construction project',
                    status: project.status,
                    progress: project.progress,
                    metadata: {
                        projectId: project._id.toString(),
                        projectStatus: project.status,
                        startDate: project.startDate,
                        endDate: project.endDate,
                        budget: project.budget
                    }
                });
            });
        }

        // Sort results by relevance (exact matches first, then partial matches)
        results.sort((a, b) => {
            const aExact = a.title.toLowerCase().includes(query) || a.subtitle.toLowerCase().includes(query);
            const bExact = b.title.toLowerCase().includes(query) || b.subtitle.toLowerCase().includes(query);

            if (aExact && !bExact) return -1;
            if (!aExact && bExact) return 1;
            return 0;
        });

        res.json({
            results: results.slice(0, 20), // Limit to 20 results
            total: results.length,
            query,
            filters: searchFilters
        });

    } catch (error) {
        throw new ExternalServiceError('Search Service', 'Failed to perform search', error);
    }
}));

// Advanced search endpoint with external data integration
router.get('/advanced', asyncHandler(async (req, res) => {
    const { q, lat, lng, radius = '5000' } = req.query;

    if (!q || typeof q !== 'string') {
        return res.json({ results: [] });
    }

    const query = q.toLowerCase().trim();
    const results: any[] = [];

    try {
        logExternalApiCall('SearchService', 'advanced-search', { query, lat, lng, radius });

        // If coordinates are provided, search for nearby roads using external data
        if (lat && lng) {
            const externalRoadData = await CacheService.getOrFetch(
                'road-details',
                { lat, lng, radius },
                async () => {
                    // This would normally call the external road details API
                    // For now, we'll return mock data
                    return {
                        roads: [
                            {
                                id: 'external-road-1',
                                name: 'External Highway',
                                highway: 'primary',
                                surface: 'asphalt',
                                condition: 'good'
                            }
                        ],
                        totalFound: 1,
                        searchRadius: radius,
                        coordinates: { lat: parseFloat(lat as string), lng: parseFloat(lng as string) }
                    };
                },
                { ttlHours: 12 }
            );

            // Process external road data
            externalRoadData.roads.forEach((road: any) => {
                if (road.name.toLowerCase().includes(query)) {
                    results.push({
                        id: `external-road-${road.id}`,
                        type: 'road',
                        title: road.name,
                        subtitle: `${road.highway} • External Data`,
                        description: `Road found via external mapping data`,
                        location: `Near coordinates ${lat}, ${lng}`,
                        metadata: {
                            external: true,
                            roadId: road.id,
                            highway: road.highway,
                            surface: road.surface,
                            condition: road.condition,
                            coordinates: { lat: parseFloat(lat as string), lng: parseFloat(lng as string) }
                        }
                    });
                }
            });
        }

        // Also perform regular search
        const regularSearch = await axios.get(`/api/search?q=${encodeURIComponent(query)}`);
        results.push(...regularSearch.data.results);

        res.json({
            results: results.slice(0, 30), // Limit to 30 results for advanced search
            total: results.length,
            query,
            coordinates: lat && lng ? { lat: parseFloat(lat as string), lng: parseFloat(lng as string) } : null,
            radius
        });

    } catch (error) {
        throw new ExternalServiceError('Search Service', 'Failed to perform advanced search', error);
    }
}));

// Search analytics endpoint
router.get('/analytics', asyncHandler(async (req, res) => {
    try {
        // Get search statistics from cache
        const cacheStats = await CacheService.getCacheStats();

        // Mock search analytics (in production, you'd track this in a separate collection)
        const analytics = {
            totalSearches: 1250,
            popularQueries: [
                { query: 'National Highway', count: 45 },
                { query: 'Mumbai', count: 38 },
                { query: 'Bridge Construction', count: 32 },
                { query: 'Delhi', count: 28 },
                { query: 'Road Maintenance', count: 25 }
            ],
            searchTypes: {
                roads: 650,
                contractors: 420,
                projects: 180
            },
            cacheStats,
            lastUpdated: new Date().toISOString()
        };

        res.json(analytics);

    } catch (error) {
        throw new ExternalServiceError('Search Service', 'Failed to fetch search analytics', error);
    }
}));

export default router;
