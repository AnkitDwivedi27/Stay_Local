/**
 * StayLocal AI Himalayan Travel Planner Type Definitions
 */

export type TripInterest =
  | 'nature'
  | 'adventure'
  | 'culture'
  | 'local_food'
  | 'sightseeing'
  | 'relaxation';

export type TravelStyle = 'relaxed' | 'balanced' | 'adventurous';

export type ActivityType =
  | 'stay_checkin'
  | 'stay_checkout'
  | 'homestay_relaxation'
  | 'experience'
  | 'trek'
  | 'culture'
  | 'food'
  | 'craft_visit'
  | 'sightseeing'
  | 'transit';

export interface TravellersInput {
  adults: number;
  children?: number;
}

export interface GenerateTripPayload {
  destinationId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  travellers: TravellersInput;
  budget: number; // INR
  interests: TripInterest[];
  travelStyle: TravelStyle;
  preferences?: string;
}

export interface ChatModificationPayload {
  message: string;
}

export interface ItineraryActivity {
  timeSlot: 'morning' | 'afternoon' | 'evening';
  title: string;
  description: string;
  location: string;
  activityType: ActivityType;
  estimatedDuration: string;
  estimatedCost: number;
  linkedStayId?: string;
  linkedExperienceId?: string;
  linkedTreasureId?: string;
  linkedGuideExperienceId?: string;
  notes?: string;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  title: string;
  theme: string;
  activities: ItineraryActivity[];
  dayNotes?: string;
}

export interface AuthoritativeBudget {
  totalBudget: number;
  currency: 'INR';
  accommodation: {
    stayId?: string;
    stayName?: string;
    nights: number;
    pricePerNight: number;
    baseAmount: number;
    communityFee: number; // 5% Van Panchayat forest fund
    taxAmount: number; // 5% sustainable tourism tax
    totalStayCost: number;
    isVerifiedRate: boolean;
  };
  activities: {
    estimatedCost: number;
    breakdown: Array<{
      name: string;
      cost: number;
      isKnownPrice: boolean;
      entityId?: string;
    }>;
  };
  food: {
    dailyPerPersonRate: number;
    totalFoodCost: number;
    notes: string;
  };
  transportation: {
    estimatedCost: number;
    notes: string;
  };
  miscellaneous: {
    estimatedCost: number;
    notes: string;
  };
  grandTotal: number;
  budgetUtilizationPercent: number;
  status: 'within_budget' | 'budget_exceeded';
  difference: number; // positive = remaining, negative = deficit
  advice?: string;
}

export interface AIConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  itineraryVersion?: number;
}

export interface AIItineraryRecord {
  id: string;
  userId: string;
  destinationId: string;
  destinationName: string;
  district: string;
  tripTitle: string;
  tripSummary: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  travellers: {
    adults: number;
    children: number;
    total: number;
  };
  budgetInput: number;
  interests: TripInterest[];
  travelStyle: TravelStyle;
  preferences?: string;
  recommendedStayIds: string[];
  recommendedExperienceIds: string[];
  recommendedTreasureIds?: string[];
  recommendedGuideExperienceIds?: string[];
  days: ItineraryDay[];
  budgetBreakdown: AuthoritativeBudget;
  conversationHistory: AIConversationMessage[];
  status: 'draft' | 'saved' | 'archived';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface GroundedContext {
  destination: {
    id: string;
    name: string;
    district: string;
    division: string;
    tagline: string;
    description: string;
    altitudeMeters: number;
    bestTimeToVisit: string;
    characterTags: string[];
    accessibilityNotes: string;
    travelTip: string;
  };
  availableStays: Array<{
    id: string;
    name: string;
    locality: string;
    category: string;
    pricePerNight: number;
    totalBeds: number;
    amenities: string[];
    travelTip?: string;
    images?: string[];
  }>;
  experiences: Array<{
    id: string;
    title: string;
    category: string;
    locality: string;
    description: string;
    highlights: string[];
    seasonality: string;
  }>;
  guideExperiences: Array<{
    id: string;
    title: string;
    category: string;
    locality: string;
    price: number;
    pricingType: string;
    duration: string;
  }>;
  treasures: Array<{
    id: string;
    title: string;
    craftName: string;
    category: string;
    locality: string;
    description: string;
  }>;
}
