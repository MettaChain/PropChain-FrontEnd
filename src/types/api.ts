import { z } from 'zod';
import type { Property } from '@/types/property';
import {
  propertySchema,
  propertySearchResultSchema,
} from '@/types/propertySchemas';

/** Standard error payload returned by the application API routes. */
export interface ApiErrorResponse {
  error: string;
  details?: Record<string, string[] | undefined>;
}

/** Property listing response, including cache provenance from GET /api/properties. */
export type PropertyListingsApiResponse = z.infer<typeof propertySearchResultSchema> & {
  source?: 'cache' | 'network';
  cached?: boolean;
};

/** Property detail response, including cache provenance from GET /api/properties/:id. */
export type PropertyDetailApiResponse = Property & {
  source?: 'cache' | 'network';
  cached?: boolean;
};

/** Successful property mutation response. */
export interface PropertyMutationApiResponse {
  message: string;
  propertyId?: string;
  cacheInvalidated: boolean;
}

/** Parse and validate an external property list before using it. */
export function parsePropertyList(value: unknown): Property[] {
  return propertySchema.array().parse(value);
}

/** Parse and validate a property search result before using it. */
export function parsePropertyListings(value: unknown): PropertyListingsApiResponse {
  return propertySearchResultSchema.extend({
    source: z.enum(['cache', 'network']).optional(),
    cached: z.boolean().optional(),
  }).parse(value);
}
