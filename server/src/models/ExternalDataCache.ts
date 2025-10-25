import mongoose, { Document, Schema } from 'mongoose';

export interface IExternalDataCache extends Document {
  cacheKey: string;
  dataType: 'road-details' | 'contractor' | 'contractor-history' | 'road-history' | 'road-conditions' | 'traffic' | 'satellite' | 'government' | 'quality-assessment' | 'environmental';
  data: any;
  coordinates?: {
    lat: number;
    lng: number;
  };
  searchRadius?: number;
  contractorId?: string;
  roadId?: string;
  state?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ExternalDataCacheSchema = new Schema<IExternalDataCache>({
  cacheKey: { 
    type: String, 
    required: true, 
    unique: true,
    index: true 
  },
  dataType: { 
    type: String, 
    required: true,
    enum: ['road-details', 'contractor', 'contractor-history', 'road-history', 'road-conditions', 'traffic', 'satellite', 'government', 'quality-assessment', 'environmental'],
    index: true
  },
  data: { 
    type: Schema.Types.Mixed, 
    required: true 
  },
  coordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  searchRadius: { type: Number },
  contractorId: { type: String, index: true },
  roadId: { type: String, index: true },
  state: { type: String, index: true },
  expiresAt: { 
    type: Date, 
    required: true,
    index: { expireAfterSeconds: 0 } // TTL index
  }
}, {
  timestamps: true
});

// Create compound indexes for efficient querying
ExternalDataCacheSchema.index({ dataType: 1, coordinates: 1 });
ExternalDataCacheSchema.index({ dataType: 1, contractorId: 1 });
ExternalDataCacheSchema.index({ dataType: 1, roadId: 1 });
ExternalDataCacheSchema.index({ dataType: 1, state: 1 });

export const ExternalDataCache = mongoose.model<IExternalDataCache>('ExternalDataCache', ExternalDataCacheSchema);
