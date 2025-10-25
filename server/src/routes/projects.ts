import express from 'express';
import { Project } from '../models/Project';
import { Road } from '../models/Road';
import { Contractor } from '../models/Contractor';

const router = express.Router();

// Get all projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('roadId', 'name roadId state district')
      .populate('contractorId', 'name companyName')
      .sort({ startDate: -1 })
      .select('-__v');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects', error });
  }
});

// Get project by ID
router.get('/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const project = await Project.findOne({ projectId })
      .populate('roadId', 'name roadId state district coordinates')
      .populate('contractorId', 'name companyName contactInfo')
      .select('-__v');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project details', error });
  }
});

// Get projects by road
router.get('/road/:roadId', async (req, res) => {
  try {
    const { roadId } = req.params;
    
    const projects = await Project.find({ roadId })
      .populate('contractorId', 'name companyName')
      .sort({ startDate: -1 })
      .select('-__v');

    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects for road', error });
  }
});

// Get projects by contractor
router.get('/contractor/:contractorId', async (req, res) => {
  try {
    const { contractorId } = req.params;
    
    const projects = await Project.find({ contractorId })
      .populate('roadId', 'name roadId state district')
      .sort({ startDate: -1 })
      .select('-__v');

    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects for contractor', error });
  }
});

// Create new project (admin only)
router.post('/', async (req, res) => {
  try {
    const projectData = req.body;
    
    // Verify road and contractor exist
    const road = await Road.findOne({ roadId: projectData.roadId });
    const contractor = await Contractor.findOne({ contractorId: projectData.contractorId });
    
    if (!road) {
      return res.status(400).json({ message: 'Road not found' });
    }
    if (!contractor) {
      return res.status(400).json({ message: 'Contractor not found' });
    }

    const project = new Project(projectData);
    await project.save();
    
    // Update road's current contractor
    await Road.findOneAndUpdate(
      { roadId: projectData.roadId },
      { currentContractor: projectData.contractorId }
    );

    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ message: 'Error creating project', error });
  }
});

// Update project (admin only)
router.put('/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const updateData = req.body;
    
    const project = await Project.findOneAndUpdate(
      { projectId },
      updateData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    res.status(400).json({ message: 'Error updating project', error });
  }
});

// Update project milestone
router.patch('/:projectId/milestones/:milestoneIndex', async (req, res) => {
  try {
    const { projectId, milestoneIndex } = req.params;
    const { status, completedDate } = req.body;
    
    const project = await Project.findOne({ projectId });
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const milestoneIndexNum = parseInt(milestoneIndex);
    if (milestoneIndexNum >= project.milestones.length) {
      return res.status(400).json({ message: 'Invalid milestone index' });
    }

    project.milestones[milestoneIndexNum].status = status;
    if (completedDate) {
      project.milestones[milestoneIndexNum].completedDate = new Date(completedDate);
    }

    await project.save();
    res.json(project);
  } catch (error) {
    res.status(400).json({ message: 'Error updating milestone', error });
  }
});

export default router;
