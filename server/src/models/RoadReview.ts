import mongoose, { Document, Schema } from 'mongoose';

export interface IRoadReview extends Document {
  reviewId: string;
  roadId: string;
  userId: string;
  rating: number; // 1-5 stars
  comment: string;
  category: 'Quality' | 'Safety' | 'Maintenance' | 'Traffic' | 'General';
  images?: string[]; // URLs to uploaded images
  helpful: number; // number of users who found this helpful
  createdAt: Date;
  updatedAt: Date;
}

const RoadReviewSchema = new Schema<IRoadReview>({
  reviewId: { type: String, required: true, unique: true },
  roadId: { type: String, required: true },
  userId: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Quality', 'Safety', 'Maintenance', 'Traffic', 'General'],
    required: true 
  },
  images: [{ type: String }],
  helpful: { type: Number, default: 0 }
}, {
  timestamps: true
});

export const RoadReview = mongoose.model<IRoadReview>('RoadReview', RoadReviewSchema);
