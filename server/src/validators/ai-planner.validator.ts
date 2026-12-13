import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(val: string): boolean {
  if (!dateRegex.test(val)) return false;
  const d = new Date(val + 'T00:00:00.000Z');
  return !isNaN(d.getTime());
}

export const generateTripSchema = z
  .object({
    destinationId: z
      .string({ required_error: 'Destination is required' })
      .trim()
      .min(1, 'Destination is required'),
    startDate: z
      .string({ required_error: 'Start date is required' })
      .trim()
      .refine(isValidDateString, { message: 'Invalid start date format (expected YYYY-MM-DD)' }),
    endDate: z
      .string({ required_error: 'End date is required' })
      .trim()
      .refine(isValidDateString, { message: 'Invalid end date format (expected YYYY-MM-DD)' }),
    travellers: z.object({
      adults: z
        .number({ required_error: 'Adult count is required' })
        .int('Adults must be an integer')
        .min(1, 'At least 1 adult traveller is required')
        .max(20, 'Maximum 20 adult travellers supported'),
      children: z
        .number()
        .int('Children must be an integer')
        .min(0, 'Children cannot be negative')
        .max(20, 'Maximum 20 children supported')
        .optional()
        .default(0),
    }),
    budget: z
      .number({ required_error: 'Budget is required' })
      .int('Budget must be an integer')
      .min(1500, 'Minimum budget of ₹1,500 required')
      .max(2000000, 'Budget exceeds allowable threshold of ₹20,00,000'),
    interests: z
      .array(
        z.enum(['nature', 'adventure', 'culture', 'local_food', 'sightseeing', 'relaxation'], {
          errorMap: () => ({ message: 'Invalid interest category' }),
        })
      )
      .min(1, 'Please select at least one interest category'),
    travelStyle: z
      .enum(['relaxed', 'balanced', 'adventurous'], {
        errorMap: () => ({ message: 'Travel style must be relaxed, balanced, or adventurous' }),
      })
      .default('balanced'),
    preferences: z.string().max(1000, 'Preferences must not exceed 1000 characters').optional(),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate + 'T00:00:00.000Z').getTime();
      const end = new Date(data.endDate + 'T00:00:00.000Z').getTime();
      return end > start;
    },
    {
      message: 'End date must be strictly after start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      const start = new Date(data.startDate + 'T00:00:00.000Z').getTime();
      const end = new Date(data.endDate + 'T00:00:00.000Z').getTime();
      const days = Math.round((end - start) / (1000 * 60 * 60 * 24));
      return days <= 14;
    },
    {
      message: 'Trip duration cannot exceed 14 days',
      path: ['endDate'],
    }
  );

export const chatModificationSchema = z.object({
  message: z
    .string({ required_error: 'Modification instruction is required' })
    .trim()
    .min(2, 'Instruction must be at least 2 characters long')
    .max(1500, 'Instruction cannot exceed 1500 characters'),
});

export const updateItinerarySchema = z.object({
  status: z.enum(['draft', 'saved', 'archived']).optional(),
  tripTitle: z.string().trim().min(3).max(150).optional(),
});
