import express from 'express';
import { RoadReview } from '../models/RoadReview';
import { authenticateToken } from './users';

const router = express.Router();

// Get reviews for a specific road
router.get('/road/:roadId', async (req, res) => {
  try {
    const { roadId } = req.params;
    const { page = 1, limit = 10, category, sortBy = 'newest' } = req.query;
    
    const query: any = { roadId };
    if (category) {
      query.category = category;
    }

    const sortOptions: any = {};
    switch (sortBy) {
      case 'newest':
        sortOptions.createdAt = -1;
        break;
      case 'oldest':
        sortOptions.createdAt = 1;
        break;
      case 'highest':
        sortOptions.rating = -1;
        break;
      case 'lowest':
        sortOptions.rating = 1;
        break;
      case 'helpful':
        sortOptions.helpful = -1;
        break;
    }

    const reviews = await RoadReview.find(query)
      .populate('userId', 'username profile.firstName profile.lastName')
      .sort(sortOptions)
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit))
      .select('-__v');

    const totalReviews = await RoadReview.countDocuments(query);

    res.json({
      reviews,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(totalReviews / Number(limit)),
        totalReviews,
        hasNext: Number(page) < Math.ceil(totalReviews / Number(limit)),
        hasPrev: Number(page) > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error });
  }
});

// Create new review
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { roadId, rating, comment, category, images } = req.body;
    const userId = req.user.userId;

    // Check if user already reviewed this road
    const existingReview = await RoadReview.findOne({ roadId, userId });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this road' });
    }

    const review = new RoadReview({
      reviewId: `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      roadId,
      userId,
      rating,
      comment,
      category,
      images: images || []
    });

    await review.save();
    await review.populate('userId', 'username profile.firstName profile.lastName');

    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ message: 'Error creating review', error });
  }
});

// Update review
router.put('/:reviewId', authenticateToken, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.userId;
    const updateData = req.body;

    const review = await RoadReview.findOneAndUpdate(
      { reviewId, userId },
      updateData,
      { new: true, runValidators: true }
    ).populate('userId', 'username profile.firstName profile.lastName');

    if (!review) {
      return res.status(404).json({ message: 'Review not found or unauthorized' });
    }

    res.json(review);
  } catch (error) {
    res.status(400).json({ message: 'Error updating review', error });
  }
});

// Delete review
router.delete('/:reviewId', authenticateToken, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.userId;

    const review = await RoadReview.findOneAndDelete({ reviewId, userId });
    if (!review) {
      return res.status(404).json({ message: 'Review not found or unauthorized' });
    }

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error });
  }
});

// Mark review as helpful
router.post('/:reviewId/helpful', async (req, res) => {
  try {
    const { reviewId } = req.params;

    const review = await RoadReview.findOneAndUpdate(
      { reviewId },
      { $inc: { helpful: 1 } },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    res.json({ helpful: review.helpful });
  } catch (error) {
    res.status(500).json({ message: 'Error updating helpful count', error });
  }
});

// Get review statistics for a road
router.get('/road/:roadId/stats', async (req, res) => {
  try {
    const { roadId } = req.params;

    const stats = await RoadReview.aggregate([
      { $match: { roadId } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating'
          },
          categoryDistribution: {
            $push: '$category'
          }
        }
      }
    ]);

    if (stats.length === 0) {
      return res.json({
        totalReviews: 0,
        averageRating: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        categoryDistribution: {}
      });
    }

    const stat = stats[0];
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    stat.ratingDistribution.forEach((rating: number) => {
      ratingDistribution[rating as keyof typeof ratingDistribution]++;
    });

    const categoryDistribution: any = {};
    stat.categoryDistribution.forEach((category: string) => {
      categoryDistribution[category] = (categoryDistribution[category] || 0) + 1;
    });

    res.json({
      totalReviews: stat.totalReviews,
      averageRating: Math.round(stat.averageRating * 10) / 10,
      ratingDistribution,
      categoryDistribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching review statistics', error });
  }
});

export default router;
