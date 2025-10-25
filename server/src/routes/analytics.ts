import express from 'express';
import { Road } from '../models/Road';
import { Project } from '../models/Project';
import { Contractor } from '../models/Contractor';
import { RoadReview } from '../models/RoadReview';

const router = express.Router();

// Get comprehensive analytics dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    // Road statistics
    const totalRoads = await Road.countDocuments();
    const roadsByType = await Road.aggregate([
      { $group: { _id: '$roadType', count: { $sum: 1 } } }
    ]);
    const roadsByStatus = await Road.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Project statistics
    const totalProjects = await Project.countDocuments();
    const projectsByStatus = await Project.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const avgProjectDuration = await Project.aggregate([
      { $match: { endDate: { $exists: true } } },
      {
        $project: {
          duration: { $subtract: ['$endDate', '$startDate'] }
        }
      },
      { $group: { _id: null, avgDuration: { $avg: '$duration' } } }
    ]);

    // Contractor statistics
    const totalContractors = await Contractor.countDocuments();
    const topContractors = await Contractor.find()
      .sort({ rating: -1 })
      .limit(5)
      .select('name companyName rating totalProjects');

    // Review statistics
    const totalReviews = await RoadReview.countDocuments();
    const avgRating = await RoadReview.aggregate([
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);

    // Recent activity
    const recentProjects = await Project.find()
      .populate('roadId', 'name state district')
      .populate('contractorId', 'name companyName')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-__v');

    const recentReviews = await RoadReview.find()
      .populate('userId', 'username')
      .populate('roadId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-__v');

    res.json({
      overview: {
        totalRoads,
        totalProjects,
        totalContractors,
        totalReviews,
        averageRating: avgRating[0]?.avgRating || 0
      },
      roads: {
        byType: roadsByType,
        byStatus: roadsByStatus
      },
      projects: {
        byStatus: projectsByStatus,
        averageDuration: avgProjectDuration[0]?.avgDuration || 0
      },
      contractors: {
        total: totalContractors,
        topRated: topContractors
      },
      recentActivity: {
        projects: recentProjects,
        reviews: recentReviews
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard data', error });
  }
});

// Get performance metrics
router.get('/performance', async (req, res) => {
  try {
    const { timeframe = '30d' } = req.query;
    
    let dateFilter: any = {};
    const now = new Date();
    
    switch (timeframe) {
      case '7d':
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
        break;
      case '90d':
        dateFilter = { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) };
        break;
    }

    // Project completion rates
    const projectMetrics = await Project.aggregate([
      { $match: { createdAt: dateFilter } },
      {
        $group: {
          _id: null,
          totalProjects: { $sum: 1 },
          completedProjects: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
          },
          avgProgress: { $avg: '$progress' }
        }
      }
    ]);

    // Review trends
    const reviewTrends = await RoadReview.aggregate([
      { $match: { createdAt: dateFilter } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Contractor performance
    const contractorPerformance = await Contractor.aggregate([
      {
        $lookup: {
          from: 'projects',
          localField: 'contractorId',
          foreignField: 'contractorId',
          as: 'projects'
        }
      },
      {
        $project: {
          name: 1,
          companyName: 1,
          rating: 1,
          totalProjects: { $size: '$projects' },
          completedProjects: {
            $size: {
              $filter: {
                input: '$projects',
                cond: { $eq: ['$$this.status', 'Completed'] }
              }
            }
          },
          avgProgress: { $avg: '$projects.progress' }
        }
      },
      { $sort: { rating: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      projectMetrics: projectMetrics[0] || {
        totalProjects: 0,
        completedProjects: 0,
        avgProgress: 0
      },
      reviewTrends,
      contractorPerformance
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching performance metrics', error });
  }
});

// Get geographic insights
router.get('/geographic', async (req, res) => {
  try {
    // Roads by state
    const roadsByState = await Road.aggregate([
      { $group: { _id: '$state', count: { $sum: 1 }, totalLength: { $sum: '$length' } } },
      { $sort: { count: -1 } }
    ]);

    // Roads by district
    const roadsByDistrict = await Road.aggregate([
      { $group: { _id: { state: '$state', district: '$district' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    // Project distribution
    const projectDistribution = await Project.aggregate([
      {
        $lookup: {
          from: 'roads',
          localField: 'roadId',
          foreignField: 'roadId',
          as: 'road'
        }
      },
      { $unwind: '$road' },
      {
        $group: {
          _id: '$road.state',
          projectCount: { $sum: 1 },
          totalBudget: { $sum: '$budget' }
        }
      },
      { $sort: { projectCount: -1 } }
    ]);

    res.json({
      roadsByState,
      roadsByDistrict,
      projectDistribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching geographic insights', error });
  }
});

export default router;
