import mongoose, { Document, Schema } from 'mongoose';

export interface IContractor extends Document {
  name: string;
  contractorId: string;
  companyName: string;
  contactInfo: {
    email: string;
    phone: string;
    address: string;
  };
  licenseNumber: string;
  experience: number; // years
  specialization: string[];
  rating: number; // average rating from users
  totalProjects: number;
  completedProjects: number;
  createdAt: Date;
  updatedAt: Date;
}

const ContractorSchema = new Schema<IContractor>({
  name: { type: String, required: true },
  contractorId: { type: String, required: true, unique: true },
  companyName: { type: String, required: true },
  contactInfo: {
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true }
  },
  licenseNumber: { type: String, required: true },
  experience: { type: Number, required: true },
  specialization: [{ type: String }],
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalProjects: { type: Number, default: 0 },
  completedProjects: { type: Number, default: 0 }
}, {
  timestamps: true
});

export const Contractor = mongoose.model<IContractor>('Contractor', ContractorSchema);
