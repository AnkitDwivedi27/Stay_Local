import { Schema, model, Model, HydratedDocument } from 'mongoose';
import {
  AIItineraryRecord,
  ItineraryDay,
  AuthoritativeBudget,
  AIConversationMessage,
  TripInterest,
  TravelStyle,
} from '../types/ai-planner.types';

export interface AIItineraryDoc extends Omit<AIItineraryRecord, 'createdAt' | 'updatedAt'> {
  createdAt?: Date;
  updatedAt?: Date;
}

export type AIItineraryDocument = HydratedDocument<AIItineraryDoc>;
export type AIItineraryModelType = Model<AIItineraryDoc>;

const ItineraryActivitySchema = new Schema(
  {
    timeSlot: {
      type: String,
      enum: ['morning', 'afternoon', 'evening'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    activityType: {
      type: String,
      enum: [
        'stay_checkin',
        'stay_checkout',
        'homestay_relaxation',
        'experience',
        'trek',
        'culture',
        'food',
        'craft_visit',
        'sightseeing',
        'transit',
      ],
      required: true,
    },
    estimatedDuration: { type: String, default: '2 hours', trim: true },
    estimatedCost: { type: Number, default: 0, min: 0 },
    linkedStayId: { type: String, trim: true },
    linkedExperienceId: { type: String, trim: true },
    linkedTreasureId: { type: String, trim: true },
    linkedGuideExperienceId: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const ItineraryDaySchema = new Schema<ItineraryDay>(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    date: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    theme: { type: String, required: true, trim: true },
    activities: { type: [ItineraryActivitySchema], default: [] },
    dayNotes: { type: String, trim: true },
  },
  { _id: false }
);

const AuthoritativeBudgetSchema = new Schema<AuthoritativeBudget>(
  {
    totalBudget: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    accommodation: {
      stayId: { type: String, trim: true },
      stayName: { type: String, trim: true },
      nights: { type: Number, default: 1, min: 1 },
      pricePerNight: { type: Number, default: 1800, min: 0 },
      baseAmount: { type: Number, default: 1800, min: 0 },
      communityFee: { type: Number, default: 90, min: 0 },
      taxAmount: { type: Number, default: 90, min: 0 },
      totalStayCost: { type: Number, default: 1980, min: 0 },
      isVerifiedRate: { type: Boolean, default: false },
    },
    activities: {
      estimatedCost: { type: Number, default: 0, min: 0 },
      breakdown: [
        {
          name: { type: String, required: true },
          cost: { type: Number, default: 0, min: 0 },
          isKnownPrice: { type: Boolean, default: false },
          entityId: { type: String, trim: true },
        },
      ],
    },
    food: {
      dailyPerPersonRate: { type: Number, default: 500, min: 0 },
      totalFoodCost: { type: Number, default: 0, min: 0 },
      notes: { type: String, trim: true },
    },
    transportation: {
      estimatedCost: { type: Number, default: 0, min: 0 },
      notes: { type: String, trim: true },
    },
    miscellaneous: {
      estimatedCost: { type: Number, default: 0, min: 0 },
      notes: { type: String, trim: true },
    },
    grandTotal: { type: Number, required: true, min: 0 },
    budgetUtilizationPercent: { type: Number, default: 100 },
    status: {
      type: String,
      enum: ['within_budget', 'budget_exceeded'],
      default: 'within_budget',
    },
    difference: { type: Number, default: 0 },
    advice: { type: String, trim: true },
  },
  { _id: false }
);

const ConversationMessageSchema = new Schema<AIConversationMessage>(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, trim: true },
    timestamp: { type: String, default: () => new Date().toISOString() },
    itineraryVersion: { type: Number, default: 1 },
  },
  { _id: false }
);

const AIItinerarySchema = new Schema<AIItineraryDoc, AIItineraryModelType>(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    destinationId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    destinationName: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    tripTitle: {
      type: String,
      required: true,
      trim: true,
    },
    tripSummary: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: String,
      required: true,
      trim: true,
    },
    endDate: {
      type: String,
      required: true,
      trim: true,
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    travellers: {
      adults: { type: Number, required: true, min: 1 },
      children: { type: Number, default: 0, min: 0 },
      total: { type: Number, required: true, min: 1 },
    },
    budgetInput: {
      type: Number,
      required: true,
      min: 0,
    },
    interests: {
      type: [String],
      enum: ['nature', 'adventure', 'culture', 'local_food', 'sightseeing', 'relaxation'] as TripInterest[],
      default: ['nature', 'culture'],
    },
    travelStyle: {
      type: String,
      enum: ['relaxed', 'balanced', 'adventurous'] as TravelStyle[],
      default: 'balanced',
    },
    preferences: {
      type: String,
      trim: true,
    },
    recommendedStayIds: {
      type: [String],
      default: [],
    },
    recommendedExperienceIds: {
      type: [String],
      default: [],
    },
    recommendedTreasureIds: {
      type: [String],
      default: [],
    },
    recommendedGuideExperienceIds: {
      type: [String],
      default: [],
    },
    days: {
      type: [ItineraryDaySchema],
      default: [],
    },
    budgetBreakdown: {
      type: AuthoritativeBudgetSchema,
      required: true,
    },
    conversationHistory: {
      type: [ConversationMessageSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'saved', 'archived'],
      default: 'saved',
      index: true,
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete (ret as Record<string, unknown>)._id;
        delete (ret as Record<string, unknown>).__v;
        return ret;
      },
    },
  }
);

AIItinerarySchema.index({ userId: 1, createdAt: -1 });
AIItinerarySchema.index({ destinationId: 1, status: 1 });

export const AIItineraryModel: AIItineraryModelType = model<AIItineraryDoc>(
  'AIItinerary',
  AIItinerarySchema
);
