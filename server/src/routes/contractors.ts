import express from 'express';
import { Contractor } from '../models/Contractor';
import { Project } from '../models/Project';

const router = express.Router();

// Get all contractors
router.get('/', async (req, res) => {
  try {
    const contractors = await Contractor.find().select('-__v');
    res.json(contractors);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contractors', error });
  }
});

// Get contractor by ID with projects
router.get('/:contractorId', async (req, res) => {
  try {
    const { contractorId } = req.params;
    
    const contractor = await Contractor.findOne({ contractorId }).select('-__v');
    if (!contractor) {
      return res.status(404).json({ message: 'Contractor not found' });
    }

    // Get projects for this contractor
    const projects = await Project.find({ contractorId })
      .populate('roadId', 'name roadId state district')
      .sort({ startDate: -1 })
      .select('-__v');

    res.json({
      contractor,
      projects
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contractor details', error });
  }
});

// Get contractor performance metrics
router.get('/:contractorId/metrics', async (req, res) => {
  try {
    const { contractorId } = req.params;
    
    const totalProjects = await Project.countDocuments({ contractorId });
    const completedProjects = await Project.countDocuments({ 
      contractorId, 
      status: 'Completed' 
    });
    const inProgressProjects = await Project.countDocuments({ 
      contractorId, 
      status: 'In Progress' 
    });

    const avgProgress = await Project.aggregate([
      { $match: { contractorId } },
      { $group: { _id: null, avgProgress: { $avg: '$progress' } } }
    ]);

    const totalBudget = await Project.aggregate([
      { $match: { contractorId } },
      { $group: { _id: null, totalBudget: { $sum: '$budget' } } }
    ]);

    res.json({
      totalProjects,
      completedProjects,
      inProgressProjects,
      averageProgress: avgProgress[0]?.avgProgress || 0,
      totalBudget: totalBudget[0]?.totalBudget || 0,
      completionRate: totalProjects > 0 ? (completedProjects / totalProjects) * 100 : 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contractor metrics', error });
  }
});

// Create new contractor (admin only)
router.post('/', async (req, res) => {
  try {
    const contractorData = req.body;
    const contractor = new Contractor(contractorData);
    await contractor.save();
    res.status(201).json(contractor);
  } catch (error) {
    res.status(400).json({ message: 'Error creating contractor', error });
  }
});

// Update contractor (admin only)
router.put('/:contractorId', async (req, res) => {
  try {
    const { contractorId } = req.params;
    const updateData = req.body;
    
    const contractor = await Contractor.findOneAndUpdate(
      { contractorId },
      updateData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!contractor) {
      return res.status(404).json({ message: 'Contractor not found' });
    }

    res.json(contractor);
  } catch (error) {
    res.status(400).json({ message: 'Error updating contractor', error });
  }
});

export default router;
