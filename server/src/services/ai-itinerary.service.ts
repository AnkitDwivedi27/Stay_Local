import crypto from 'crypto';
import { AIItineraryModel } from '../models/ai-itinerary.model';
import { StayModel, StayDoc } from '../models/stay.model';
import { ExperienceModel } from '../models/experience.model';
import {
  GenerateTripPayload,
  AIItineraryRecord,
  ItineraryDay,
  AuthoritativeBudget,
} from '../types/ai-planner.types';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors';
import { AIRetrievalService } from './ai-retrieval.service';
import { AIBudgetService } from './ai-budget.service';
import { getAIProvider, RawAIItineraryOutput } from './ai-provider.service';

export class AIItineraryService {
  /**
   * Generates a new grounded Himalayan itinerary and persists it for the authenticated user.
   */
  static async generateTrip(
    userId: string,
    payload: GenerateTripPayload
  ): Promise<AIItineraryRecord> {
    const start = new Date(payload.startDate + 'T00:00:00.000Z');
    const end = new Date(payload.endDate + 'T00:00:00.000Z');
    const durationDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

    if (durationDays > 14) {
      throw new BadRequestError('Trip duration cannot exceed 14 days.');
    }

    // 1. Retrieve Authentic Database Grounding Context
    const context = await AIRetrievalService.getGroundedContext(
      payload.destinationId,
      payload.startDate,
      payload.endDate,
      payload.travellers
    );

    // 2. Query AI Provider (OpenAI-compatible or Mock)
    const provider = getAIProvider();
    const rawOutput: RawAIItineraryOutput = await provider.generateItinerary(payload, context);

    // 3. Resolve Selected Homestay from Database
    let selectedStayDoc: StayDoc | null = null;
    if (rawOutput.selectedStayId) {
      selectedStayDoc = await StayModel.findOne({ id: rawOutput.selectedStayId }).lean();
    }
    if (!selectedStayDoc && context.availableStays.length > 0) {
      const topStayId = context.availableStays[0]?.id;
      if (topStayId) {
        selectedStayDoc = await StayModel.findOne({ id: topStayId }).lean();
      }
    }

    // 4. Collect Activities for Authoritative Budget Evaluation
    const scheduledActivities: Array<{
      name: string;
      cost: number;
      isKnownPrice: boolean;
      entityId?: string;
    }> = [];

    for (const d of rawOutput.days) {
      for (const act of d.activities) {
        if (act.estimatedCost > 0) {
          scheduledActivities.push({
            name: act.title,
            cost: act.estimatedCost,
            isKnownPrice: Boolean(act.linkedExperienceId || act.linkedGuideExperienceId),
            entityId: act.linkedExperienceId || act.linkedGuideExperienceId,
          });
        }
      }
    }

    // 5. Authoritatively Calculate Budget (Never trust LLM arithmetic)
    const budgetBreakdown: AuthoritativeBudget = AIBudgetService.calculateBudget({
      totalBudget: payload.budget,
      nights: durationDays,
      travellers: payload.travellers,
      travelStyle: payload.travelStyle,
      selectedStay: selectedStayDoc
        ? {
            id: selectedStayDoc.id,
            name: selectedStayDoc.name,
            pricePerNight: selectedStayDoc.pricePerNight ?? 1800,
          }
        : undefined,
      scheduledActivities,
    });

    // 6. Build and Persist AIItinerary Document
    const itineraryId = `itin_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;

    const stayIds = selectedStayDoc ? [selectedStayDoc.id] : [];
    const expIds = rawOutput.recommendedExperienceIds || [];
    const treasureIds = rawOutput.recommendedTreasureIds || [];
    const guideExpIds = rawOutput.recommendedGuideExperienceIds || [];

    const newItinerary = new AIItineraryModel({
      id: itineraryId,
      userId,
      destinationId: context.destination.id,
      destinationName: context.destination.name,
      district: context.destination.district,
      tripTitle: rawOutput.tripTitle,
      tripSummary: rawOutput.tripSummary,
      startDate: payload.startDate,
      endDate: payload.endDate,
      durationDays,
      travellers: {
        adults: payload.travellers.adults,
        children: payload.travellers.children || 0,
        total: payload.travellers.adults + (payload.travellers.children || 0),
      },
      budgetInput: payload.budget,
      interests: payload.interests,
      travelStyle: payload.travelStyle,
      preferences: payload.preferences,
      recommendedStayIds: stayIds,
      recommendedExperienceIds: expIds,
      recommendedTreasureIds: treasureIds,
      recommendedGuideExperienceIds: guideExpIds,
      days: rawOutput.days as unknown as ItineraryDay[],
      budgetBreakdown,
      conversationHistory: [
        {
          role: 'assistant',
          content: `Initial grounded itinerary generated for ${context.destination.name} (${durationDays} days) with authoritative budget calculation.`,
          timestamp: new Date().toISOString(),
          itineraryVersion: 1,
        },
      ],
      status: 'saved',
      version: 1,
    });

    await newItinerary.save();
    return newItinerary.toJSON() as unknown as AIItineraryRecord;
  }

  /**
   * Refines an existing itinerary through conversational user instructions.
   */
  static async modifyTrip(
    userId: string,
    itineraryId: string,
    instruction: string
  ): Promise<AIItineraryRecord> {
    const itinerary = await AIItineraryModel.findOne({ id: itineraryId });
    if (!itinerary) {
      throw new NotFoundError(`Itinerary '${itineraryId}' not found.`);
    }

    if (itinerary.userId !== userId) {
      throw new ForbiddenError('You are not authorized to modify this itinerary.');
    }

    // 1. Retrieve Current Grounding Context
    const context = await AIRetrievalService.getGroundedContext(
      itinerary.destinationId,
      itinerary.startDate,
      itinerary.endDate,
      itinerary.travellers
    );

    // 2. Call AI Provider with Revision Instruction
    const provider = getAIProvider();
    const rawOutput: RawAIItineraryOutput = await provider.modifyItinerary(
      itinerary.toJSON() as unknown as AIItineraryRecord,
      instruction,
      context
    );

    // 3. Re-resolve Stay & Recalculate Authoritative Budget
    let selectedStayDoc: StayDoc | null = null;
    if (rawOutput.selectedStayId) {
      selectedStayDoc = await StayModel.findOne({ id: rawOutput.selectedStayId }).lean();
    }
    if (!selectedStayDoc && itinerary.recommendedStayIds.length > 0) {
      selectedStayDoc = await StayModel.findOne({ id: itinerary.recommendedStayIds[0] }).lean();
    }

    const scheduledActivities: Array<{
      name: string;
      cost: number;
      isKnownPrice: boolean;
      entityId?: string;
    }> = [];

    for (const d of rawOutput.days) {
      for (const act of d.activities) {
        if (act.estimatedCost > 0) {
          scheduledActivities.push({
            name: act.title,
            cost: act.estimatedCost,
            isKnownPrice: Boolean(act.linkedExperienceId || act.linkedGuideExperienceId),
            entityId: act.linkedExperienceId || act.linkedGuideExperienceId,
          });
        }
      }
    }

    const updatedBudget = AIBudgetService.calculateBudget({
      totalBudget: itinerary.budgetInput,
      nights: itinerary.durationDays,
      travellers: itinerary.travellers,
      travelStyle: itinerary.travelStyle,
      selectedStay: selectedStayDoc
        ? {
            id: selectedStayDoc.id,
            name: selectedStayDoc.name,
            pricePerNight: selectedStayDoc.pricePerNight ?? 1800,
          }
        : undefined,
      scheduledActivities,
    });

    const newVersion = (itinerary.version || 1) + 1;

    // 4. Update Document
    itinerary.tripTitle = rawOutput.tripTitle;
    itinerary.tripSummary = rawOutput.tripSummary;
    if (selectedStayDoc) {
      itinerary.recommendedStayIds = [selectedStayDoc.id];
    }
    itinerary.days = rawOutput.days as unknown as ItineraryDay[];
    itinerary.budgetBreakdown = updatedBudget;
    itinerary.version = newVersion;

    itinerary.conversationHistory.push({
      role: 'user',
      content: instruction,
      timestamp: new Date().toISOString(),
      itineraryVersion: newVersion,
    });
    itinerary.conversationHistory.push({
      role: 'assistant',
      content: `Itinerary updated to version ${newVersion} based on your preferences.`,
      timestamp: new Date().toISOString(),
      itineraryVersion: newVersion,
    });

    await itinerary.save();
    return itinerary.toJSON() as unknown as AIItineraryRecord;
  }

  /**
   * Retrieves all itineraries belonging to a user.
   */
  static async getUserItineraries(userId: string): Promise<AIItineraryRecord[]> {
    const list = await AIItineraryModel.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    return list.map((item) => {
      const record = { ...item };
      delete (record as Record<string, unknown>)._id;
      delete (record as Record<string, unknown>).__v;
      return record as unknown as AIItineraryRecord;
    });
  }

  /**
   * Retrieves single itinerary by ID with ownership verification and populated details.
   */
  static async getItineraryById(
    userId: string,
    itineraryId: string,
    isAdmin = false
  ): Promise<AIItineraryRecord & { enrichedStays?: unknown[]; enrichedExperiences?: unknown[] }> {
    const itinerary = await AIItineraryModel.findOne({ id: itineraryId }).lean();
    if (!itinerary) {
      throw new NotFoundError(`Itinerary '${itineraryId}' not found.`);
    }

    if (!isAdmin && itinerary.userId !== userId) {
      throw new ForbiddenError('You are not authorized to view this itinerary.');
    }

    // Enrich with actual stay and experience cards
    const enrichedStays = await StayModel.find({
      id: { $in: itinerary.recommendedStayIds },
    }).lean();

    const enrichedExperiences = await ExperienceModel.find({
      id: { $in: itinerary.recommendedExperienceIds },
    }).lean();

    const record = { ...itinerary } as Record<string, unknown>;
    delete record._id;
    delete record.__v;

    return {
      ...(record as unknown as AIItineraryRecord),
      enrichedStays,
      enrichedExperiences,
    };
  }

  /**
   * Updates itinerary metadata (e.g. status, custom title).
   */
  static async updateItinerary(
    userId: string,
    itineraryId: string,
    updates: { status?: 'draft' | 'saved' | 'archived'; tripTitle?: string }
  ): Promise<AIItineraryRecord> {
    const itinerary = await AIItineraryModel.findOne({ id: itineraryId });
    if (!itinerary) {
      throw new NotFoundError(`Itinerary '${itineraryId}' not found.`);
    }

    if (itinerary.userId !== userId) {
      throw new ForbiddenError('You are not authorized to update this itinerary.');
    }

    if (updates.status) itinerary.status = updates.status;
    if (updates.tripTitle) itinerary.tripTitle = updates.tripTitle;

    await itinerary.save();
    return itinerary.toJSON() as unknown as AIItineraryRecord;
  }

  /**
   * Deletes an itinerary.
   */
  static async deleteItinerary(
    userId: string,
    itineraryId: string,
    isAdmin = false
  ): Promise<{ message: string }> {
    const itinerary = await AIItineraryModel.findOne({ id: itineraryId });
    if (!itinerary) {
      throw new NotFoundError(`Itinerary '${itineraryId}' not found.`);
    }

    if (!isAdmin && itinerary.userId !== userId) {
      throw new ForbiddenError('You are not authorized to delete this itinerary.');
    }

    await AIItineraryModel.deleteOne({ id: itineraryId });
    return { message: 'Itinerary successfully deleted.' };
  }
}
