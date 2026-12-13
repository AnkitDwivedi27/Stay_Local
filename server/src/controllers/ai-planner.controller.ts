import { Request, Response, NextFunction } from 'express';
import { AIItineraryService } from '../services/ai-itinerary.service';
import { UnauthorizedError } from '../utils/errors';

export async function generateItinerary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Please log in to generate and save your personalized travel plan.');
    }

    const itinerary = await AIItineraryService.generateTrip(req.user.id, req.body);

    res.status(201).json({
      success: true,
      data: { itinerary },
      message: 'Himalayan travel itinerary generated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function chatModifyItinerary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const itineraryId = req.params.id as string;
    const { message } = req.body;

    const updated = await AIItineraryService.modifyTrip(req.user.id, itineraryId, message);

    res.status(200).json({
      success: true,
      data: { itinerary: updated },
      message: 'Itinerary revised successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyItineraries(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const itineraries = await AIItineraryService.getUserItineraries(req.user.id);

    res.status(200).json({
      success: true,
      data: { itineraries },
    });
  } catch (err) {
    next(err);
  }
}

export async function getItineraryById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const itineraryId = req.params.id as string;
    const itinerary = await AIItineraryService.getItineraryById(
      req.user.id,
      itineraryId,
      req.user.role === 'admin'
    );

    res.status(200).json({
      success: true,
      data: { itinerary },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateItinerary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const itineraryId = req.params.id as string;
    const updated = await AIItineraryService.updateItinerary(req.user.id, itineraryId, req.body);

    res.status(200).json({
      success: true,
      data: { itinerary: updated },
      message: 'Itinerary updated.',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteItinerary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const itineraryId = req.params.id as string;
    const result = await AIItineraryService.deleteItinerary(
      req.user.id,
      itineraryId,
      req.user.role === 'admin'
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}
