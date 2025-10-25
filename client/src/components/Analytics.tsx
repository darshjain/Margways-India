import React, { useState, useEffect } from 'react';
import {
    BarChart3,
    TrendingUp,
    MapPin,
    Users,
    Calendar,
    DollarSign,
    CheckCircle,
    Clock,
    AlertCircle
} from 'lucide-react';
import axios from 'axios';
import { useError } from '../contexts/ErrorContext';

interface AnalyticsData {
    overview: {
        totalRoads: number;
        totalProjects: number;
        totalContractors: number;
        totalReviews: number;
        averageRating: number;
    };
    roads: {
        byType: Array<{ _id: string; count: number }>;
        byStatus: Array<{ _id: string; count: number }>;
    };
    projects: {
        byStatus: Array<{ _id: string; count: number }>;
        averageDuration: number;
    };
    contractors: {
        total: number;
        topRated: Array<{
            _id: string;
            name: string;
            companyName: string;
            rating: number;
            totalProjects: number;
        }>;
    };
    recentActivity: {
        projects: Array<{
            _id: string;
            projectName: string;
            status: string;
            progress: number;
            roadId: { name: string; state: string; district: string };
            contractorId: { name: string; companyName: string };
            createdAt: string;
        }>;
        reviews: Array<{
            _id: string;
            rating: number;
            comment: string;
            roadId: { name: string };
            userId: { username: string };
            createdAt: string;
        }>;
    };
}

interface PerformanceData {
    projectMetrics: {
        totalProjects: number;
        completedProjects: number;
        avgProgress: number;
    };
    reviewTrends: Array<{
        _id: { year: number; month: number; day: number };
        count: number;
        avgRating: number;
    }>;
    contractorPerformance: Array<{
        name: string;
        companyName: string;
        rating: number;
        totalProjects: number;
        completedProjects: number;
        avgProgress: number;
    }>;
}

interface GeographicData {
    roadsByState: Array<{ _id: string; count: number; totalLength: number }>;
    roadsByDistrict: Array<{ _id: { state: string; district: string }; count: number }>;
    projectDistribution: Array<{ _id: string; projectCount: number; totalBudget: number }>;
}

export const Analytics: React.FC = () => {
    const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
    const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
    const [geographicData, setGeographicData] = useState<GeographicData | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'performance' | 'geographic'>('overview');
    const { addError } = useError();

    useEffect(() => {
        fetchAnalyticsData();
    }, []);

    const fetchAnalyticsData = async () => {
        try {
            setLoading(true);
            const [analytics, performance, geographic] = await Promise.all([
                axios.get('/api/analytics/dashboard'),
                axios.get('/api/analytics/performance'),
                axios.get('/api/analytics/geographic')
            ]);

            setAnalyticsData(analytics.data);
            setPerformanceData(performance.data);
            setGeographicData(geographic.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch analytics data');
        } finally {
            setLoading(false);
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Completed': return <CheckCircle className="h-5 w-5 text-green-600" />;
            case 'In Progress': return <Clock className="h-5 w-5 text-blue-600" />;
            case 'Planning': return <AlertCircle className="h-5 w-5 text-yellow-600" />;
            case 'On Hold': return <AlertCircle className="h-5 w-5 text-red-600" />;
            default: return <Clock className="h-5 w-5 text-gray-600" />;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Completed': return 'bg-green-100 text-green-800';
            case 'In Progress': return 'bg-blue-100 text-blue-800';
            case 'Planning': return 'bg-yellow-100 text-yellow-800';
            case 'On Hold': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!analyticsData) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">No Analytics Data</h2>
                    <p className="text-gray-600">Unable to load analytics data</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
                    <p className="mt-2 text-gray-600">Comprehensive insights into road infrastructure and contractor performance</p>
                </div>

                {/* Tab Navigation */}
                <div className="mb-8">
                    <nav className="flex space-x-8">
                        {[
                            { id: 'overview', label: 'Overview', icon: BarChart3 },
                            { id: 'performance', label: 'Performance', icon: TrendingUp },
                            { id: 'geographic', label: 'Geographic', icon: MapPin }
                        ].map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={`flex items-center space-x-2 px-4 py-2 border-b-2 font-medium text-sm ${activeTab === tab.id
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="space-y-8">
                        {/* Overview Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <MapPin className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Total Roads</p>
                                        <p className="text-2xl font-bold text-gray-900">{analyticsData.overview.totalRoads}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-green-100 rounded-lg">
                                        <BarChart3 className="h-6 w-6 text-green-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Total Projects</p>
                                        <p className="text-2xl font-bold text-gray-900">{analyticsData.overview.totalProjects}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-purple-100 rounded-lg">
                                        <Users className="h-6 w-6 text-purple-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Contractors</p>
                                        <p className="text-2xl font-bold text-gray-900">{analyticsData.overview.totalContractors}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-yellow-100 rounded-lg">
                                        <Calendar className="h-6 w-6 text-yellow-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Total Reviews</p>
                                        <p className="text-2xl font-bold text-gray-900">{analyticsData.overview.totalReviews}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-indigo-100 rounded-lg">
                                        <TrendingUp className="h-6 w-6 text-indigo-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Avg Rating</p>
                                        <p className="text-2xl font-bold text-gray-900">{analyticsData.overview.averageRating.toFixed(1)}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Charts */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Roads by Type */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Roads by Type</h3>
                                <div className="space-y-3">
                                    {analyticsData.roads.byType.map((item) => (
                                        <div key={item._id} className="flex items-center justify-between">
                                            <span className="text-sm text-gray-600">{item._id}</span>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-blue-600 h-2 rounded-full"
                                                        style={{ width: `${(item.count / analyticsData.overview.totalRoads) * 100}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{item.count}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Projects by Status */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Projects by Status</h3>
                                <div className="space-y-3">
                                    {analyticsData.projects.byStatus.map((item) => (
                                        <div key={item._id} className="flex items-center justify-between">
                                            <div className="flex items-center space-x-2">
                                                {getStatusIcon(item._id)}
                                                <span className="text-sm text-gray-600">{item._id}</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-green-600 h-2 rounded-full"
                                                        style={{ width: `${(item.count / analyticsData.overview.totalProjects) * 100}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{item.count}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Top Contractors */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Rated Contractors</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {analyticsData.contractors.topRated.map((contractor) => (
                                    <div key={contractor._id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                                        <h4 className="font-medium text-gray-900">{contractor.name}</h4>
                                        <p className="text-sm text-gray-600">{contractor.companyName}</p>
                                        <div className="flex items-center space-x-2 mt-2">
                                            <TrendingUp className="h-4 w-4 text-yellow-500" />
                                            <span className="text-sm font-medium">{contractor.rating}/5</span>
                                            <span className="text-sm text-gray-500">({contractor.totalProjects} projects)</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Recent Projects */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Projects</h3>
                                <div className="space-y-4">
                                    {analyticsData.recentActivity.projects.map((project) => (
                                        <div key={project._id} className="border rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-2">
                                                <h4 className="font-medium text-gray-900">{project.projectName}</h4>
                                                <span className={`px-2 py-1 rounded text-xs ${getStatusColor(project.status)}`}>
                                                    {project.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-2">
                                                {project.roadId.name}, {project.roadId.state}
                                            </p>
                                            <p className="text-sm text-gray-500 mb-2">
                                                Contractor: {project.contractorId.companyName}
                                            </p>
                                            <div className="flex items-center justify-between">
                                                <div className="w-full bg-gray-200 rounded-full h-2 mr-4">
                                                    <div
                                                        className="bg-blue-600 h-2 rounded-full"
                                                        style={{ width: `${project.progress}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{project.progress}%</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Recent Reviews */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reviews</h3>
                                <div className="space-y-4">
                                    {analyticsData.recentActivity.reviews.map((review) => (
                                        <div key={review._id} className="border rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center space-x-2">
                                                    <Users className="h-4 w-4 text-gray-500" />
                                                    <span className="text-sm font-medium text-gray-900">{review.userId.username}</span>
                                                </div>
                                                <div className="flex items-center space-x-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <TrendingUp
                                                            key={i}
                                                            className={`h-4 w-4 ${i < review.rating ? 'text-yellow-500' : 'text-gray-300'}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-sm text-gray-700 mb-2">{review.comment}</p>
                                            <p className="text-xs text-gray-500">
                                                {review.roadId.name} • {new Date(review.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Performance Tab */}
                {activeTab === 'performance' && performanceData && (
                    <div className="space-y-8">
                        {/* Performance Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-green-100 rounded-lg">
                                        <CheckCircle className="h-6 w-6 text-green-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {performanceData.projectMetrics.totalProjects > 0
                                                ? ((performanceData.projectMetrics.completedProjects / performanceData.projectMetrics.totalProjects) * 100).toFixed(1)
                                                : 0}%
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <TrendingUp className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Avg Progress</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {performanceData.projectMetrics.avgProgress.toFixed(1)}%
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center">
                                    <div className="p-2 bg-purple-100 rounded-lg">
                                        <DollarSign className="h-6 w-6 text-purple-600" />
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Total Projects</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {performanceData.projectMetrics.totalProjects}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Contractor Performance */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Contractor Performance</h3>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Contractor
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Rating
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Projects
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Completion Rate
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Avg Progress
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {performanceData.contractorPerformance.map((contractor, index) => (
                                            <tr key={index}>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-900">{contractor.name}</div>
                                                        <div className="text-sm text-gray-500">{contractor.companyName}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <TrendingUp className="h-4 w-4 text-yellow-500 mr-1" />
                                                        <span className="text-sm text-gray-900">{contractor.rating}/5</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {contractor.totalProjects}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {contractor.totalProjects > 0
                                                        ? ((contractor.completedProjects / contractor.totalProjects) * 100).toFixed(1)
                                                        : 0}%
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {contractor.avgProgress.toFixed(1)}%
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Geographic Tab */}
                {activeTab === 'geographic' && geographicData && (
                    <div className="space-y-8">
                        {/* Roads by State */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Roads by State</h3>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                State
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Road Count
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Total Length (km)
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {geographicData.roadsByState.map((state, index) => (
                                            <tr key={index}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {state._id}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {state.count}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {state.totalLength.toFixed(1)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Project Distribution */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Distribution by State</h3>
                            <div className="space-y-4">
                                {geographicData.projectDistribution.map((state, index) => (
                                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                                        <div>
                                            <h4 className="font-medium text-gray-900">{state._id}</h4>
                                            <p className="text-sm text-gray-600">{state.projectCount} projects</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-medium text-gray-900">
                                                ₹{(state.totalBudget / 10000000).toFixed(1)}Cr
                                            </p>
                                            <p className="text-xs text-gray-500">Total Budget</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
