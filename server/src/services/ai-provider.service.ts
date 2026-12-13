import { z } from 'zod';
import { env } from '../config/env';
import {
  GroundedContext,
  GenerateTripPayload,
  AIItineraryRecord,
} from '../types/ai-planner.types';

export const rawActivitySchema = z.object({
  timeSlot: z.enum(['morning', 'afternoon', 'evening']),
  title: z.string().min(1),
  description: z.string().min(1),
  location: z.string().min(1),
  activityType: z.enum([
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
  ]),
  estimatedDuration: z.string().default('2 hours'),
  estimatedCost: z.number().nonnegative().default(0),
  linkedStayId: z.string().optional(),
  linkedExperienceId: z.string().optional(),
  linkedTreasureId: z.string().optional(),
  linkedGuideExperienceId: z.string().optional(),
  notes: z.string().optional(),
});

export const rawDaySchema = z.object({
  dayNumber: z.number().int().positive(),
  date: z.string(),
  title: z.string().min(1),
  theme: z.string().min(1),
  activities: z.array(rawActivitySchema).min(1),
  dayNotes: z.string().optional(),
});

export const rawAIItinerarySchema = z.object({
  tripTitle: z.string().min(3),
  tripSummary: z.string().min(10),
  selectedStayId: z.string().optional(),
  days: z.array(rawDaySchema).min(1),
  recommendedExperienceIds: z.array(z.string()).default([]),
  recommendedTreasureIds: z.array(z.string()).default([]),
  recommendedGuideExperienceIds: z.array(z.string()).default([]),
});

export type RawAIItineraryOutput = z.infer<typeof rawAIItinerarySchema>;

export interface IAIProvider {
  readonly name: string;
  readonly isMock: boolean;
  generateItinerary(
    payload: GenerateTripPayload,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput>;
  modifyItinerary(
    currentItinerary: AIItineraryRecord,
    instruction: string,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput>;
}

/**
 * Mock AI Provider: Grounded, deterministic, high-speed fallback for testing & local development.
 * Automatically utilizes verified database records to craft realistic Himalayan itineraries.
 */
export class MockAIProvider implements IAIProvider {
  public readonly name = 'mock';
  public readonly isMock = true;

  async generateItinerary(
    payload: GenerateTripPayload,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput> {
    console.info('[AIProvider] Using MockAIProvider (grounded with live DB listings)');

    const start = new Date(payload.startDate + 'T00:00:00.000Z');
    const end = new Date(payload.endDate + 'T00:00:00.000Z');
    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

    // Select the best verified homestay
    const selectedStay = context.availableStays[0];

    const days: z.infer<typeof rawDaySchema>[] = [];
    const expIds: string[] = [];
    const treasureIds: string[] = [];
    const guideExpIds: string[] = [];

    for (let dayIndex = 1; dayIndex <= totalDays; dayIndex++) {
      const currentDate = new Date(start.getTime() + (dayIndex - 1) * 24 * 60 * 60 * 1000);
      const dateStr = currentDate.toISOString().split('T')[0] || payload.startDate;

      const activities: z.infer<typeof rawActivitySchema>[] = [];

      if (dayIndex === 1) {
        // Day 1: Arrival, Check-in & Peaceful Sunset
        activities.push({
          timeSlot: 'morning',
          title: `Arrival in ${context.destination.name}`,
          description: `Scenic Himalayan mountain journey reaching ${context.destination.name} (${context.destination.altitudeMeters}m). Breathe in the crisp cedar and pine air.`,
          location: context.destination.name,
          activityType: 'transit',
          estimatedDuration: '3-4 hours',
          estimatedCost: 0,
          notes: context.destination.accessibilityNotes,
        });

        if (selectedStay) {
          activities.push({
            timeSlot: 'afternoon',
            title: `Traditional Welcome at ${selectedStay.name}`,
            description: `Check into ${selectedStay.name} in ${selectedStay.locality}. Savor welcome Himalayan herbal tea (Pahari chai) with the host family.`,
            location: selectedStay.locality,
            activityType: 'stay_checkin',
            estimatedDuration: '1.5 hours',
            estimatedCost: 0,
            linkedStayId: selectedStay.id,
            notes: selectedStay.travelTip || 'Check-in window opens at 12:00 PM.',
          });
        }

        activities.push({
          timeSlot: 'evening',
          title: 'Village Sunset Stroll & Pahari Dinner',
          description: 'Gentle walk through alpine terraced fields followed by wholesome organic Kumaoni dinner (Bhatt ki Churdkani, Mandua roti).',
          location: selectedStay?.locality || context.destination.name,
          activityType: 'food',
          estimatedDuration: '2 hours',
          estimatedCost: 0,
        });

        days.push({
          dayNumber: 1,
          date: dateStr,
          title: `Welcome to ${context.destination.name}`,
          theme: 'Arrival, Acclimatization & Warm Village Hospitality',
          activities,
          dayNotes: 'Drink plenty of warm mountain spring water to acclimatize smoothly.',
        });
      } else if (dayIndex === totalDays) {
        // Final Day: Farewell, Local Treasures & Departure
        const treasure = context.treasures[0];
        if (treasure) {
          treasureIds.push(treasure.id);
          activities.push({
            timeSlot: 'morning',
            title: `Artisan Visit: ${treasure.title}`,
            description: `Visit local craftspeople practicing ${treasure.craftName}. Understand traditional ${treasure.category.replace('_', ' ')} methods.`,
            location: treasure.locality,
            activityType: 'craft_visit',
            estimatedDuration: '2 hours',
            estimatedCost: 200,
            linkedTreasureId: treasure.id,
          });
        }

        if (selectedStay) {
          activities.push({
            timeSlot: 'afternoon',
            title: `Homestay Farewell at ${selectedStay.name}`,
            description: 'Pack belongings, exchange warm wishes with host family, and complete community checkout.',
            location: selectedStay.locality,
            activityType: 'stay_checkout',
            estimatedDuration: '1 hour',
            estimatedCost: 0,
            linkedStayId: selectedStay.id,
          });
        }

        activities.push({
          timeSlot: 'evening',
          title: 'Departure Journey',
          description: `Commence return journey down the valley with cherished memories of ${context.destination.name}.`,
          location: context.destination.name,
          activityType: 'transit',
          estimatedDuration: '3 hours',
          estimatedCost: 0,
        });

        days.push({
          dayNumber: dayIndex,
          date: dateStr,
          title: 'Heritage Farewell & Homeward Journey',
          theme: 'Artisan Encounters & Sustainable Departure',
          activities,
          dayNotes: 'Support the community directly by buying local woollens or organic honey.',
        });
      } else {
        // Middle Days: Local Experiences, Nature Treks & Guided Trails
        const exp = context.experiences[(dayIndex - 2) % context.experiences.length];
        const guideExp = context.guideExperiences[(dayIndex - 2) % context.guideExperiences.length];

        if (exp) {
          expIds.push(exp.id);
          activities.push({
            timeSlot: 'morning',
            title: exp.title,
            description: exp.description,
            location: exp.locality,
            activityType: exp.category === 'nature_and_trekking' ? 'trek' : 'experience',
            estimatedDuration: '3 hours',
            estimatedCost: 150,
            linkedExperienceId: exp.id,
            notes: exp.highlights?.slice(0, 2).join('; '),
          });
        }

        if (guideExp) {
          guideExpIds.push(guideExp.id);
          activities.push({
            timeSlot: 'afternoon',
            title: `Guided Trail: ${guideExp.title}`,
            description: `Engage with verified mountain guide for ${guideExp.duration} exploration of regional biodiversity and folklore.`,
            location: guideExp.locality,
            activityType: 'experience',
            estimatedDuration: guideExp.duration || '2 hours',
            estimatedCost: guideExp.price || 500,
            linkedGuideExperienceId: guideExp.id,
          });
        } else {
          activities.push({
            timeSlot: 'afternoon',
            title: 'Terrace Farming & Community Walk',
            description: 'Leisurely walk through oak and rhododendron forests visiting local organic homesteads.',
            location: context.destination.name,
            activityType: 'culture',
            estimatedDuration: '2 hours',
            estimatedCost: 0,
          });
        }

        activities.push({
          timeSlot: 'evening',
          title: 'Himalayan Stargazing & Fireside Stories',
          description: 'Clear alpine night sky observation accompanied by folk legends shared by village elders.',
          location: selectedStay?.locality || context.destination.name,
          activityType: 'homestay_relaxation',
          estimatedDuration: '2 hours',
          estimatedCost: 0,
        });

        days.push({
          dayNumber: dayIndex,
          date: dateStr,
          title: `Exploring ${exp?.title || 'Hidden Trails of ' + context.destination.name}`,
          theme: `${payload.travelStyle.toUpperCase()} Nature Exploration & Indigenous Culture`,
          activities,
        });
      }
    }

    return {
      tripTitle: `${totalDays}-Day ${payload.travelStyle === 'adventurous' ? 'Alpine Adventure' : 'Peaceful Eco-Escape'} in ${context.destination.name}`,
      tripSummary: `A handcrafted, grounded itinerary through ${context.destination.name}, ${context.destination.district} (${context.destination.altitudeMeters}m). Featuring verified community homestay ${selectedStay?.name || 'hospitality'}, authentic local experiences, and organic mountain cuisine.`,
      selectedStayId: selectedStay?.id,
      days,
      recommendedExperienceIds: Array.from(new Set(expIds)),
      recommendedTreasureIds: Array.from(new Set(treasureIds)),
      recommendedGuideExperienceIds: Array.from(new Set(guideExpIds)),
    };
  }

  async modifyItinerary(
    currentItinerary: AIItineraryRecord,
    instruction: string,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput> {
    console.info(`[AIProvider] Mock modifying itinerary with instruction: "${instruction}"`);

    const lower = instruction.toLowerCase();
    const updatedDays = JSON.parse(JSON.stringify(currentItinerary.days)) as typeof currentItinerary.days;
    let selectedStayId = currentItinerary.recommendedStayIds[0];

    // Check for stay replacement request
    if (lower.includes('replace stay') || lower.includes('change stay') || lower.includes('different homestay') || lower.includes('cheaper') || lower.includes('budget')) {
      const altStay = context.availableStays.find((s) => s.id !== selectedStayId) || context.availableStays[0];
      if (altStay) {
        selectedStayId = altStay.id;
        // Update check-in and checkout titles in days
        for (const day of updatedDays) {
          for (const act of day.activities) {
            if (act.activityType === 'stay_checkin' || act.activityType === 'stay_checkout') {
              act.title = `${act.activityType === 'stay_checkin' ? 'Check-in' : 'Checkout'} at ${altStay.name}`;
              act.linkedStayId = altStay.id;
              act.location = altStay.locality;
            }
          }
        }
      }
    }

    // Check for relaxation / pacing request
    if (lower.includes('relax') || lower.includes('slow') || lower.includes('family') || lower.includes('less walking')) {
      for (const day of updatedDays) {
        day.theme = 'Relaxed Mountain Pace & Leisurely Village Immersion';
        for (const act of day.activities) {
          if (act.activityType === 'trek') {
            act.title = 'Peaceful Nature Garden Stroll';
            act.description = 'Gentle walk through terraced pine woods suitable for all ages.';
            act.activityType = 'nature' as any;
          }
        }
      }
    }

    // Check for food / culinary request
    if (lower.includes('food') || lower.includes('culinary') || lower.includes('cooking') || lower.includes('organic')) {
      if (updatedDays[1]) {
        updatedDays[1].activities.push({
          timeSlot: 'evening',
          title: 'Kumaoni Cooking Session with Host',
          description: 'Hands-on cooking experience preparing regional dishes like Bhatt ki Daal and Gahat soup with fresh chulha fire.',
          location: context.destination.name,
          activityType: 'food',
          estimatedDuration: '1.5 hours',
          estimatedCost: 100,
        });
      }
    }

    return {
      tripTitle: currentItinerary.tripTitle + ' (Customized)',
      tripSummary: `${currentItinerary.tripSummary} (Updated based on your request: "${instruction}").`,
      selectedStayId,
      days: updatedDays as any,
      recommendedExperienceIds: currentItinerary.recommendedExperienceIds,
      recommendedTreasureIds: currentItinerary.recommendedTreasureIds || [],
      recommendedGuideExperienceIds: currentItinerary.recommendedGuideExperienceIds || [],
    };
  }
}

/**
 * Live OpenAI-Compatible Provider: Supports OpenAI, DeepSeek, Groq, Ollama, OpenRouter.
 * Communicates via native fetch with 30s timeout and strict JSON schema validation.
 */
export class OpenAICompatibleProvider implements IAIProvider {
  public readonly name: string;
  public readonly isMock = false;
  private apiKey: string;
  private model: string;
  private baseUrl: string;

  constructor() {
    this.name = env.AI_PROVIDER;
    this.apiKey = env.AI_API_KEY || '';
    this.model = env.AI_MODEL || 'gpt-4o-mini';
    this.baseUrl = (env.AI_API_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  }

  private buildSystemPrompt(context: GroundedContext): string {
    return `You are the StayLocal Himalayan Travel Planner AI, an expert in Uttarakhand mountain culture, eco-homestays, and responsible tourism.
You MUST generate realistic, geographically sensible itineraries grounded ONLY in the verified database listings provided below.

GROUNDED DATABASE CONTEXT:
Destination: ${context.destination.name}, ${context.destination.district} (${context.destination.division})
Altitude: ${context.destination.altitudeMeters}m
Character Tags: ${context.destination.characterTags.join(', ')}
Accessibility: ${context.destination.accessibilityNotes}
Travel Tip: ${context.destination.travelTip}

VERIFIED AVAILABLE HOMESTAYS (Choose from these IDs ONLY for stays):
${context.availableStays.map((s) => `- ID: ${s.id} | Name: ${s.name} | Locality: ${s.locality} | Category: ${s.category} | Nightly Rate: ₹${s.pricePerNight} | Amenities: ${s.amenities.join(', ')}`).join('\n')}

VERIFIED EXPERIENCES (Reference these IDs ONLY):
${context.experiences.map((e) => `- ID: ${e.id} | Title: ${e.title} | Category: ${e.category} | Locality: ${e.locality} | Season: ${e.seasonality}`).join('\n')}

PUBLISHED GUIDE EXPERIENCES:
${context.guideExperiences.map((g) => `- ID: ${g.id} | Title: ${g.title} | Duration: ${g.duration} | Price: ₹${g.price} (${g.pricingType})`).join('\n')}

INDIGENOUS CRAFT TREASURES:
${context.treasures.map((t) => `- ID: ${t.id} | Craft: ${t.craftName} | Locality: ${t.locality}`).join('\n')}

RULES:
1. Do NOT hallucinate hotel chains, fictional homestay names, or fake IDs. Use ONLY the provided IDs for linkedStayId, linkedExperienceId, linkedTreasureId, linkedGuideExperienceId.
2. Select ONE primary homestay from the available list that best fits the group and budget.
3. Every day must contain structured activities for 'morning', 'afternoon', and 'evening'.
4. Do not invent transport costs as confirmed fares; keep activity costs sensible.
5. Return strictly valid JSON adhering to the required schema with keys: tripTitle, tripSummary, selectedStayId, days, recommendedExperienceIds, recommendedTreasureIds, recommendedGuideExperienceIds.`;
  }

  async generateItinerary(
    payload: GenerateTripPayload,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput> {
    const userPrompt = `Generate a ${payload.travelStyle} ${payload.startDate} to ${payload.endDate} trip for ${payload.travellers.adults} adults and ${payload.travellers.children || 0} children to ${context.destination.name}.
Budget: ₹${payload.budget}.
Interests: ${payload.interests.join(', ')}.
${payload.preferences ? `Special Preferences: ${payload.preferences}` : ''}
Generate the day-wise itinerary in JSON.`;

    return this.callLLM(this.buildSystemPrompt(context), userPrompt);
  }

  async modifyItinerary(
    currentItinerary: AIItineraryRecord,
    instruction: string,
    context: GroundedContext
  ): Promise<RawAIItineraryOutput> {
    const userPrompt = `Current Itinerary:
Trip: ${currentItinerary.tripTitle}
Selected Stay: ${currentItinerary.recommendedStayIds[0]}
Days: ${JSON.stringify(currentItinerary.days, null, 2)}

User Modification Request: "${instruction}"

Update the itinerary while preserving unchanged sections. Return strictly the updated JSON matching the required schema.`;

    return this.callLLM(this.buildSystemPrompt(context), userPrompt);
  }

  private async callLLM(systemPrompt: string, userPrompt: string, retries = 2): Promise<RawAIItineraryOutput> {
    const url = `${this.baseUrl}/chat/completions`;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.3,
            max_tokens: 3500,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text();
          if (response.status === 429 && attempt < retries) {
            console.warn(`[AIProvider] Rate limit hit. Backing off for ${(attempt + 1) * 2}s...`);
            await new Promise((r) => setTimeout(r, (attempt + 1) * 2000));
            continue;
          }
          throw new Error(`AI Provider HTTP ${response.status}: ${errorText}`);
        }

        const json = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const content = json.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('AI Provider returned an empty response content.');
        }

        const parsedJson = JSON.parse(content);
        return rawAIItinerarySchema.parse(parsedJson);
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        if (attempt === retries) {
          console.error('[AIProvider] All LLM retry attempts failed:', err);
          throw err;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    throw new Error('Failed to generate itinerary after retries.');
  }
}

/**
 * AI Provider Factory: Resolves either live OpenAI-compatible provider or Mock provider based on environment.
 */
export function getAIProvider(): IAIProvider {
  if (env.AI_PROVIDER === 'mock' || !env.AI_API_KEY || env.AI_API_KEY.trim() === '') {
    return new MockAIProvider();
  }
  return new OpenAICompatibleProvider();
}
