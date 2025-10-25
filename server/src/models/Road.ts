import mongoose, { Document, Schema } from 'mongoose';

export interface IRoad extends Document {
  name: string;
  roadId: string;
  coordinates: {
    lat: number;
    lng: number;
  }[];
  state: string;
  district: string;
  roadType: 'National Highway' | 'State Highway' | 'District Road' | 'Village Road';
  length: number; // in kilometers
  currentContractor?: string;
  status: 'Under Construction' | 'Completed' | 'Maintenance Required' | 'Good Condition';
  createdAt: Date;
  updatedAt: Date;
}

const RoadSchema = new Schema<IRoad>({
  name: { type: String, required: true },
  roadId: { type: String, required: true, unique: true },
  coordinates: [{
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  }],
  state: { type: String, required: true },
  district: { type: String, required: true },
  roadType: { 
    type: String, 
    enum: ['National Highway', 'State Highway', 'District Road', 'Village Road'],
    required: true 
  },
  length: { type: Number, required: true },
  currentContractor: { type: String },
  status: { 
    type: String, 
    enum: ['Under Construction', 'Completed', 'Maintenance Required', 'Good Condition'],
    default: 'Good Condition'
  }
}, {
  timestamps: true
});

export const Road = mongoose.model<IRoad>('Road', RoadSchema);
