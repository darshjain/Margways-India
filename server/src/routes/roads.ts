import express from 'express';
import { Road } from '../models/Road';
import { Project } from '../models/Project';
import { Contractor } from '../models/Contractor';
import { RoadReview } from '../models/RoadReview';

const router = express.Router();

// Get all roads
router.get('/', async (req, res) => {
  try {
    const roads = await Road.find().select('-__v');
    res.json(roads);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching roads', error });
  }
});

// Get road by ID with detailed information
router.get('/:roadId', async (req, res) => {
  try {
    const { roadId } = req.params;
    
    const road = await Road.findOne({ roadId }).select('-__v');
    if (!road) {
      return res.status(404).json({ message: 'Road not found' });
    }

    // Get projects for this road
    const projects = await Project.find({ roadId }).select('-__v');
    
    // Get contractor information if exists
    let contractor = null;
    if (road.currentContractor) {
      contractor = await Contractor.findOne({ contractorId: road.currentContractor }).select('-__v');
    }

    // Get recent reviews
    const reviews = await RoadReview.find({ roadId })
      .populate('userId', 'username profile.firstName profile.lastName')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('-__v');

    res.json({
      road,
      projects,
      contractor,
      reviews
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching road details', error });
  }
});

// Get roads by location (state/district)
router.get('/location/:state/:district?', async (req, res) => {
  try {
    const { state, district } = req.params;
    const query: any = { state };
    
    if (district) {
      query.district = district;
    }

    const roads = await Road.find(query).select('-__v');
    res.json(roads);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching roads by location', error });
  }
});

// Create new road (admin only)
router.post('/', async (req, res) => {
  try {
    const roadData = req.body;
    const road = new Road(roadData);
    await road.save();
    res.status(201).json(road);
  } catch (error) {
    res.status(400).json({ message: 'Error creating road', error });
  }
});

// Update road (admin only)
router.put('/:roadId', async (req, res) => {
  try {
    const { roadId } = req.params;
    const updateData = req.body;
    
    const road = await Road.findOneAndUpdate(
      { roadId },
      updateData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!road) {
      return res.status(404).json({ message: 'Road not found' });
    }

    res.json(road);
  } catch (error) {
    res.status(400).json({ message: 'Error updating road', error });
  }
});

// Get road statistics
router.get('/:roadId/stats', async (req, res) => {
  try {
    const { roadId } = req.params;
    
    const totalProjects = await Project.countDocuments({ roadId });
    const completedProjects = await Project.countDocuments({ roadId, status: 'Completed' });
    const totalReviews = await RoadReview.countDocuments({ roadId });
    
    const avgRating = await RoadReview.aggregate([
      { $match: { roadId } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);

    res.json({
      totalProjects,
      completedProjects,
      totalReviews,
      averageRating: avgRating[0]?.avgRating || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching road statistics', error });
  }
});

export default router;
