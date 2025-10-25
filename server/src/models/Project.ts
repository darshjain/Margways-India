import mongoose, { Document, Schema } from 'mongoose';

export interface IProject extends Document {
  projectId: string;
  roadId: string;
  contractorId: string;
  projectName: string;
  description: string;
  startDate: Date;
  endDate?: Date;
  budget: number;
  status: 'Planning' | 'In Progress' | 'Completed' | 'On Hold' | 'Cancelled';
  progress: number; // percentage
  milestones: {
    name: string;
    description: string;
    completedDate?: Date;
    status: 'Pending' | 'In Progress' | 'Completed';
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>({
  projectId: { type: String, required: true, unique: true },
  roadId: { type: String, required: true },
  contractorId: { type: String, required: true },
  projectName: { type: String, required: true },
  description: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date },
  budget: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['Planning', 'In Progress', 'Completed', 'On Hold', 'Cancelled'],
    default: 'Planning'
  },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  milestones: [{
    name: { type: String, required: true },
    description: { type: String },
    completedDate: { type: Date },
    status: { 
      type: String, 
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending'
    }
  }]
}, {
  timestamps: true
});

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
