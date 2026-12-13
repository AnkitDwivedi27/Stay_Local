import { Router } from 'express';
import {
  generateItinerary,
  chatModifyItinerary,
  getMyItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
} from '../controllers/ai-planner.controller';
import { authenticate } from '../middleware/auth';
import { aiPlannerRateLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../validators';
import {
  generateTripSchema,
  chatModificationSchema,
  updateItinerarySchema,
} from '../validators/ai-planner.validator';

export const aiPlannerRouter = Router();

aiPlannerRouter.post(
  '/ai/planner/generate',
  authenticate,
  aiPlannerRateLimiter,
  validateBody(generateTripSchema),
  generateItinerary
);

aiPlannerRouter.post(
  '/ai/planner/:id/chat',
  authenticate,
  aiPlannerRateLimiter,
  validateBody(chatModificationSchema),
  chatModifyItinerary
);

aiPlannerRouter.get('/ai/planner/my-itineraries', authenticate, getMyItineraries);

aiPlannerRouter.get('/ai/planner/:id', authenticate, getItineraryById);

aiPlannerRouter.patch(
  '/ai/planner/:id',
  authenticate,
  validateBody(updateItinerarySchema),
  updateItinerary
);

aiPlannerRouter.delete('/ai/planner/:id', authenticate, deleteItinerary);
