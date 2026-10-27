import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import type { GarmentCheck } from './garment-check.server';

export type { GarmentCheck };

const input = z.object({
  image: z.string().startsWith('data:image/jpeg;base64,').max(2_800_000),
  garmentType: z.string().max(40),
  fabric: z.string().max(40),
  issue: z.string().max(60),
  location: z.string().max(60),
  note: z.string().max(500),
});

export const checkGarmentPhoto = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }): Promise<GarmentCheck> => {
    const { runGarmentCheck } = await import('./garment-check.server');
    return runGarmentCheck(context.supabase, context.userId, data, getRequest()?.signal);
  });
