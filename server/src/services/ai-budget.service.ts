import { AuthoritativeBudget, TravelStyle, TravellersInput } from '../types/ai-planner.types';

export interface BudgetInputParams {
  totalBudget: number;
  nights: number;
  travellers: TravellersInput;
  travelStyle: TravelStyle;
  selectedStay?: {
    id: string;
    name: string;
    pricePerNight: number;
  };
  scheduledActivities?: Array<{
    name: string;
    cost: number;
    isKnownPrice: boolean;
    entityId?: string;
  }>;
}

export class AIBudgetService {
  /**
   * Authoritatively computes trip budget categories using StayLocal community pricing rules.
   * Never trusts LLM mental arithmetic.
   */
  static calculateBudget(params: BudgetInputParams): AuthoritativeBudget {
    const {
      totalBudget,
      nights,
      travellers,
      travelStyle,
      selectedStay,
      scheduledActivities = [],
    } = params;

    const safeNights = Math.max(1, nights);
    const totalGuests = travellers.adults + (travellers.children || 0);

    // 1. Accommodation Math using StayLocal Uttarakhand Homestay Policy
    const pricePerNight = selectedStay?.pricePerNight && selectedStay.pricePerNight > 0
      ? selectedStay.pricePerNight
      : 1800; // default village homestay nightly benchmark

    const baseStayAmount = pricePerNight * safeNights;
    const communityFee = Math.round(baseStayAmount * 0.05); // 5% Van Panchayat Forest Fund
    const taxAmount = Math.round(baseStayAmount * 0.05); // 5% Sustainable Regional Tourism Tax
    const totalStayCost = baseStayAmount + communityFee + taxAmount;

    // 2. Activities & Experiences Math
    const activitiesCost = scheduledActivities.reduce((sum, act) => sum + (act.cost || 0), 0);

    // 3. Food & Dining Estimate (Per Person Per Day)
    // Mountain cuisine benchmarks: Mandua roti, Kumaoni thali, fresh organic village produce
    let dailyFoodPerPerson = 500;
    if (travelStyle === 'relaxed') dailyFoodPerPerson = 650;
    else if (travelStyle === 'adventurous') dailyFoodPerPerson = 400;

    const totalFoodCost = Math.round(dailyFoodPerPerson * totalGuests * safeNights);

    // 4. Transportation Allowance Estimate
    // Inter-village mountain taxi / shared jeep fare estimates
    let dailyTransportEstimate = 900;
    if (travelStyle === 'adventurous') dailyTransportEstimate = 700;
    else if (travelStyle === 'relaxed') dailyTransportEstimate = 1200;

    const totalTransportCost = dailyTransportEstimate * safeNights;

    // 5. Miscellaneous & Community Craft Fund
    // Reserve for artisan purchases (Aipan, woollens, copper), entry passes, and emergencies
    const dailyMiscEstimate = 350 * totalGuests;
    const totalMiscCost = dailyMiscEstimate * safeNights;

    // Grand Totals
    const grandTotal = totalStayCost + activitiesCost + totalFoodCost + totalTransportCost + totalMiscCost;
    const budgetUtilizationPercent = totalBudget > 0 ? Math.round((grandTotal / totalBudget) * 100) : 100;
    const difference = totalBudget - grandTotal;
    const status = difference >= 0 ? 'within_budget' : 'budget_exceeded';

    let advice: string | undefined;
    if (status === 'budget_exceeded') {
      const deficit = Math.abs(difference);
      advice = `This itinerary exceeds your target budget by ₹${deficit.toLocaleString('en-IN')}. Consider switching to a more affordable heritage farmstay, adjusting travel pace, or reducing private transit options.`;
    } else if (budgetUtilizationPercent < 70) {
      advice = `Great news! You have ₹${difference.toLocaleString('en-IN')} remaining in your budget. You can comfortably add certified local guide trails or support indigenous artisan workshops.`;
    }

    return {
      totalBudget,
      currency: 'INR',
      accommodation: {
        stayId: selectedStay?.id,
        stayName: selectedStay?.name,
        nights: safeNights,
        pricePerNight,
        baseAmount: baseStayAmount,
        communityFee,
        taxAmount,
        totalStayCost,
        isVerifiedRate: Boolean(selectedStay?.id),
      },
      activities: {
        estimatedCost: activitiesCost,
        breakdown: scheduledActivities,
      },
      food: {
        dailyPerPersonRate: dailyFoodPerPerson,
        totalFoodCost,
        notes: `Estimated at ₹${dailyFoodPerPerson}/person/day for authentic Kumaoni/Garhwali village meals.`,
      },
      transportation: {
        estimatedCost: totalTransportCost,
        notes: `Estimated local mountain taxi & shared jeep fare (approx. ₹${dailyTransportEstimate}/day). Final fares depend on local union rates.`,
      },
      miscellaneous: {
        estimatedCost: totalMiscCost,
        notes: 'Buffer for local temple/park permits, regional snacks, and artisan craft purchases.',
      },
      grandTotal,
      budgetUtilizationPercent,
      status,
      difference,
      advice,
    };
  }
}
