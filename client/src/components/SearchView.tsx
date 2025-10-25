import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
    Search,
    MapPin,
    Building,
    Road,
    Star,
    Filter,
    Loader,
    X,
    TrendingUp,
    Calendar,
    Users,
    AlertCircle,
    CheckCircle,
    Clock
} from 'lucide-react';
import { useError } from '../contexts/ErrorContext';

interface SearchResult {
    id: string;
    type: 'road' | 'contractor' | 'project';
    title: string;
    subtitle: string;
    description: string;
    location?: string;
    status?: string;
    rating?: number;
    progress?: number;
    metadata: {
        roadId?: string;
        contractorId?: string;
        projectId?: string;
        coordinates?: { lat: number; lng: number };
        state?: string;
        district?: string;
        roadType?: string;
        companyName?: string;
        projectStatus?: string;
        startDate?: string;
        endDate?: string;
        budget?: number;
    };
}

interface SearchFilters {
    type: 'all' | 'road' | 'contractor' | 'project';
    status: 'all' | 'completed' | 'in-progress' | 'planned' | 'maintenance';
    state: string;
    district: string;
    rating: number;
}

export const SearchView: React.FC = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
    const [filters, setFilters] = useState<SearchFilters>({
        type: 'all',
        status: 'all',
        state: '',
        district: '',
        rating: 0
    });

    const { addError } = useError();
    const searchTimeoutRef = useRef<NodeJS.Timeout>();
    const suggestionsTimeoutRef = useRef<NodeJS.Timeout>();

    // Debounced search function
    const performSearch = useCallback(async (query: string) => {
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }

        try {
            setLoading(true);
            const response = await axios.get(`/api/search?q=${encodeURIComponent(query)}&filters=${JSON.stringify(filters)}`);
            setSearchResults(response.data.results || []);
        } catch (error) {
            addError(error as Error, 'Failed to search');
            setSearchResults([]);
        } finally {
            setLoading(false);
        }
    }, [filters, addError]);

    // Debounced suggestions function
    const fetchSuggestions = useCallback(async (query: string) => {
        if (!query.trim()) {
            setSuggestions([]);
            return;
        }

        try {
            const response = await axios.get(`/api/search/suggestions?q=${encodeURIComponent(query)}`);
            setSuggestions(response.data.suggestions || []);
        } catch (error) {
            console.error('Failed to fetch suggestions:', error);
            setSuggestions([]);
        }
    }, []);

    // Handle search input changes
    useEffect(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            performSearch(searchQuery);
        }, 300);

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchQuery, performSearch]);

    // Handle suggestions
    useEffect(() => {
        if (suggestionsTimeoutRef.current) {
            clearTimeout(suggestionsTimeoutRef.current);
        }

        suggestionsTimeoutRef.current = setTimeout(() => {
            fetchSuggestions(searchQuery);
        }, 150);

        return () => {
            if (suggestionsTimeoutRef.current) {
                clearTimeout(suggestionsTimeoutRef.current);
            }
        };
    }, [searchQuery, fetchSuggestions]);

    // Handle filter changes
    useEffect(() => {
        if (searchQuery.trim()) {
            performSearch(searchQuery);
        }
    }, [filters, performSearch, searchQuery]);

    const handleSuggestionClick = (suggestion: string) => {
        setSearchQuery(suggestion);
        setSuggestions([]);
    };

    const handleResultClick = async (result: SearchResult) => {
        setSelectedResult(result);

        // Fetch detailed information based on result type
        try {
            let detailedData;
            switch (result.type) {
                case 'road':
                    detailedData = await axios.get(`/api/roads/${result.metadata.roadId}`);
                    break;
                case 'contractor':
                    detailedData = await axios.get(`/api/contractors/${result.metadata.contractorId}`);
                    break;
                case 'project':
                    detailedData = await axios.get(`/api/projects/${result.metadata.projectId}`);
                    break;
            }

            if (detailedData) {
                setSelectedResult({ ...result, ...detailedData.data });
            }
        } catch (error) {
            addError(error as Error, 'Failed to fetch detailed information');
        }
    };

    const clearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
        setSuggestions([]);
        setSelectedResult(null);
    };

    const getResultIcon = (type: string) => {
        switch (type) {
            case 'road': return <Road className="h-5 w-5 text-blue-600" />;
            case 'contractor': return <Building className="h-5 w-5 text-green-600" />;
            case 'project': return <TrendingUp className="h-5 w-5 text-purple-600" />;
            default: return <Search className="h-5 w-5 text-gray-600" />;
        }
    };

    const getStatusIcon = (status?: string) => {
        switch (status) {
            case 'Completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'In Progress': return <Clock className="h-4 w-4 text-blue-500" />;
            case 'Planned': return <Calendar className="h-4 w-4 text-yellow-500" />;
            case 'Maintenance Required': return <AlertCircle className="h-4 w-4 text-red-500" />;
            default: return <Clock className="h-4 w-4 text-gray-500" />;
        }
    };

    const filteredResults = searchResults.filter(result => {
        if (filters.type !== 'all' && result.type !== filters.type) return false;
        if (filters.status !== 'all' && result.status !== filters.status) return false;
        if (filters.state && result.metadata.state !== filters.state) return false;
        if (filters.district && result.metadata.district !== filters.district) return false;
        if (filters.rating > 0 && (result.rating || 0) < filters.rating) return false;
        return true;
    });

    return (
        <div className="h-screen flex flex-col bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <h1 className="text-2xl font-bold text-gray-900">Search Roads & Contractors</h1>
                        <div className="flex items-center space-x-4">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${showFilters
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                            >
                                <Filter className="h-4 w-4" />
                                <span>Filters</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex">
                {/* Search Sidebar */}
                <div className="w-96 bg-white shadow-lg flex flex-col">
                    {/* Search Input */}
                    <div className="p-6 border-b">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search roads, contractors, projects..."
                                className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                            {searchQuery && (
                                <button
                                    onClick={clearSearch}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                >
                                    <X className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                                </button>
                            )}
                        </div>

                        {/* Suggestions Dropdown */}
                        {suggestions.length > 0 && (
                            <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
                                {suggestions.map((suggestion, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handleSuggestionClick(suggestion)}
                                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        {suggestion}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Filters */}
                    {showFilters && (
                        <div className="p-6 border-b bg-gray-50">
                            <h3 className="text-sm font-medium text-gray-900 mb-4">Filters</h3>
                            <div className="space-y-4">
                                {/* Type Filter */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                                    <select
                                        value={filters.type}
                                        onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    >
                                        <option value="all">All Types</option>
                                        <option value="road">Roads</option>
                                        <option value="contractor">Contractors</option>
                                        <option value="project">Projects</option>
                                    </select>
                                </div>

                                {/* Status Filter */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                    <select
                                        value={filters.status}
                                        onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    >
                                        <option value="all">All Status</option>
                                        <option value="completed">Completed</option>
                                        <option value="in-progress">In Progress</option>
                                        <option value="planned">Planned</option>
                                        <option value="maintenance">Maintenance</option>
                                    </select>
                                </div>

                                {/* State Filter */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                                    <input
                                        type="text"
                                        value={filters.state}
                                        onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                                        placeholder="Enter state..."
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    />
                                </div>

                                {/* District Filter */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">District</label>
                                    <input
                                        type="text"
                                        value={filters.district}
                                        onChange={(e) => setFilters({ ...filters, district: e.target.value })}
                                        placeholder="Enter district..."
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    />
                                </div>

                                {/* Rating Filter */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="range"
                                            min="0"
                                            max="5"
                                            step="0.5"
                                            value={filters.rating}
                                            onChange={(e) => setFilters({ ...filters, rating: parseFloat(e.target.value) })}
                                            className="flex-1"
                                        />
                                        <span className="text-sm text-gray-600">{filters.rating}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Search Results */}
                    <div className="flex-1 overflow-y-auto">
                        {loading && (
                            <div className="p-6 text-center">
                                <Loader className="h-6 w-6 text-blue-600 animate-spin mx-auto mb-2" />
                                <p className="text-sm text-gray-600">Searching...</p>
                            </div>
                        )}

                        {!loading && searchQuery && filteredResults.length === 0 && (
                            <div className="p-6 text-center">
                                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                <p className="text-gray-600">No results found for "{searchQuery}"</p>
                                <p className="text-sm text-gray-500 mt-2">Try adjusting your search terms or filters</p>
                            </div>
                        )}

                        {!loading && filteredResults.length > 0 && (
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-medium text-gray-900">Results</h3>
                                    <span className="text-sm text-gray-500">{filteredResults.length} found</span>
                                </div>
                                <div className="space-y-3">
                                    {filteredResults.map((result) => (
                                        <div
                                            key={result.id}
                                            onClick={() => handleResultClick(result)}
                                            className="p-4 border rounded-lg cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition-colors"
                                        >
                                            <div className="flex items-start space-x-3">
                                                {getResultIcon(result.type)}
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-medium text-gray-900 truncate">
                                                        {result.title}
                                                    </h4>
                                                    <p className="text-sm text-gray-600 truncate">
                                                        {result.subtitle}
                                                    </p>
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        {result.description}
                                                    </p>
                                                    <div className="flex items-center space-x-4 mt-2">
                                                        {result.location && (
                                                            <div className="flex items-center space-x-1">
                                                                <MapPin className="h-3 w-3 text-gray-400" />
                                                                <span className="text-xs text-gray-500">{result.location}</span>
                                                            </div>
                                                        )}
                                                        {result.status && (
                                                            <div className="flex items-center space-x-1">
                                                                {getStatusIcon(result.status)}
                                                                <span className="text-xs text-gray-500">{result.status}</span>
                                                            </div>
                                                        )}
                                                        {result.rating && (
                                                            <div className="flex items-center space-x-1">
                                                                <Star className="h-3 w-3 text-yellow-400" />
                                                                <span className="text-xs text-gray-500">{result.rating}/5</span>
                                                            </div>
                                                        )}
                                                        {result.progress && (
                                                            <div className="flex items-center space-x-1">
                                                                <TrendingUp className="h-3 w-3 text-blue-400" />
                                                                <span className="text-xs text-gray-500">{result.progress}%</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {!searchQuery && (
                            <div className="p-6 text-center">
                                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                <p className="text-gray-600">Start typing to search</p>
                                <p className="text-sm text-gray-500 mt-2">Search for roads, contractors, or projects</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Results Detail Panel */}
                <div className="flex-1 bg-white">
                    {selectedResult ? (
                        <div className="h-full overflow-y-auto">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center space-x-3">
                                        {getResultIcon(selectedResult.type)}
                                        <div>
                                            <h2 className="text-2xl font-bold text-gray-900">{selectedResult.title}</h2>
                                            <p className="text-gray-600">{selectedResult.subtitle}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setSelectedResult(null)}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <X className="h-6 w-6" />
                                    </button>
                                </div>

                                {/* Result Details */}
                                <div className="space-y-6">
                                    {/* Basic Information */}
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-3">Basic Information</h3>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="text-gray-600">Type:</span>
                                                <span className="ml-2 font-medium capitalize">{selectedResult.type}</span>
                                            </div>
                                            {selectedResult.metadata.state && (
                                                <div>
                                                    <span className="text-gray-600">State:</span>
                                                    <span className="ml-2 font-medium">{selectedResult.metadata.state}</span>
                                                </div>
                                            )}
                                            {selectedResult.metadata.district && (
                                                <div>
                                                    <span className="text-gray-600">District:</span>
                                                    <span className="ml-2 font-medium">{selectedResult.metadata.district}</span>
                                                </div>
                                            )}
                                            {selectedResult.metadata.roadType && (
                                                <div>
                                                    <span className="text-gray-600">Road Type:</span>
                                                    <span className="ml-2 font-medium">{selectedResult.metadata.roadType}</span>
                                                </div>
                                            )}
                                            {selectedResult.metadata.companyName && (
                                                <div>
                                                    <span className="text-gray-600">Company:</span>
                                                    <span className="ml-2 font-medium">{selectedResult.metadata.companyName}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Status and Progress */}
                                    {(selectedResult.status || selectedResult.progress) && (
                                        <div className="bg-blue-50 p-4 rounded-lg">
                                            <h3 className="font-semibold text-lg mb-3">Status & Progress</h3>
                                            <div className="space-y-3">
                                                {selectedResult.status && (
                                                    <div className="flex items-center space-x-2">
                                                        {getStatusIcon(selectedResult.status)}
                                                        <span className="font-medium">{selectedResult.status}</span>
                                                    </div>
                                                )}
                                                {selectedResult.progress && (
                                                    <div>
                                                        <div className="flex justify-between text-sm mb-1">
                                                            <span>Progress</span>
                                                            <span>{selectedResult.progress}%</span>
                                                        </div>
                                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                                            <div
                                                                className="bg-blue-600 h-2 rounded-full"
                                                                style={{ width: `${selectedResult.progress}%` }}
                                                            ></div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Rating */}
                                    {selectedResult.rating && (
                                        <div className="bg-yellow-50 p-4 rounded-lg">
                                            <h3 className="font-semibold text-lg mb-3">Rating</h3>
                                            <div className="flex items-center space-x-2">
                                                <div className="flex items-center">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`h-5 w-5 ${i < selectedResult.rating! ? 'text-yellow-400' : 'text-gray-300'}`}
                                                        />
                                                    ))}
                                                </div>
                                                <span className="font-medium">{selectedResult.rating}/5</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Project Details */}
                                    {selectedResult.type === 'project' && (
                                        <div className="bg-purple-50 p-4 rounded-lg">
                                            <h3 className="font-semibold text-lg mb-3">Project Details</h3>
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                {selectedResult.metadata.startDate && (
                                                    <div>
                                                        <span className="text-gray-600">Start Date:</span>
                                                        <span className="ml-2 font-medium">
                                                            {new Date(selectedResult.metadata.startDate).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                )}
                                                {selectedResult.metadata.endDate && (
                                                    <div>
                                                        <span className="text-gray-600">End Date:</span>
                                                        <span className="ml-2 font-medium">
                                                            {new Date(selectedResult.metadata.endDate).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                )}
                                                {selectedResult.metadata.budget && (
                                                    <div>
                                                        <span className="text-gray-600">Budget:</span>
                                                        <span className="ml-2 font-medium">
                                                            ₹{(selectedResult.metadata.budget / 1000000).toFixed(1)}M
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Description */}
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-3">Description</h3>
                                        <p className="text-gray-700">{selectedResult.description}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center">
                            <div className="text-center">
                                <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a result to view details</h3>
                                <p className="text-gray-600">Click on any search result to see detailed information</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
