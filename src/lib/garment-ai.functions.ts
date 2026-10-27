import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export type GarmentCheck = {
  safe: boolean;
  clear: boolean;
  garmentVisible: boolean;
  instruction: string;
  inspect: string;
  message: string;
};

const input = z.object({
  image: z.string().startsWith('data:image/jpeg;base64,').max(2_800_000),
  garmentType: z.string().max(40),
  fabric: z.string().max(40),
  issue: z.string().max(60),
  location: z.string().max(60),
  note: z.string().max(500),
});

const PROMPT = `You help a clothing repair service. You look at ONE customer photo.
1. Moderation: set safe=false if the photo contains nudity, sexual content, violence, gore, an identity document, or mainly shows a person's face instead of clothing. A garment being WORN (e.g. trousers on legs) is fine and safe. Never identify people or describe bodies.
2. garmentVisible=true only if a garment or fabric item (laid flat, hung, or worn) is clearly the main subject. A TV/phone/computer screen, furniture, or a room without a clear garment is garmentVisible=false.
3. clear=false if the photo is too dark, blurry or cropped to judge.
4. If safe, garmentVisible and clear: write "instruction" as ONE short plain-English repair instruction for a tailor (max 12 words, e.g. "Stitch the loose seam." or "Shorten the trouser length."). Base it on what the customer selected; only mention damage you can actually see or that the customer stated. Never mention prices. Write "inspect" as one short sentence of what the tailor should check before accepting (e.g. "Check fabric strength around the tear.").
5. Otherwise leave instruction and inspect empty.
6. "message" is one short plain-English sentence for the customer (e.g. "Take another photo in better light." or "This looks good.").`;

export const checkGarmentPhoto = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }): Promise<GarmentCheck> => {
    const {data:pause,error:pauseError}=await context.supabase.from('repair_conversations').select('ai_block_status,ai_block_message').eq('user_id',context.userId).maybeSingle();
    if(pauseError) throw new Error('Photo check is unavailable right now.');
    if(pause?.ai_block_status) throw new Error(pause.ai_block_message ?? 'Photo check is paused until access is restored.');
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!apiKey) throw new Error('Photo check is not available right now.');
    const { createOpenAI } = await import('@ai-sdk/openai');
    const { streamText, Output } = await import('ai');
    const provider = createOpenAI({
      baseURL: 'https://ai.gateway.lovable.dev/v1',
      apiKey,
      headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' },
    });
    const schema = z.object({
      safe: z.boolean(), garmentVisible: z.boolean(), clear: z.boolean(),
      instruction: z.string(), inspect: z.string(), message: z.string(),
    });
    const request = getRequest();
    const result = streamText({
      model: provider.responses('openai/gpt-6-astra'),
      instructions: PROMPT,
      output: Output.object({ schema }),
      abortSignal: request?.signal,
      maxRetries: 0,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: `Customer selections — garment: ${data.garmentType || 'not given'}; fabric: ${data.fabric || 'not given'}; problem: ${data.issue || 'not given'}; where: ${data.location || 'not given'}; customer note: ${data.note || 'none'}.` },
          { type: 'image', image: data.image.slice('data:image/jpeg;base64,'.length), mediaType: 'image/jpeg' },
        ],
      }],
      providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', include: ['reasoning.encrypted_content'] } },
    });
    try {
      const out = await result.output;
      const ok = out.safe && out.garmentVisible && out.clear;
      return { ...out, instruction: ok ? out.instruction.slice(0, 120) : '', inspect: ok ? out.inspect.slice(0, 160) : '' };
    } catch (e) {
      const status = (e as { statusCode?: number })?.statusCode;
      if (status === 402 || status === 403) {
        const message=e instanceof Error ? e.message : 'Photo check is paused until AI access is restored.';
        const {error}=await context.supabase.from('repair_conversations').upsert({user_id:context.userId,ai_block_status:status,ai_block_message:message},{onConflict:'user_id'});
        if(error) throw new Error('Photo check is unavailable and its paused state could not be saved.');
        throw new Error(message);
      }
      if (status === 429) throw new Error('Too many photo checks. Please wait a moment and try again.');
      throw new Error('We could not check this photo. Please try again.');
    }
  });
