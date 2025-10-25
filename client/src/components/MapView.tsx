import React, { useState, useEffect, useCallback, useRef } from 'react';
import Map, {
    Marker,
    Popup,
    Source,
    Layer,
    NavigationControl,
    FullscreenControl,
    GeolocateControl,
    ScaleControl
} from 'react-map-gl';
import axios from 'axios';
import { MapPin, Info, Star, Calendar, Users, TrendingUp, AlertCircle, Loader } from 'lucide-react';
import { useError } from '../contexts/ErrorContext';

// Mapbox access token - using your actual token
const MAPBOX_ACCESS_TOKEN = 'pk.eyJ1IjoiZGFyc2hqYWluIiwiYSI6ImNtaDZkNDJveDA2ejkybW9keWxha3M1bG0ifQ.P5ESGiORkvC020-UeAG58A';

interface Road {
    _id: string;
    name: string;
    roadId: string;
    coordinates: { lat: number; lng: number }[];
    state: string;
    district: string;
    roadType: 'National Highway' | 'State Highway' | 'District Road' | 'Village Road';
    length: number;
    currentContractor?: string;
    status: 'Under Construction' | 'Completed' | 'Maintenance Required' | 'Good Condition';
    createdAt: Date;
    updatedAt: Date;
}

interface Contractor {
    _id: string;
    name: string;
    companyName: string;
    rating: number;
    totalProjects: number;
    completedProjects: number;
}

interface Project {
    _id: string;
    projectName: string;
    status: string;
    progress: number;
    startDate: string;
    endDate?: string;
    budget: number;
}

interface RoadDetails {
    road: Road;
    projects: Project[];
    contractor?: Contractor;
    reviews: any[];
}

interface ExternalRoadData {
    roads: any[];
    totalFound: number;
    searchRadius: string;
    coordinates: { lat: number; lng: number };
}

interface ContractorData {
    contractorId: string;
    companyName: string;
    registrationNumber: string;
    licenseType: string;
    registrationDate: string;
    validity: string;
    contactInfo: {
        address: string;
        phone: string;
        email: string;
        website: string;
    };
    certifications: string[];
    specializations: string[];
    financialInfo: {
        annualTurnover: number;
        creditRating: string;
        bankGuarantee: number;
    };
    lastUpdated: string;
}

interface ContractorHistory {
    contractorId: string;
    totalProjects: number;
    projects: any[];
    summary: {
        completedProjects: number;
        averageRating: string;
        averageQualityScore: string;
        totalBudgetHandled: number;
    };
}

interface RoadHistory {
    roadId: string;
    roadName: string;
    constructionTimeline: any[];
    milestones: any[];
    contractors: any[];
    statistics: {
        totalCost: number;
        totalLength: number;
        constructionTime: number;
        averageDailyTraffic: number;
        accidentsReduction: number;
        economicImpact: number;
    };
}

interface RoadConditions {
    coordinates: { lat: number; lng: number };
    timestamp: string;
    trafficConditions: {
        congestionLevel: string;
        averageSpeed: number;
        estimatedDelay: number;
        flowRate: number;
    };
    roadConditions: {
        surfaceCondition: string;
        potholes: number;
        cracks: number;
        roughness: number;
    };
    incidents: any[];
    weather: {
        condition: string;
        temperature: number;
        visibility: number;
        precipitation: number;
    };
    maintenance: {
        lastMaintenance: string;
        nextScheduled: string;
        maintenanceType: string;
    };
}

export const MapView: React.FC = () => {
    const [roads, setRoads] = useState<Road[]>([]);
    const [selectedRoad, setSelectedRoad] = useState<RoadDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [mapLoading, setMapLoading] = useState(false);
    const [viewState, setViewState] = useState({
        longitude: 78.9629,
        latitude: 20.5937,
        zoom: 6
    });
    const [popupInfo, setPopupInfo] = useState<{ road: Road; lngLat: [number, number] } | null>(null);

    // External data states
    const [externalRoadData, setExternalRoadData] = useState<ExternalRoadData | null>(null);
    const [contractorData, setContractorData] = useState<ContractorData | null>(null);
    const [contractorHistory, setContractorHistory] = useState<ContractorHistory | null>(null);
    const [roadHistory, setRoadHistory] = useState<RoadHistory | null>(null);
    const [roadConditions, setRoadConditions] = useState<RoadConditions | null>(null);
    const [externalDataLoading, setExternalDataLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'contractor' | 'history' | 'conditions'>('overview');

    const { addError } = useError();
    const mapRef = useRef<any>(null);

    useEffect(() => {
        fetchRoads();
    }, []);

    const fetchRoads = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get('/api/roads');
            setRoads(response.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch roads');
        } finally {
            setLoading(false);
        }
    }, [addError]);

    const fetchExternalRoadData = useCallback(async (lat: number, lng: number) => {
        try {
            const response = await axios.get(`/api/external-data/road-details/${lat}/${lng}`);
            setExternalRoadData(response.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch external road data');
        }
    }, [addError]);

    const fetchContractorData = useCallback(async (contractorId: string) => {
        try {
            const [contractorResponse, historyResponse] = await Promise.all([
                axios.get(`/api/external-data/contractor/${contractorId}`),
                axios.get(`/api/external-data/contractor-history/${contractorId}`)
            ]);
            setContractorData(contractorResponse.data);
            setContractorHistory(historyResponse.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch contractor data');
        }
    }, [addError]);

    const fetchRoadHistory = useCallback(async (roadId: string) => {
        try {
            const response = await axios.get(`/api/external-data/road-history/${roadId}`);
            setRoadHistory(response.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch road history');
        }
    }, [addError]);

    const fetchRoadConditions = useCallback(async (lat: number, lng: number) => {
        try {
            const response = await axios.get(`/api/external-data/road-conditions/${lat}/${lng}`);
            setRoadConditions(response.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch road conditions');
        }
    }, [addError]);

    const handleRoadClick = useCallback(async (roadId: string) => {
        try {
            setMapLoading(true);
            setExternalDataLoading(true);

            // Fetch basic road details
            const response = await axios.get(`/api/roads/${roadId}`);
            setSelectedRoad(response.data);

            // Fetch external data
            const road = response.data.road;
            if (road && road.coordinates && road.coordinates.length > 0) {
                const { lat, lng } = road.coordinates[0];

                // Fetch all external data in parallel
                await Promise.all([
                    fetchExternalRoadData(lat, lng),
                    fetchRoadHistory(roadId),
                    fetchRoadConditions(lat, lng)
                ]);

                // Fetch contractor data if available
                if (road.currentContractor) {
                    await fetchContractorData(road.currentContractor);
                }
            }

            setActiveTab('overview');
        } catch (error) {
            addError(error as Error, 'Failed to fetch road details');
        } finally {
            setMapLoading(false);
            setExternalDataLoading(false);
        }
    }, [addError, fetchExternalRoadData, fetchContractorData, fetchRoadHistory, fetchRoadConditions]);

    const handleMapClick = useCallback((event: any) => {
        const { lngLat } = event;

        // Find nearby roads
        const nearbyRoad = roads.find(road =>
            road.coordinates.some(coord =>
                Math.abs(coord.lat - lngLat.lat) < 0.1 && Math.abs(coord.lng - lngLat.lng) < 0.1
            )
        );

        if (nearbyRoad) {
            setPopupInfo({ road: nearbyRoad, lngLat: [lngLat.lng, lngLat.lat] });
        }
    }, [roads]);

    const getRoadColor = (status: string) => {
        switch (status) {
            case 'Completed': return '#10b981';
            case 'Under Construction': return '#f59e0b';
            case 'Maintenance Required': return '#ef4444';
            case 'Good Condition': return '#3b82f6';
            default: return '#6b7280';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Completed': return '✅';
            case 'Under Construction': return '🚧';
            case 'Maintenance Required': return '⚠️';
            case 'Good Condition': return '✅';
            default: return '📍';
        }
    };

    const createRoadGeoJSON = (road: Road) => ({
        type: 'Feature' as const,
        properties: {
            roadId: road.roadId,
            name: road.name,
            status: road.status,
            roadType: road.roadType,
            length: road.length
        },
        geometry: {
            type: 'LineString' as const,
            coordinates: road.coordinates.map(coord => [coord.lng, coord.lat])
        }
    });

    const roadFeatures = roads.map(createRoadGeoJSON);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-50">
                <div className="text-center">
                    <Loader className="h-12 w-12 text-blue-600 animate-spin mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Roads</h2>
                    <p className="text-gray-600">Fetching road data from the server...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex">
            {/* Map Container */}
            <div className="flex-1 relative">
                <Map
                    ref={mapRef}
                    {...viewState}
                    onMove={evt => setViewState(evt.viewState)}
                    onClick={handleMapClick}
                    mapboxAccessToken={MAPBOX_ACCESS_TOKEN}
                    style={{ width: '100%', height: '100%' }}
                    mapStyle="mapbox://styles/mapbox/streets-v12"
                    attributionControl={false}
                >
                    {/* Navigation Controls */}
                    <NavigationControl position="top-left" />
                    <FullscreenControl position="top-left" />
                    <GeolocateControl position="top-left" />
                    <ScaleControl position="bottom-left" />

                    {/* Roads as GeoJSON Source */}
                    <Source
                        id="roads"
                        type="geojson"
                        data={{
                            type: 'FeatureCollection',
                            features: roadFeatures
                        }}
                    >
                        <Layer
                            id="road-lines"
                            type="line"
                            paint={{
                                'line-color': [
                                    'case',
                                    ['==', ['get', 'status'], 'Completed'], '#10b981',
                                    ['==', ['get', 'status'], 'Under Construction'], '#f59e0b',
                                    ['==', ['get', 'status'], 'Maintenance Required'], '#ef4444',
                                    '#3b82f6'
                                ],
                                'line-width': 4,
                                'line-opacity': 0.8
                            }}
                        />
                        <Layer
                            id="road-labels"
                            type="symbol"
                            layout={{
                                'text-field': ['get', 'name'],
                                'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
                                'text-offset': [0, 1.5],
                                'text-anchor': 'top',
                                'text-size': 12
                            }}
                            paint={{
                                'text-color': '#000',
                                'text-halo-color': '#fff',
                                'text-halo-width': 2
                            }}
                        />
                    </Source>

                    {/* Road Markers */}
                    {roads.map((road) =>
                        road.coordinates.map((coord, index) => (
                            <Marker
                                key={`${road.roadId}-${index}`}
                                longitude={coord.lng}
                                latitude={coord.lat}
                                onClick={() => handleRoadClick(road.roadId)}
                            >
                                <div className="cursor-pointer">
                                    <div
                                        className="w-4 h-4 rounded-full border-2 border-white shadow-lg"
                                        style={{ backgroundColor: getRoadColor(road.status) }}
                                    />
                                </div>
                            </Marker>
                        ))
                    )}

                    {/* Popup for clicked roads */}
                    {popupInfo && (
                        <Popup
                            longitude={popupInfo.lngLat[0]}
                            latitude={popupInfo.lngLat[1]}
                            onClose={() => setPopupInfo(null)}
                            closeButton={true}
                            closeOnClick={false}
                            className="road-popup"
                        >
                            <div className="p-3 min-w-64">
                                <h3 className="font-semibold text-lg mb-2">{popupInfo.road.name}</h3>
                                <div className="space-y-2 text-sm">
                                    <div className="flex items-center space-x-2">
                                        <MapPin className="h-4 w-4 text-gray-500" />
                                        <span>{popupInfo.road.state}, {popupInfo.road.district}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Info className="h-4 w-4 text-gray-500" />
                                        <span>{popupInfo.road.roadType}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <TrendingUp className="h-4 w-4 text-gray-500" />
                                        <span>Length: {popupInfo.road.length} km</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className="text-lg">{getStatusIcon(popupInfo.road.status)}</span>
                                        <span className="font-medium">{popupInfo.road.status}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        handleRoadClick(popupInfo.road.roadId);
                                        setPopupInfo(null);
                                    }}
                                    className="mt-3 w-full bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm"
                                >
                                    View Details
                                </button>
                            </div>
                        </Popup>
                    )}

                    {/* Loading overlay */}
                    {mapLoading && (
                        <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center z-10">
                            <div className="bg-white rounded-lg p-4 flex items-center space-x-3">
                                <Loader className="h-5 w-5 text-blue-600 animate-spin" />
                                <span className="text-gray-700">Loading road details...</span>
                            </div>
                        </div>
                    )}
                </Map>
            </div>

            {/* Road Details Sidebar */}
            {selectedRoad && (
                <div className="w-96 bg-white shadow-lg overflow-y-auto">
                    <div className="p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-bold text-gray-900">{selectedRoad.road.name}</h2>
                            <button
                                onClick={() => {
                                    setSelectedRoad(null);
                                    setExternalRoadData(null);
                                    setContractorData(null);
                                    setContractorHistory(null);
                                    setRoadHistory(null);
                                    setRoadConditions(null);
                                }}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Tab Navigation */}
                        <div className="flex space-x-1 mb-6 bg-gray-100 rounded-lg p-1">
                            <button
                                onClick={() => setActiveTab('overview')}
                                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'overview'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Overview
                            </button>
                            <button
                                onClick={() => setActiveTab('contractor')}
                                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'contractor'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Contractor
                            </button>
                            <button
                                onClick={() => setActiveTab('history')}
                                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'history'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                History
                            </button>
                            <button
                                onClick={() => setActiveTab('conditions')}
                                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'conditions'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Conditions
                            </button>
                        </div>

                        {/* External Data Loading Indicator */}
                        {externalDataLoading && (
                            <div className="mb-4 p-3 bg-blue-50 rounded-lg flex items-center space-x-2">
                                <Loader className="h-4 w-4 text-blue-600 animate-spin" />
                                <span className="text-sm text-blue-600">Loading external data...</span>
                            </div>
                        )}

                        {/* Tab Content */}
                        {activeTab === 'overview' && (
                            <div className="space-y-6">
                                {/* Road Info */}
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <MapPin className="h-5 w-5 text-blue-600" />
                                        <span className="text-sm text-gray-600">
                                            {selectedRoad.road.state}, {selectedRoad.road.district}
                                        </span>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <Info className="h-5 w-5 text-green-600" />
                                        <span className="text-sm">{selectedRoad.road.roadType}</span>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <TrendingUp className="h-5 w-5 text-purple-600" />
                                        <span className="text-sm">Length: {selectedRoad.road.length} km</span>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <span className="text-lg">{getStatusIcon(selectedRoad.road.status)}</span>
                                        <span className="text-sm font-medium">{selectedRoad.road.status}</span>
                                    </div>
                                </div>

                                {/* External Road Data */}
                                {externalRoadData && (
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-3">External Road Data</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Roads Found:</span>
                                                <span className="font-medium">{externalRoadData.totalFound}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Search Radius:</span>
                                                <span className="font-medium">{externalRoadData.searchRadius}m</span>
                                            </div>
                                        </div>
                                        {externalRoadData.roads.slice(0, 3).map((road, index) => (
                                            <div key={index} className="mt-3 p-2 bg-white rounded border">
                                                <div className="font-medium text-sm">{road.name}</div>
                                                <div className="text-xs text-gray-500">{road.highway} • {road.surface || 'Unknown surface'}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Current Contractor */}
                                {selectedRoad.contractor && (
                                    <div className="bg-blue-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-2">Current Contractor</h3>
                                        <div className="space-y-2">
                                            <p className="font-medium">{selectedRoad.contractor.name}</p>
                                            <p className="text-sm text-gray-600">{selectedRoad.contractor.companyName}</p>
                                            <div className="flex items-center space-x-2">
                                                <Star className="h-4 w-4 text-yellow-500" />
                                                <span className="text-sm">{selectedRoad.contractor.rating}/5</span>
                                                <span className="text-sm text-gray-500">
                                                    ({selectedRoad.contractor.completedProjects}/{selectedRoad.contractor.totalProjects} projects)
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Projects */}
                                <div>
                                    <h3 className="font-semibold text-lg mb-3">Recent Projects</h3>
                                    <div className="space-y-3">
                                        {selectedRoad.projects.slice(0, 3).map((project) => (
                                            <div key={project._id} className="border rounded-lg p-3">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-medium">{project.projectName}</h4>
                                                    <span className={`px-2 py-1 rounded text-xs ${project.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                        project.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                                            'bg-gray-100 text-gray-800'
                                                        }`}>
                                                        {project.status}
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                    <div className="flex items-center space-x-1">
                                                        <Calendar className="h-4 w-4" />
                                                        <span>{new Date(project.startDate).toLocaleDateString()}</span>
                                                    </div>
                                                    <div className="flex items-center space-x-1">
                                                        <TrendingUp className="h-4 w-4" />
                                                        <span>{project.progress}%</span>
                                                    </div>
                                                </div>
                                                <div className="mt-2">
                                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                                        <div
                                                            className="bg-blue-600 h-2 rounded-full"
                                                            style={{ width: `${project.progress}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Reviews */}
                                <div>
                                    <h3 className="font-semibold text-lg mb-3">Recent Reviews</h3>
                                    <div className="space-y-3">
                                        {selectedRoad.reviews.slice(0, 3).map((review: any) => (
                                            <div key={review._id} className="border rounded-lg p-3">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center space-x-2">
                                                        <Users className="h-4 w-4 text-gray-500" />
                                                        <span className="text-sm font-medium">{review.userId?.username}</span>
                                                    </div>
                                                    <div className="flex items-center space-x-1">
                                                        {[...Array(5)].map((_, i) => (
                                                            <Star
                                                                key={i}
                                                                className={`h-4 w-4 ${i < review.rating ? 'text-yellow-500' : 'text-gray-300'}`}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                                <p className="text-sm text-gray-700">{review.comment}</p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {new Date(review.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Contractor Tab */}
                        {activeTab === 'contractor' && contractorData && (
                            <div className="space-y-6">
                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Company Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Company:</span>
                                            <span className="font-medium">{contractorData.companyName}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Registration:</span>
                                            <span className="font-medium">{contractorData.registrationNumber}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">License Type:</span>
                                            <span className="font-medium">{contractorData.licenseType}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Valid Until:</span>
                                            <span className="font-medium">{new Date(contractorData.validity).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-green-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Contact Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-start space-x-2">
                                            <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                                            <span>{contractorData.contactInfo.address}</span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-gray-500">📞</span>
                                            <span>{contractorData.contactInfo.phone}</span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-gray-500">✉️</span>
                                            <span>{contractorData.contactInfo.email}</span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-gray-500">🌐</span>
                                            <a href={contractorData.contactInfo.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                {contractorData.contactInfo.website}
                                            </a>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-purple-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Certifications</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {contractorData.certifications.map((cert, index) => (
                                            <span key={index} className="px-2 py-1 bg-white rounded text-xs font-medium">
                                                {cert}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-yellow-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Specializations</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {contractorData.specializations.map((spec, index) => (
                                            <span key={index} className="px-2 py-1 bg-white rounded text-xs font-medium">
                                                {spec}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Financial Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Annual Turnover:</span>
                                            <span className="font-medium">₹{(contractorData.financialInfo.annualTurnover / 10000000).toFixed(1)} Cr</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Credit Rating:</span>
                                            <span className="font-medium">{contractorData.financialInfo.creditRating}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Bank Guarantee:</span>
                                            <span className="font-medium">₹{(contractorData.financialInfo.bankGuarantee / 1000000).toFixed(1)}M</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Contractor History Summary */}
                                {contractorHistory && (
                                    <div className="bg-indigo-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-3">Project History Summary</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Total Projects:</span>
                                                <span className="font-medium">{contractorHistory.totalProjects}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Completed:</span>
                                                <span className="font-medium">{contractorHistory.summary.completedProjects}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Average Rating:</span>
                                                <span className="font-medium">{contractorHistory.summary.averageRating}/5</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Quality Score:</span>
                                                <span className="font-medium">{contractorHistory.summary.averageQualityScore}/100</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Total Budget:</span>
                                                <span className="font-medium">₹{(contractorHistory.summary.totalBudgetHandled / 100000000).toFixed(1)} Cr</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* History Tab */}
                        {activeTab === 'history' && roadHistory && (
                            <div className="space-y-6">
                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Construction Timeline</h3>
                                    <div className="space-y-4">
                                        {roadHistory.constructionTimeline.map((phase, index) => (
                                            <div key={index} className="border-l-4 border-blue-500 pl-4 pb-4">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-medium">{phase.phase}</h4>
                                                    <span className={`px-2 py-1 rounded text-xs ${phase.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                            phase.status === 'Ongoing' ? 'bg-blue-100 text-blue-800' :
                                                                'bg-gray-100 text-gray-800'
                                                        }`}>
                                                        {phase.status}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-600 mb-2">{phase.description}</p>
                                                <div className="flex items-center justify-between text-xs text-gray-500">
                                                    <span>{new Date(phase.startDate).toLocaleDateString()} - {new Date(phase.endDate).toLocaleDateString()}</span>
                                                    <span>₹{(phase.budget / 1000000).toFixed(1)}M</span>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">Contractor: {phase.contractor}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Key Milestones</h3>
                                    <div className="space-y-3">
                                        {roadHistory.milestones.map((milestone, index) => (
                                            <div key={index} className="flex items-start space-x-3">
                                                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                                                <div>
                                                    <div className="font-medium text-sm">{milestone.event}</div>
                                                    <div className="text-xs text-gray-500">{new Date(milestone.date).toLocaleDateString()}</div>
                                                    <div className="text-xs text-gray-600 mt-1">{milestone.description}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-green-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Contractors Involved</h3>
                                    <div className="space-y-3">
                                        {roadHistory.contractors.map((contractor, index) => (
                                            <div key={index} className="bg-white p-3 rounded border">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-medium text-sm">{contractor.name}</h4>
                                                    <div className="flex items-center space-x-1">
                                                        <Star className="h-3 w-3 text-yellow-500" />
                                                        <span className="text-xs">{contractor.rating}</span>
                                                    </div>
                                                </div>
                                                <div className="text-xs text-gray-600 mb-1">{contractor.role}</div>
                                                <div className="text-xs text-gray-500 mb-2">{contractor.period}</div>
                                                <div className="flex flex-wrap gap-1">
                                                    {contractor.projects.map((project, pIndex) => (
                                                        <span key={pIndex} className="px-2 py-1 bg-gray-100 rounded text-xs">
                                                            {project}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-purple-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Project Statistics</h3>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Total Cost:</span>
                                            <span className="font-medium">₹{(roadHistory.statistics.totalCost / 100000000).toFixed(1)} Cr</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Length:</span>
                                            <span className="font-medium">{roadHistory.statistics.totalLength} km</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Construction Time:</span>
                                            <span className="font-medium">{roadHistory.statistics.constructionTime} months</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Daily Traffic:</span>
                                            <span className="font-medium">{roadHistory.statistics.averageDailyTraffic.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Accident Reduction:</span>
                                            <span className="font-medium">{roadHistory.statistics.accidentsReduction}%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Economic Impact:</span>
                                            <span className="font-medium">₹{(roadHistory.statistics.economicImpact / 100000000).toFixed(1)} Cr</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Conditions Tab */}
                        {activeTab === 'conditions' && roadConditions && (
                            <div className="space-y-6">
                                <div className="bg-red-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Traffic Conditions</h3>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Congestion:</span>
                                            <span className={`font-medium ${roadConditions.trafficConditions.congestionLevel === 'High' ? 'text-red-600' :
                                                    roadConditions.trafficConditions.congestionLevel === 'Medium' ? 'text-yellow-600' :
                                                        'text-green-600'
                                                }`}>
                                                {roadConditions.trafficConditions.congestionLevel}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Avg Speed:</span>
                                            <span className="font-medium">{roadConditions.trafficConditions.averageSpeed} km/h</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Estimated Delay:</span>
                                            <span className="font-medium">{roadConditions.trafficConditions.estimatedDelay} min</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Flow Rate:</span>
                                            <span className="font-medium">{roadConditions.trafficConditions.flowRate} vehicles/h</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-yellow-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Road Conditions</h3>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Surface:</span>
                                            <span className={`font-medium ${roadConditions.roadConditions.surfaceCondition === 'Excellent' ? 'text-green-600' :
                                                    roadConditions.roadConditions.surfaceCondition === 'Good' ? 'text-blue-600' :
                                                        roadConditions.roadConditions.surfaceCondition === 'Fair' ? 'text-yellow-600' :
                                                            'text-red-600'
                                                }`}>
                                                {roadConditions.roadConditions.surfaceCondition}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Potholes:</span>
                                            <span className="font-medium">{roadConditions.roadConditions.potholes}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Cracks:</span>
                                            <span className="font-medium">{roadConditions.roadConditions.cracks}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Roughness:</span>
                                            <span className="font-medium">{roadConditions.roadConditions.roughness} IRI</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Weather Conditions</h3>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Condition:</span>
                                            <span className="font-medium">{roadConditions.weather.condition}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Temperature:</span>
                                            <span className="font-medium">{roadConditions.weather.temperature}°C</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Visibility:</span>
                                            <span className="font-medium">{roadConditions.weather.visibility} km</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Precipitation:</span>
                                            <span className="font-medium">{roadConditions.weather.precipitation} mm</span>
                                        </div>
                                    </div>
                                </div>

                                {roadConditions.incidents.length > 0 && (
                                    <div className="bg-red-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-lg mb-3">Active Incidents</h3>
                                        <div className="space-y-3">
                                            {roadConditions.incidents.map((incident, index) => (
                                                <div key={index} className="bg-white p-3 rounded border">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h4 className="font-medium text-sm">{incident.type}</h4>
                                                        <span className={`px-2 py-1 rounded text-xs ${incident.severity === 'Major' ? 'bg-red-100 text-red-800' :
                                                                incident.severity === 'Minor' ? 'bg-yellow-100 text-yellow-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                            }`}>
                                                            {incident.severity}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-gray-600 mb-1">{incident.location}</div>
                                                    <div className="text-xs text-gray-500">
                                                        Reported: {new Date(incident.reportedAt).toLocaleString()}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        Est. Clearance: {incident.estimatedClearance} minutes
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="bg-green-50 p-4 rounded-lg">
                                    <h3 className="font-semibold text-lg mb-3">Maintenance Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Last Maintenance:</span>
                                            <span className="font-medium">{new Date(roadConditions.maintenance.lastMaintenance).toLocaleDateString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Next Scheduled:</span>
                                            <span className="font-medium">{new Date(roadConditions.maintenance.nextScheduled).toLocaleDateString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Type:</span>
                                            <span className="font-medium">{roadConditions.maintenance.maintenanceType}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-xs text-gray-500 text-center">
                                    Last updated: {new Date(roadConditions.timestamp).toLocaleString()}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};