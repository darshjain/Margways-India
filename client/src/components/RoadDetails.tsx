import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    MapPin,
    Star,
    Users,
    Calendar,
    MessageSquare,
    ThumbsUp,
    Plus,
    Filter,
    Search
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useError } from '../contexts/ErrorContext';

interface RoadDetails {
    road: {
        _id: string;
        name: string;
        roadId: string;
        coordinates: { lat: number; lng: number }[];
        state: string;
        district: string;
        roadType: string;
        length: number;
        currentContractor?: string;
        status: string;
    };
    projects: any[];
    contractor?: any;
    reviews: any[];
}

interface Review {
    _id: string;
    rating: number;
    comment: string;
    category: string;
    userId: {
        username: string;
        profile: {
            firstName: string;
            lastName: string;
        };
    };
    helpful: number;
    createdAt: string;
}

export const RoadDetails: React.FC = () => {
    const { roadId } = useParams<{ roadId: string }>();
    const [roadData, setRoadData] = useState<RoadDetails | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [newReview, setNewReview] = useState({
        rating: 5,
        comment: '',
        category: 'General'
    });
    const [filterCategory, setFilterCategory] = useState('All');
    const [sortBy, setSortBy] = useState('newest');

    const { user } = useAuth();
    const { addError } = useError();

    useEffect(() => {
        if (roadId) {
            fetchRoadDetails();
            fetchReviews();
        }
    }, [roadId]);

    const fetchRoadDetails = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/api/roads/${roadId}`);
            setRoadData(response.data);
        } catch (error) {
            addError(error as Error, 'Failed to fetch road details');
        } finally {
            setLoading(false);
        }
    };

    const fetchReviews = async () => {
        try {
            setReviewsLoading(true);
            const response = await axios.get(`/api/reviews/road/${roadId}`, {
                params: { category: filterCategory !== 'All' ? filterCategory : undefined, sortBy }
            });
            setReviews(response.data.reviews);
        } catch (error) {
            addError(error as Error, 'Failed to fetch reviews');
        } finally {
            setReviewsLoading(false);
        }
    };

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            addError('Please login to submit a review', 'Authentication required');
            return;
        }

        try {
            await axios.post('/api/reviews', {
                roadId,
                ...newReview
            });

            setNewReview({ rating: 5, comment: '', category: 'General' });
            setShowReviewForm(false);
            fetchReviews();
        } catch (error) {
            addError(error as Error, 'Failed to submit review');
        }
    };

    const handleHelpful = async (reviewId: string) => {
        try {
            await axios.post(`/api/reviews/${reviewId}/helpful`);
            fetchReviews();
        } catch (error) {
            addError(error as Error, 'Failed to mark review as helpful');
        }
    };

    useEffect(() => {
        fetchReviews();
    }, [filterCategory, sortBy]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!roadData) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Road Not Found</h2>
                    <p className="text-gray-600 mb-4">The requested road could not be found</p>
                    <Link to="/" className="text-blue-600 hover:text-blue-800">
                        Return to Map
                    </Link>
                </div>
            </div>
        );
    }

    const { road, projects, contractor } = roadData;

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
                    <div className="flex items-start justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">{road.name}</h1>
                            <div className="flex items-center space-x-4 mt-2 text-gray-600">
                                <div className="flex items-center space-x-1">
                                    <MapPin className="h-4 w-4" />
                                    <span>{road.state}, {road.district}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <span className="text-sm">{road.roadType}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                    <span className="text-sm">Length: {road.length} km</span>
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${road.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                road.status === 'Under Construction' ? 'bg-yellow-100 text-yellow-800' :
                                    road.status === 'Maintenance Required' ? 'bg-red-100 text-red-800' :
                                        'bg-blue-100 text-blue-800'
                                }`}>
                                {road.status}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Projects */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Projects</h2>
                            <div className="space-y-4">
                                {projects.map((project) => (
                                    <div key={project._id} className="border rounded-lg p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="font-medium text-gray-900">{project.projectName}</h3>
                                            <span className={`px-2 py-1 rounded text-xs ${project.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                                project.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                {project.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                                            <div className="flex items-center space-x-1">
                                                <Calendar className="h-4 w-4" />
                                                <span>{new Date(project.startDate).toLocaleDateString()}</span>
                                            </div>
                                            <div className="flex items-center space-x-1">
                                                <span>₹{(project.budget / 100000).toFixed(1)}L</span>
                                            </div>
                                        </div>
                                        <div className="mt-2">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm text-gray-600">Progress</span>
                                                <span className="text-sm font-medium text-gray-900">{project.progress}%</span>
                                            </div>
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

                        {/* Reviews Section */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-semibold text-gray-900">Reviews</h2>
                                {user && (
                                    <button
                                        onClick={() => setShowReviewForm(!showReviewForm)}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center space-x-2"
                                    >
                                        <Plus className="h-4 w-4" />
                                        <span>Add Review</span>
                                    </button>
                                )}
                            </div>

                            {/* Review Form */}
                            {showReviewForm && (
                                <div className="border rounded-lg p-4 mb-6">
                                    <h3 className="font-medium text-gray-900 mb-4">Write a Review</h3>
                                    <form onSubmit={handleSubmitReview} className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Rating
                                            </label>
                                            <div className="flex items-center space-x-1">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        onClick={() => setNewReview({ ...newReview, rating: star })}
                                                        className="focus:outline-none"
                                                    >
                                                        <Star
                                                            className={`h-6 w-6 ${star <= newReview.rating ? 'text-yellow-500' : 'text-gray-300'
                                                                }`}
                                                        />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Category
                                            </label>
                                            <select
                                                value={newReview.category}
                                                onChange={(e) => setNewReview({ ...newReview, category: e.target.value })}
                                                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="General">General</option>
                                                <option value="Quality">Quality</option>
                                                <option value="Safety">Safety</option>
                                                <option value="Maintenance">Maintenance</option>
                                                <option value="Traffic">Traffic</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Comment
                                            </label>
                                            <textarea
                                                value={newReview.comment}
                                                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                                                rows={4}
                                                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="Share your experience with this road..."
                                                required
                                            />
                                        </div>

                                        <div className="flex space-x-3">
                                            <button
                                                type="submit"
                                                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                                            >
                                                Submit Review
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setShowReviewForm(false)}
                                                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* Filters */}
                            <div className="flex items-center space-x-4 mb-6">
                                <div className="flex items-center space-x-2">
                                    <Filter className="h-4 w-4 text-gray-500" />
                                    <select
                                        value={filterCategory}
                                        onChange={(e) => setFilterCategory(e.target.value)}
                                        className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="All">All Categories</option>
                                        <option value="General">General</option>
                                        <option value="Quality">Quality</option>
                                        <option value="Safety">Safety</option>
                                        <option value="Maintenance">Maintenance</option>
                                        <option value="Traffic">Traffic</option>
                                    </select>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <Search className="h-4 w-4 text-gray-500" />
                                    <select
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value)}
                                        className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="newest">Newest First</option>
                                        <option value="oldest">Oldest First</option>
                                        <option value="highest">Highest Rating</option>
                                        <option value="lowest">Lowest Rating</option>
                                        <option value="helpful">Most Helpful</option>
                                    </select>
                                </div>
                            </div>

                            {/* Reviews List */}
                            {reviewsLoading ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {reviews.map((review) => (
                                        <div key={review._id} className="border rounded-lg p-4">
                                            <div className="flex items-start justify-between mb-2">
                                                <div className="flex items-center space-x-2">
                                                    <Users className="h-4 w-4 text-gray-500" />
                                                    <span className="font-medium text-gray-900">
                                                        {review.userId.profile.firstName} {review.userId.profile.lastName}
                                                    </span>
                                                    <span className="text-sm text-gray-500">({review.userId.username})</span>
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

                                            <div className="flex items-center space-x-2 mb-2">
                                                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                                    {review.category}
                                                </span>
                                                <span className="text-sm text-gray-500">
                                                    {new Date(review.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>

                                            <p className="text-gray-700 mb-3">{review.comment}</p>

                                            <div className="flex items-center space-x-4">
                                                <button
                                                    onClick={() => handleHelpful(review._id)}
                                                    className="flex items-center space-x-1 text-gray-500 hover:text-blue-600"
                                                >
                                                    <ThumbsUp className="h-4 w-4" />
                                                    <span className="text-sm">Helpful ({review.helpful})</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    {reviews.length === 0 && (
                                        <div className="text-center py-8 text-gray-500">
                                            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                            <p>No reviews yet. Be the first to share your experience!</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Contractor Info */}
                        {contractor && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Contractor</h3>
                                <div className="space-y-3">
                                    <div>
                                        <p className="font-medium text-gray-900">{contractor.name}</p>
                                        <p className="text-sm text-gray-600">{contractor.companyName}</p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Star className="h-4 w-4 text-yellow-500" />
                                        <span className="text-sm">{contractor.rating}/5</span>
                                        <span className="text-sm text-gray-500">
                                            ({contractor.completedProjects}/{contractor.totalProjects} projects)
                                        </span>
                                    </div>
                                    <Link
                                        to={`/contractor/${contractor.contractorId}`}
                                        className="text-blue-600 hover:text-blue-800 text-sm"
                                    >
                                        View Contractor Profile →
                                    </Link>
                                </div>
                            </div>
                        )}

                        {/* Quick Stats */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Total Projects</span>
                                    <span className="font-medium">{projects.length}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Total Reviews</span>
                                    <span className="font-medium">{reviews.length}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Road Length</span>
                                    <span className="font-medium">{road.length} km</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Road Type</span>
                                    <span className="font-medium">{road.roadType}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
