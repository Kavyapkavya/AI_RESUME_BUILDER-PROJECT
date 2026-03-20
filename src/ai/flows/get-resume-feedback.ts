'use server';
/**
 * @fileOverview An AI agent for providing feedback on a resume by comparing it against a job description.
 *
 * - getResumeFeedback - A function that analyzes a resume and provides feedback.
 * - GetResumeFeedbackInput - The input type for the getResumefeedback function.
 * - GetResumeFeedbackOutput - The return type for the getResumeFeedback function.
 */

import { getAI } from '@/ai/genkit';
import { z } from 'genkit';

const ai = getAI();

const GetResumeFeedbackInputSchema = z.object({
  resumeText: z.string().describe("The plain text content of the user's resume."),
  jobDescription: z.string().describe("The plain text of the target job description."),
});
export type GetResumeFeedbackInput = z.infer<typeof GetResumeFeedbackInputSchema>;

const GetResumeFeedbackOutputSchema = z.object({
  goodPoints: z.array(z.string()).describe("A list of strong matches between the resume and the job description. Each item in the array is a separate point."),
  badPoints: z.array(z.string()).describe("A list of potential gaps or missing keywords where the resume is weak compared to the job description. Each item in the array is a separate point."),
  improvementSuggestions: z.array(z.string()).describe("A list of actionable suggestions to better tailor the resume to the job description. Each item is a separate suggestion."),
  atsScore: z.number().min(0).max(100).describe("An Applicant Tracking System (ATS) match score from 0 to 100, based on how well the resume aligns with the provided job description."),
});
export type GetResumeFeedbackOutput = z.infer<typeof GetResumeFeedbackOutputSchema>;

export async function getResumeFeedback(input: GetResumeFeedbackInput): Promise<GetResumeFeedbackOutput> {
  return getResumeFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getResumeFeedbackPrompt',
  input: { schema: GetResumeFeedbackInputSchema },
  output: { schema: GetResumeFeedbackOutputSchema },
  model: 'googleai/gemini-2.5-flash',
  prompt: `You are an expert ATS (Applicant Tracking System) simulator. Your task is to analyze a user's resume against a specific job description and provide a detailed report.\n\nResume Text:\n{{{resumeText}}}\n\nJob Description:\n{{{jobDescription}}}\n\nInstructions:\n1.  Calculate ATS Match Score: First, calculate an ATS match score from 0 to 100. This score MUST reflect how well the skills, experience, and keywords in the resume align with the requirements in the job description. A high score means a strong match.\n2.  Analyze Strong Matches: Identify what parts of the resume are a strong match for the job description. Look for direct keyword matches in skills, relevant experience, and required qualifications. Populate the 'goodPoints' array with 2-3 of these strengths.\n3.  Identify Gaps: Pinpoint what is missing from the resume that the job description asks for. This could be specific technologies, years of experience, or certain qualifications. Populate the 'badPoints' array with 2-3 of these gaps.\n4.  Provide Actionable Suggestions: Based on the identified gaps, provide specific suggestions for how the user can tailor their resume. These should be concrete tips like \"Add the keyword 'SaaS' to your experience at Tech Corp\" or \"Emphasize your project management skills by adding a bullet point about leading the X project.\" Populate the 'improvementSuggestions' array with 3-4 clear suggestions.\n5.  Formatting: Ensure your response is a clean JSON object that strictly adheres to the GetResumeFeedbackOutputSchema. Each point in the arrays should be a concise, complete sentence directly related to the comparison between the two documents.`,
});

// Fallback prompt/model to improve resiliency during provider overloads.
const fallbackPrompt = ai.definePrompt({
  name: 'getResumeFeedbackPromptFallback',
  input: { schema: GetResumeFeedbackInputSchema },
  output: { schema: GetResumeFeedbackOutputSchema },
  model: 'googleai/gemini-2.5-pro',
  prompt: `You are an expert ATS simulator. Analyze the resume against the job description and return a JSON object:\n- atsScore: 0-100\n- goodPoints: 2-3 concise strengths\n- badPoints: 2-3 concise gaps\n- improvementSuggestions: 3-4 actionable tailoring tips\n\nResume:\n{{{resumeText}}}\n\nJob Description:\n{{{jobDescription}}}`,
});

const getResumeFeedbackFlow = ai.defineFlow(
  {
    name: 'getResumeFeedbackFlow',
    inputSchema: GetResumeFeedbackInputSchema,
    outputSchema: GetResumeFeedbackOutputSchema,
  },
  async input => {
    // Retry with exponential backoff + jitter on transient errors, then try fallback models.
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    const jitter = (base: number) => base + Math.floor(Math.random() * base);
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

        // Only retry on transient/overload conditions
        if (attempt < maxAttempts && isServiceUnavailable) {
          const baseDelay = attempt === 1 ? 600 : 1500;
          const delay = jitter(baseDelay);
          await sleep(delay);
          continue;
        }
        break;
      }
    }

    // Primary fallback model
    try {
      const { output } = await fallbackPrompt(input);
      return output!;
    } catch (err) {
      lastError = err;
    }

    // Secondary (lighter) fallback to improve resiliency during overloads
    try {
      const legacyFallbackPrompt = ai.definePrompt({
        name: 'getResumeFeedbackPromptLegacyFallback',
        input: { schema: GetResumeFeedbackInputSchema },
        output: { schema: GetResumeFeedbackOutputSchema },
        model: 'googleai/gemini-2.0-flash',
        prompt: `You are an expert ATS simulator. Analyze the resume against the job description and return a JSON object with:\n- atsScore: 0-100\n- goodPoints: 2-3 concise strengths\n- badPoints: 2-3 concise gaps\n- improvementSuggestions: 3-4 actionable tailoring tips\n\nResume:\n{{{resumeText}}}\n\nJob Description:\n{{{jobDescription}}}`,
      });

      const { output } = await legacyFallbackPrompt(input);
      return output!;
    } catch (err) {
      lastError = err;
    }

    console.error('Resume feedback flow failed after retry and fallbacks:', lastError);
    const lastMsg =
      (lastError && (lastError as any).message) ? (lastError as any).message : String(lastError || 'no additional details');
    throw new Error(`The resume feedback service is temporarily busy. Please try again shortly. (${lastMsg})`);
  }
);
