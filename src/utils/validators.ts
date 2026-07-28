import { z } from 'zod';

/**
 * Common Zod Validation Schemas
 */

export const emailSchema = z.string().email({ message: 'Invalid email address' });

export const uuidSchema = z.string().uuid({ message: 'Invalid UUID v4 format' });

export const gasApiUrlSchema = z
  .string()
  .url({ message: 'Must be a valid URL' })
  .refine(
    (url) => url.includes('script.google.com'),
    { message: 'URL must point to script.google.com endpoint' }
  );

export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.nullable(),
    error: z
      .object({
        code: z.string(),
        message: z.string(),
        details: z.unknown().optional(),
      })
      .nullable(),
    meta: z.object({
      timestamp: z.string(),
      version: z.string(),
    }),
  });
