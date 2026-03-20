'use server';
/**
 * @fileOverview An AI agent for providing upskilling suggestions based on a resume.
 *
 * - suggestUpskilling - A function that analyzes a resume and suggests skills to learn.
 * - SuggestUpskillingInput - The input type for the suggestUpskilling function.
 * - SuggestUpskillingOutput - The return type for the suggestUpskilling function.
 */

import { getAI } from '@/ai/genkit';
import { z } from 'genkit';
import { findYouTubeResources } from '@/services/youtube';

const ai = getAI();

const SuggestUpskillingInputSchema = z.object({
  resumeText: z.string().describe("The plain text content of the user's resume."),
});
export type SuggestUpskillingInput = z.infer<typeof SuggestUpskillingInputSchema>;

const ResourceSchema = z.object({
  title: z.string().describe('The title of the YouTube video.'),
  url: z.string().url().describe('A direct, valid URL to the YouTube video.'),
});

const SkillSuggestionSchema = z.object({
  skill: z.string().describe('The skill that the user should consider learning.'),
  reason: z.string().describe('A brief explanation of why this skill is recommended based on the resume.'),
  resources: z.array(ResourceSchema).describe('A list of recommended YouTube videos to learn the skill.'),
});

const SuggestUpskillingOutputSchema = z.object({
  suggestions: z.array(SkillSuggestionSchema).describe('An array of skill suggestions.'),
});
export type SuggestUpskillingOutput = z.infer<typeof SuggestUpskillingOutputSchema>;

const youtubeSearchTool = ai.defineTool(
  {
    name: 'findYouTubeResources',
    description: 'Searches YouTube for videos related to a given topic. Returns a list of video titles and URLs.',
    inputSchema: z.object({
      query: z.string().describe('The search query for YouTube.'),
    }),
    outputSchema: z.array(z.object({
      title: z.string(),
      url: z.string().url(),
    })),
  },
  async ({ query }) => {
    const videos = await findYouTubeResources(query, 2); // Find 2 videos per skill
    return videos.map(video => ({
      title: video.title,
      url: `https://www.youtube.com/watch?v=${video.videoId}`,
    }));
  }
);


export async function suggestUpskilling(input: SuggestUpskillingInput): Promise<SuggestUpskillingOutput> {
  return suggestUpskillingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestUpskillingPrompt',
  input: { schema: SuggestUpskillingInputSchema },
  output: { schema: SuggestUpskillingOutputSchema },
  model: 'googleai/gemini-2.5-flash',
  tools: [youtubeSearchTool],
  prompt: `You are a professional career coach. Your task is to analyze the provided resume and suggest 3-4 key skills to learn.

  Resume Text:
  {{{resumeText}}}

  Instructions:
  1.  Analyze the resume to identify skill gaps based on the candidate's experience and the current tech landscape.
  2.  For each identified skill gap, provide a concise 'reason' explaining its importance.
  3.  For each skill, attempt to use the 'findYouTubeResources' tool to find 1-2 relevant tutorial videos. If the tool returns no results (for example, because the YouTube API key is not configured or the API is rate-limited), return an empty 'resources' array for that skill and note in the 'reason' that resources could not be fetched.
  4.  Prefer YouTube videos when available, but do NOT fail if none are found. Do NOT include other resource types or external links.
  5.  Format your entire response as a single JSON object that strictly adheres to the SuggestUpskillingOutputSchema.
  `,
});

// Fallback prompt/model for resiliency when the primary is overloaded.
const fallbackPrompt = ai.definePrompt({
  name: 'suggestUpskillingPromptFallback',
  input: { schema: SuggestUpskillingInputSchema },
  output: { schema: SuggestUpskillingOutputSchema },
  model: 'googleai/gemini-2.5-pro',
  tools: [youtubeSearchTool],
  prompt: `You are a professional career coach. Analyze the resume and suggest 3-4 key skills to learn.

  Resume Text:
  {{{resumeText}}}

  Instructions:
  1. Identify practical, high-impact skill gaps.
  2. Provide a concise reason for each skill.
  3. Attempt to use 'findYouTubeResources' to fetch 1-2 videos per skill. If no videos are returned, set 'resources' to an empty array and mention in the 'reason' that resources were not available.
  4. Return a JSON object strictly matching SuggestUpskillingOutputSchema.
  `,
});

// Secondary fallback to a lighter model in case primary models are overloaded.
const legacyFallbackPrompt = ai.definePrompt({
  name: 'suggestUpskillingPromptLegacyFallback',
  input: { schema: SuggestUpskillingInputSchema },
  output: { schema: SuggestUpskillingOutputSchema },
  model: 'googleai/gemini-2.0-flash',
  tools: [youtubeSearchTool],
  prompt: `You are a professional career coach. Analyze the resume and suggest 3-4 key skills to learn.

  Resume Text:
  {{{resumeText}}}

  Instructions:
  1. Identify practical, high-impact skill gaps.
  2. Provide a concise reason for each skill.
  3. Attempt to use 'findYouTubeResources' to fetch 1-2 videos per skill. If no videos are returned, set 'resources' to an empty array and mention in the 'reason' that resources were not available.
  4. Return a JSON object strictly matching SuggestUpskillingOutputSchema.
  `,
});

const suggestUpskillingFlow = ai.defineFlow(
  {
    name: 'suggestUpskillingFlow',
    inputSchema: SuggestUpskillingInputSchema,
    outputSchema: SuggestUpskillingOutputSchema,
  },
  async input => {
    // Retry/backoff for transient provider overloads, then fall back to secondary model.
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    const maxAttempts = 3;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const { output } = await prompt(input);
        return output!;
      } catch (err: any) {
        lastError = err;
        const message = typeof err?.message === 'string' ? err.message : '';
        const isServiceUnavailable =
          message.includes('503') ||
          message.toLowerCase().includes('service unavailable') ||
          message.toLowerCase().includes('overloaded') ||
          message.toLowerCase().includes('rate') ||
          message.toLowerCase().includes('quota');
        if (attempt < maxAttempts && isServiceUnavailable) {
          const delay = attempt === 1 ? 600 : 1500;
          await sleep(delay);
          continue;
        }
        break;
      }
    }

    // Primary fallback model try
    try {
      const { output } = await fallbackPrompt(input);
      return output!;
    } catch (err) {
      lastError = err;
    }

    // Secondary fallback (lighter model) for persistent overloads.
    try {
      const { output } = await legacyFallbackPrompt(input);
      return output!;
    } catch (err) {
      lastError = err;
    }

    // Log the last error for diagnostics and include a concise hint in the thrown error.
    console.error('Suggest upskilling failed after retry and fallback:', lastError);
    const lastMsg = (lastError && (lastError as any).message) ? (lastError as any).message : String(lastError || 'no additional details');
    throw new Error(`The upskilling assistant is temporarily busy. Please try again shortly. (${lastMsg})`);
  }
);
