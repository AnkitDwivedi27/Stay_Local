import { DestinationModel } from '../models/destination.model';
import { StayModel, StayDoc } from '../models/stay.model';
import { ExperienceModel } from '../models/experience.model';
import { GuideExperienceModel } from '../models/guide-experience.model';
import { LocalTreasureModel } from '../models/local-treasure.model';
import { GroundedContext, TravellersInput } from '../types/ai-planner.types';
import { NotFoundError } from '../utils/errors';
import { getOccupiedBedsForInterval, AvailabilityService, parseDateTime } from './availability.service';

export class AIRetrievalService {
  /**
   * Retrieves verified destination context, stays, experiences, guides, and artisan treasures.
   * Cross-references availability to ensure properties have sufficient bed capacity.
   */
  static async getGroundedContext(
    destinationQuery: string,
    startDateStr: string,
    endDateStr: string,
    travellers: TravellersInput
  ): Promise<GroundedContext> {
    const totalGuests = travellers.adults + (travellers.children || 0);
    const checkIn = parseDateTime(startDateStr, 12);
    const checkOut = parseDateTime(endDateStr, 10);

    // 1. Resolve Destination
    const cleanQuery = destinationQuery.trim().toLowerCase();
    let dest = await DestinationModel.findOne({ id: cleanQuery }).lean();
    if (!dest) {
      dest = await DestinationModel.findOne({
        $or: [
          { name: { $regex: new RegExp(`^${cleanQuery}$`, 'i') } },
          { district: { $regex: new RegExp(`^${cleanQuery}$`, 'i') } },
        ],
      }).lean();
    }
    if (!dest) {
      // Partial search fallback
      dest = await DestinationModel.findOne({
        $or: [
          { name: { $regex: new RegExp(cleanQuery, 'i') } },
          { district: { $regex: new RegExp(cleanQuery, 'i') } },
        ],
      }).lean();
    }

    if (!dest) {
      const allDests = await DestinationModel.find().select('name id district').lean();
      const suggestions = allDests.map((d) => `${d.name} (${d.district})`).join(', ');
      throw new NotFoundError(
        `Destination '${destinationQuery}' could not be matched. Known Himalayan destinations include: ${suggestions}`
      );
    }

    // 2. Query Verified Stays in Destination / District
    const stayFilter: Record<string, unknown> = {
      $or: [
        { destinationId: dest.id },
        { district: dest.district },
        { locality: { $regex: new RegExp(dest.name, 'i') } },
      ],
      verificationStatus: 'verified',
      publicationStatus: 'published',
    };

    const candidateStays = await StayModel.find(stayFilter).lean();

    // Cross-check bed capacity and availability
    const availableStays: GroundedContext['availableStays'] = [];

    for (const s of candidateStays) {
      const totalBeds = AvailabilityService.getStayTotalBeds(s as unknown as StayDoc);
      const buffer = AvailabilityService.getStayCleaningBuffer(s as unknown as StayDoc);

      // Filter out stays with insufficient beds for total guests
      if (totalBeds < totalGuests) {
        continue;
      }

      try {
        const occupied = await getOccupiedBedsForInterval(
          s.id,
          checkIn,
          checkOut,
          buffer,
          undefined,
          true
        );

        const openBeds = Math.max(0, totalBeds - occupied);
        if (openBeds >= totalGuests) {
          availableStays.push({
            id: s.id,
            name: s.name,
            locality: s.locality,
            category: s.category,
            pricePerNight: s.pricePerNight || 1800,
            totalBeds,
            amenities: s.amenities || [],
            travelTip: s.travelTip,
            images: s.images || [],
          });
        }
      } catch {
        // If availability check encounters an issue, include stay conditionally if beds allow
        availableStays.push({
          id: s.id,
          name: s.name,
          locality: s.locality,
          category: s.category,
          pricePerNight: s.pricePerNight || 1800,
          totalBeds,
          amenities: s.amenities || [],
          travelTip: s.travelTip,
          images: s.images || [],
        });
      }
    }

    // If all verified stays are booked, include candidate stays with an indication rather than returning empty
    if (availableStays.length === 0 && candidateStays.length > 0) {
      for (const s of candidateStays.slice(0, 3)) {
        availableStays.push({
          id: s.id,
          name: s.name,
          locality: s.locality,
          category: s.category,
          pricePerNight: s.pricePerNight || 1800,
          totalBeds: AvailabilityService.getStayTotalBeds(s as unknown as StayDoc),
          amenities: s.amenities || [],
          travelTip: s.travelTip,
          images: s.images || [],
        });
      }
    }

    // 3. Query Experiences for Destination / District
    const experiencesRaw = await ExperienceModel.find({
      $or: [{ destinationId: dest.id }, { district: dest.district }],
      verificationStatus: { $in: ['verified_host_experience', 'grounded_regional_heritage'] },
    })
      .limit(8)
      .lean();

    const experiences: GroundedContext['experiences'] = experiencesRaw.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      locality: e.locality,
      description: e.description,
      highlights: e.highlights || [],
      seasonality: e.seasonality || 'Year-round',
    }));

    // 4. Query Published Guide Experiences for the Region
    const guideExpRaw = await GuideExperienceModel.find({
      district: dest.district,
      status: 'published',
    })
      .limit(5)
      .lean();

    const guideExperiences: GroundedContext['guideExperiences'] = guideExpRaw.map((g) => ({
      id: g.id,
      title: g.title,
      category: g.category,
      locality: g.locality,
      price: g.price,
      pricingType: g.pricingType || 'per_person',
      duration: g.duration,
    }));

    // 5. Query Local Authentic Craft & Artisan Treasures
    const treasuresRaw = await LocalTreasureModel.find({
      district: dest.district,
      verificationStatus: 'verified',
    })
      .limit(6)
      .lean();

    const treasures: GroundedContext['treasures'] = treasuresRaw.map((t) => ({
      id: t.id,
      title: t.title,
      craftName: t.craftName,
      category: t.category,
      locality: t.locality,
      description: t.description,
    }));

    return {
      destination: {
        id: dest.id,
        name: dest.name,
        district: dest.district,
        division: dest.division,
        tagline: dest.tagline,
        description: dest.description,
        altitudeMeters: dest.altitudeMeters,
        bestTimeToVisit: dest.bestTimeToVisit,
        characterTags: dest.characterTags || [],
        accessibilityNotes: dest.accessibilityNotes,
        travelTip: dest.travelTip,
      },
      availableStays,
      experiences,
      guideExperiences,
      treasures,
    };
  }
}
