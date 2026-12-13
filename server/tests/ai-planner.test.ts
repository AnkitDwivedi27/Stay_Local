import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { AIBudgetService } from '../src/services/ai-budget.service';
import { AIRetrievalService } from '../src/services/ai-retrieval.service';
import { MockAIProvider } from '../src/services/ai-provider.service';
import { AuthService } from '../src/services/auth.service';
import { StayModel } from '../src/models/stay.model';
import { DestinationModel } from '../src/models/destination.model';
import { ExperienceModel } from '../src/models/experience.model';
import { GuideExperienceModel } from '../src/models/guide-experience.model';
import { LocalTreasureModel } from '../src/models/local-treasure.model';
import { BookingModel } from '../src/models/booking.model';
import { AIItineraryModel } from '../src/models/ai-itinerary.model';
import { signToken } from '../src/utils/token';
import { AuthUser } from '../src/types';
import { GenerateTripPayload } from '../src/types/ai-planner.types';

function mockQuery<T>(result: T) {
  return {
    select: () => mockQuery(result),
    limit: () => mockQuery(result),
    sort: () => mockQuery(result),
    lean: async () => result,
    exec: async () => result,
    then: (resolve: (val: T) => any) => Promise.resolve(result).then(resolve),
  };
}

function wrapItineraryDoc(data: any) {
  if (!data) return null;
  const doc = {
    ...data,
    save: async function () {
      const plain = { ...this };
      delete plain.save;
      delete plain.toJSON;
      return wrapItineraryDoc(plain);
    },
    toJSON: function () {
      const plain = { ...this };
      delete plain._id;
      delete plain.__v;
      delete plain.save;
      delete plain.toJSON;
      return plain;
    },
  };
  return doc;
}

describe('StayLocal AI Himalayan Travel Planner Test Suite', () => {
  // Test Users
  const touristUser: AuthUser = {
    id: 'usr_planner_tourist_1',
    fullName: 'Ankit Dwivedi',
    email: 'ankit@planner.staylocal.in',
    role: 'tourist',
    status: 'active',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const otherTouristUser: AuthUser = {
    id: 'usr_planner_tourist_2',
    fullName: 'Gaurav Sharma',
    email: 'gaurav@planner.staylocal.in',
    role: 'tourist',
    status: 'active',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const adminUser: AuthUser = {
    id: 'usr_planner_admin_1',
    fullName: 'System Administrator',
    email: 'admin@staylocal.in',
    role: 'admin',
    status: 'active',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const touristToken = signToken({ id: touristUser.id, email: touristUser.email, role: touristUser.role });
  const otherTouristToken = signToken({ id: otherTouristUser.id, email: otherTouristUser.email, role: otherTouristUser.role });
  const adminToken = signToken({ id: adminUser.id, email: adminUser.email, role: adminUser.role });

  // Verified Homestay
  const sampleStay = {
    id: 'stay-mun-01',
    name: 'Panchachuli Foothills Cottage',
    description: 'Charming stone cottage overlooking snow peaks.',
    district: 'Pithoragarh',
    locality: 'Sarmoli',
    address: 'Upper Sarmoli, Munsiyari',
    destinationId: 'munsiyari',
    category: 'village_homestay',
    verificationStatus: 'verified',
    publicationStatus: 'published',
    pricePerNight: 2000,
    totalBeds: 6,
    rooms: [
      { id: 'room-1', name: 'Meadow Suite', beds: 4, maxGuests: 4 },
      { id: 'room-2', name: 'Ridge Room', beds: 2, maxGuests: 2 },
    ],
  };

  const sampleDestination = {
    id: 'munsiyari',
    name: 'Munsiyari',
    district: 'Pithoragarh',
    division: 'Kumaon',
    tagline: 'Little Kashmir of Kumaon',
    description: 'Scenic gateway to Milam and Ralam glaciers.',
    altitudeMeters: 2200,
    bestTimeToVisit: 'March to June, September to November',
    characterTags: ['Alpine', 'Glaciers', 'Handicrafts'],
    featuredSpecialties: ['Dan carpets', 'Bhaang chutney'],
    knownLocalities: ['Sarmoli', 'Naya Basti'],
    accessibilityNotes: 'Accessible by road from Kathgodam / Haldwani.',
    travelTip: 'Carry warm woollens even in summer evenings.',
    heroImage: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb',
  };

  const sampleExperience = {
    id: 'exp-mun-01',
    title: 'Sarmoli Village Handloom & Dan Weaving',
    category: 'craft_and_weaving',
    destinationId: 'munsiyari',
    destinationName: 'Munsiyari',
    district: 'Pithoragarh',
    locality: 'Sarmoli',
    description: 'Observe indigenous Tibetan-Bhotia loom weaving.',
    highlights: ['Traditional wooden looms', 'Vegetable dyeing'],
    evidenceSource: 'Field visit',
    sourceType: 'field_research',
    verificationStatus: 'verified_host_experience',
    responsibleTravelGuideline: 'Always ask permission before photographing weavers.',
    seasonality: 'All year',
  };

  // In-memory store for AI itineraries
  let inMemoryItineraries: Map<string, any>;

  beforeEach(() => {
    vi.restoreAllMocks();
    inMemoryItineraries = new Map();

    // Mock AuthService.getCurrentUser
    vi.spyOn(AuthService, 'getCurrentUser').mockImplementation(async (userId: string) => {
      if (userId === touristUser.id) return touristUser;
      if (userId === otherTouristUser.id) return otherTouristUser;
      if (userId === adminUser.id) return adminUser;
      throw new Error('User not found');
    });

    // Mock DestinationModel
    vi.spyOn(DestinationModel, 'find').mockImplementation(() => {
      return mockQuery([sampleDestination]) as any;
    });

    vi.spyOn(DestinationModel, 'findOne').mockImplementation((query: any) => {
      const match = query?.id === 'munsiyari' ? sampleDestination : null;
      return mockQuery(match) as any;
    });

    // Mock StayModel
    vi.spyOn(StayModel, 'find').mockImplementation((query: any) => {
      let list = [sampleStay];
      if (query?.destinationId) {
        list = list.filter((s) => s.destinationId === query.destinationId);
      }
      return mockQuery(list) as any;
    });

    vi.spyOn(StayModel, 'findOne').mockImplementation((query: any) => {
      const match = query?.id === sampleStay.id ? sampleStay : null;
      return mockQuery(match) as any;
    });

    // Mock ExperienceModel
    vi.spyOn(ExperienceModel, 'find').mockImplementation(() => {
      return mockQuery([sampleExperience]) as any;
    });

    // Mock GuideExperienceModel
    vi.spyOn(GuideExperienceModel, 'find').mockImplementation(() => {
      return mockQuery([]) as any;
    });

    // Mock LocalTreasureModel
    vi.spyOn(LocalTreasureModel, 'find').mockImplementation(() => {
      return mockQuery([]) as any;
    });

    // Mock BookingModel
    vi.spyOn(BookingModel, 'find').mockImplementation(() => {
      return mockQuery([]) as any;
    });

    // Mock AIItineraryModel operations
    vi.spyOn(AIItineraryModel.prototype, 'save').mockImplementation(async function (this: any) {
      const data = this.toObject ? this.toObject() : this;
      const plain = { ...data };
      delete plain._id;
      delete plain.__v;
      inMemoryItineraries.set(plain.id, plain);
      return wrapItineraryDoc(plain) as any;
    });

    vi.spyOn(AIItineraryModel, 'findOne').mockImplementation((query: any) => {
      const raw = inMemoryItineraries.get(query?.id);
      const wrapped = wrapItineraryDoc(raw);
      return {
        lean: async () => (raw ? { ...raw } : null),
        exec: async () => wrapped,
        then: (resolve: any) => Promise.resolve(wrapped).then(resolve),
      } as any;
    });

    vi.spyOn(AIItineraryModel, 'find').mockImplementation((query: any) => {
      let list = Array.from(inMemoryItineraries.values());
      if (query?.userId) {
        list = list.filter((item) => item.userId === query.userId);
      }
      return {
        sort: () => ({
          lean: async () => list.map((i) => ({ ...i })),
          exec: async () => list.map((i) => wrapItineraryDoc(i)),
          then: (resolve: any) => Promise.resolve(list.map((i) => wrapItineraryDoc(i))).then(resolve),
        }),
        lean: async () => list.map((i) => ({ ...i })),
        exec: async () => list.map((i) => wrapItineraryDoc(i)),
        then: (resolve: any) => Promise.resolve(list.map((i) => wrapItineraryDoc(i))).then(resolve),
      } as any;
    });

    vi.spyOn(AIItineraryModel, 'deleteOne').mockImplementation(async (query: any) => {
      const deleted = inMemoryItineraries.delete(query?.id);
      return { deletedCount: deleted ? 1 : 0 } as any;
    });
  });

  // ==========================================
  // 1. Authoritative Budget Engine Unit Tests
  // ==========================================
  describe('AIBudgetService Unit Tests', () => {
    it('should calculate stay tariffs with exact 5% Van Panchayat fee and 5% tourism tax', () => {
      const budget = AIBudgetService.calculateBudget({
        totalBudget: 30000,
        nights: 4,
        travellers: { adults: 2, children: 0 },
        selectedStay: {
          id: 'stay-mun-01',
          name: 'Panchachuli Foothills Cottage',
          pricePerNight: 2000,
        },
        scheduledActivities: [
          { name: 'Sarmoli Village Weaving', cost: 600, isKnownPrice: true },
          { name: 'Nature Trail', cost: 0, isKnownPrice: false },
        ],
        travelStyle: 'balanced',
      });

      // Base stay = 4 nights * 2000 = 8000
      expect(budget.accommodation.baseAmount).toBe(8000);
      // Van Panchayat 5% = 400
      expect(budget.accommodation.communityFee).toBe(400);
      // Tourism tax 5% = 400
      expect(budget.accommodation.taxAmount).toBe(400);
      // Total stay cost = 8000 + 400 + 400 = 8800
      expect(budget.accommodation.totalStayCost).toBe(8800);

      // Activities = 600
      expect(budget.activities.estimatedCost).toBe(600);

      // Food = 2 travellers * 4 days * 500 (balanced style rate) = 4000
      expect(budget.food.totalFoodCost).toBe(4000);

      // Total = 8800 + 600 + 4000 + transport + misc
      expect(budget.grandTotal).toBeGreaterThan(13000);
      expect(budget.status).toBe('within_budget');
      expect(budget.difference).toBeGreaterThan(0); // difference is positive (savings) when under budget
    });

    it('should mark budget_exceeded and provide actionable advice when cost exceeds totalBudget', () => {
      const budget = AIBudgetService.calculateBudget({
        totalBudget: 5000, // Very low budget for 5 nights
        nights: 5,
        travellers: { adults: 2, children: 1 },
        selectedStay: {
          id: 'stay-mun-01',
          name: 'Panchachuli Foothills Cottage',
          pricePerNight: 2000,
        },
        travelStyle: 'adventurous',
      });

      expect(budget.status).toBe('budget_exceeded');
      expect(budget.difference).toBeLessThan(0); // difference is negative (deficit) when exceeding budget
      expect(budget.advice).toBeDefined();
      expect(budget.advice).toContain('exceeds');
    });
  });

  // ==========================================
  // 2. Database Retrieval Service Tests
  // ==========================================
  describe('AIRetrievalService Unit Tests', () => {
    it('should retrieve verified published stays and regional experiences for destination', async () => {
      const context = await AIRetrievalService.getGroundedContext('munsiyari', '2026-05-10', '2026-05-14', 2);

      expect(context.destination.id).toBe('munsiyari');
      expect(context.availableStays.length).toBeGreaterThanOrEqual(1);
      expect(context.availableStays[0].id).toBe('stay-mun-01');
      expect(context.experiences.length).toBeGreaterThanOrEqual(1);
      expect(context.experiences[0].id).toBe('exp-mun-01');
    });

    it('should throw error for non-existent destination', async () => {
      await expect(
        AIRetrievalService.getGroundedContext('unknown-place', '2026-05-10', '2026-05-14', 2)
      ).rejects.toThrow();
    });
  });

  // ==========================================
  // 3. Mock AI Provider Tests
  // ==========================================
  describe('MockAIProvider Unit Tests', () => {
    it('should generate balanced day-wise activities matching the trip duration', async () => {
      const provider = new MockAIProvider();
      const context = await AIRetrievalService.getGroundedContext('munsiyari', '2026-05-10', '2026-05-13', 2);

      const output = await provider.generateItinerary({
        destinationId: 'munsiyari',
        startDate: '2026-05-10',
        endDate: '2026-05-13',
        travellers: { adults: 2, children: 0 },
        budget: 25000,
        interests: ['nature', 'culture'],
        travelStyle: 'balanced',
      }, context);

      expect(output.tripTitle).toBeDefined();
      expect(output.tripSummary).toBeDefined();
      expect(output.days.length).toBe(3);
      expect(output.days[0].dayNumber).toBe(1);
      expect(output.days[0].activities.length).toBeGreaterThanOrEqual(2);
      expect(output.selectedStayId).toBe('stay-mun-01');
    });
  });

  // ==========================================
  // 4. AI Planner API Integration Tests
  // ==========================================
  describe('API: POST /api/ai/planner/generate', () => {
    const validPayload: GenerateTripPayload = {
      destinationId: 'munsiyari',
      startDate: '2026-06-10',
      endDate: '2026-06-14',
      travellers: { adults: 2, children: 1 },
      budget: 35000,
      interests: ['nature', 'local_food'],
      travelStyle: 'balanced',
      preferences: 'Prefer organic vegetarian food',
    };

    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/ai/planner/generate')
        .send(validPayload);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject invalid budget (< ₹3,000) with 400', async () => {
      const res = await request(app)
        .post('/api/ai/planner/generate')
        .set('Cookie', [`staylocal_token=${touristToken}`])
        .send({ ...validPayload, budget: 1000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject departure date before arrival with 400', async () => {
      const res = await request(app)
        .post('/api/ai/planner/generate')
        .set('Cookie', [`staylocal_token=${touristToken}`])
        .send({ ...validPayload, startDate: '2026-06-14', endDate: '2026-06-10' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully generate and save a grounded itinerary for authenticated tourist', async () => {
      const res = await request(app)
        .post('/api/ai/planner/generate')
        .set('Cookie', [`staylocal_token=${touristToken}`])
        .send(validPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.itinerary).toBeDefined();

      const itn = res.body.data.itinerary;
      expect(itn.destinationId).toBe('munsiyari');
      expect(itn.userId).toBe(touristUser.id);
      expect(itn.days.length).toBe(4);
      expect(itn.budgetBreakdown.accommodation.totalStayCost).toBeGreaterThan(0);
      expect(itn.budgetBreakdown.accommodation.communityFee).toBeGreaterThan(0);
      expect(itn.version).toBe(1);
    });
  });

  describe('API: Conversational Modification & Ownership Tests', () => {
    let createdItineraryId: string;

    beforeEach(async () => {
      // Create an initial itinerary for touristUser
      const res = await request(app)
        .post('/api/ai/planner/generate')
        .set('Cookie', [`staylocal_token=${touristToken}`])
        .send({
          destinationId: 'munsiyari',
          startDate: '2026-07-01',
          endDate: '2026-07-04',
          travellers: { adults: 2, children: 0 },
          budget: 20000,
          interests: ['nature'],
          travelStyle: 'relaxed',
        });

      createdItineraryId = res.body.data.itinerary.id;
    });

    it('should allow owner to revise itinerary via conversational chat', async () => {
      const res = await request(app)
        .post(`/api/ai/planner/${createdItineraryId}/chat`)
        .set('Cookie', [`staylocal_token=${touristToken}`])
        .send({ message: 'Make Day 2 more relaxed and add traditional weaving' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.itinerary.version).toBe(2);
      expect(res.body.data.itinerary.conversationHistory.length).toBeGreaterThanOrEqual(2);
    });

    it('should forbid other tourist from modifying or reading another user’s itinerary', async () => {
      // Attempt modification by different tourist
      const modRes = await request(app)
        .post(`/api/ai/planner/${createdItineraryId}/chat`)
        .set('Cookie', [`staylocal_token=${otherTouristToken}`])
        .send({ message: 'Unauthorized modification' });

      expect(modRes.status).toBe(403);

      // Attempt read by different tourist
      const readRes = await request(app)
        .get(`/api/ai/planner/${createdItineraryId}`)
        .set('Cookie', [`staylocal_token=${otherTouristToken}`]);

      expect(readRes.status).toBe(403);
    });

    it('should allow admin to inspect any user’s itinerary', async () => {
      const res = await request(app)
        .get(`/api/ai/planner/${createdItineraryId}`)
        .set('Cookie', [`staylocal_token=${adminToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.itinerary.id).toBe(createdItineraryId);
    });

    it('should list only user’s own itineraries on GET /api/ai/planner/my-itineraries', async () => {
      const res = await request(app)
        .get('/api/ai/planner/my-itineraries')
        .set('Cookie', [`staylocal_token=${touristToken}`]);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.itineraries)).toBe(true);
      expect(res.body.data.itineraries.length).toBeGreaterThanOrEqual(1);

      // Other tourist should have 0
      const otherRes = await request(app)
        .get('/api/ai/planner/my-itineraries')
        .set('Cookie', [`staylocal_token=${otherTouristToken}`]);

      expect(otherRes.body.data.itineraries.length).toBe(0);
    });

    it('should allow owner to delete itinerary', async () => {
      const res = await request(app)
        .delete(`/api/ai/planner/${createdItineraryId}`)
        .set('Cookie', [`staylocal_token=${touristToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
