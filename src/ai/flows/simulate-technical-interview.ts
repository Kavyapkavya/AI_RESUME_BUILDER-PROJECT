'use server';
/**
 * @fileOverview This file defines a Genkit flow for simulating technical interviews.
 *
 * - simulateTechnicalInterview - Simulates a technical interview and assesses the user's responses.
 * - SimulateTechnicalInterviewInput - The input type for the simulateTechnicalInterview function.
 * - SimulateTechnicalInterviewOutput - The return type for the simulateTechnicalInterview function.
 */

import {getAI} from '@/ai/genkit';
import {z} from 'genkit';

const ai = getAI();

const SimulateTechnicalInterviewInputSchema = z.object({
  userResume: z.string().describe('The user resume in plain text format.'),
  role: z.string().describe('The job role the user is interviewing for (e.g., "Software Engineer").'),
  interviewType: z.enum(['Technical', 'Non-technical']).describe('The type of interview session.'),
  userResponse: z.string().describe('The user response to the interview question.'),
  interviewQuestion: z.string().describe('The current interview question.'),
  questionNumber: z.number().min(1).max(31).describe('The current question number in the interview session.'),
});
export type SimulateTechnicalInterviewInput = z.infer<typeof SimulateTechnicalInterviewInputSchema>;

const SimulateTechnicalInterviewOutputSchema = z.object({
  analysis: z.string().describe('The AI analysis of the user response.'),
  score: z.number().describe('The score of the user response from 0 to 1.'),
  nextQuestion: z.string().describe('The next interview question. If it is the last question, this should contain a concluding summary of the overall interview performance.'),
});
export type SimulateTechnicalInterviewOutput = z.infer<typeof SimulateTechnicalInterviewOutputSchema>;

export async function simulateTechnicalInterview(
  input: SimulateTechnicalInterviewInput
): Promise<SimulateTechnicalInterviewOutput> {
  return simulateTechnicalInterviewFlow(input);
}

const prompt = ai.definePrompt({
  name: 'simulateTechnicalInterviewPrompt',
  input: {schema: SimulateTechnicalInterviewInputSchema.extend({
    isTechnical: z.boolean().optional(),
    isNonTechnical: z.boolean().optional()
  })},
  output: {schema: SimulateTechnicalInterviewOutputSchema},
  model: 'googleai/gemini-2.5-flash',
  prompt: `You are an AI interviewer conducting an interview for the role of '{{{role}}}'. The interview type is '{{{interviewType}}}'.
Your task is to analyze the user's response to the current interview question based on their resume and the target role. Provide a score from 0 to 1 (inclusive) to indicate how relevant and strong the user's response is.

Current Question Number: {{{questionNumber}}}

{{#if isTechnical}}
This is a 30-question TECHNICAL interview.
Phase Plan:
- Question 1: Introduction.
- Questions 2-10: Focus on the candidate's past projects mentioned in their resume.
- Questions 11-15: Ask questions based on the specific skills listed in the candidate's resume.
- Questions 16-20: Ask basic, fundamental questions related to Database Management Systems (DBMS).
- Questions 21-25: Ask basic, fundamental questions related to Operating Systems (OS).
- Questions 26-30: Ask behavioral questions to assess soft skills and cultural fit.
- After question 30, provide a final summary.
{{/if}}

{{#if isNonTechnical}}
This is a 20-question NON-TECHNICAL interview.
Phase Plan:
- Question 1: Introduction.
- Questions 2-15: Ask questions based on the specific skills listed in the candidate's resume, focusing on impact and collaboration.
- Questions 16-20: Ask behavioral questions to assess soft skills, cultural fit, and problem-solving approach.
- After question 20, provide a final summary.
{{/if}}

Your Instructions:
- **IMPORTANT**: All questions you ask, across all phases, MUST be basic and fundamental. Avoid advanced or overly complex topics.
- Ask about the specific role the user mentioned.
- Follow the phase plan for the specified '{{{interviewType}}}'.
- If this is the LAST question of the session (30 for Technical, 20 for Non-technical), DO NOT ask another question. Instead, provide a brief, overall summary of the candidate's performance in the "nextQuestion" field.

Resume: {{{userResume}}}
Target Role: {{{role}}}
Current Question You Asked: {{{interviewQuestion}}}
User's Response to Analyze: {{{userResponse}}}

Your Output (as JSON):
- analysis: Your detailed analysis of the user's response.
- score: Your score for the response (0.0 to 1.0).
- nextQuestion: The next question to ask, or the final summary if it's the end.
`,
});

// Fallback prompt/model to increase resiliency during transient outages.
const fallbackPrompt = ai.definePrompt({
  name: 'simulateTechnicalInterviewPromptFallback',
  input: {schema: SimulateTechnicalInterviewInputSchema.extend({
    isTechnical: z.boolean().optional(),
    isNonTechnical: z.boolean().optional()
  })},
  output: {schema: SimulateTechnicalInterviewOutputSchema},
  model: 'googleai/gemini-2.5-pro',
  prompt: `You are an AI interviewer conducting an interview for the role of '{{{role}}}'. The interview type is '{{{interviewType}}}'.
Your task is to analyze the user's response to the current interview question based on their resume and the target role. Provide a score from 0 to 1 (inclusive) to indicate how relevant and strong the user's response is.

Current Question Number: {{{questionNumber}}}

{{#if isTechnical}}
This is a basic TECHNICAL interview. Keep questions fundamental and practical.
{{/if}}

{{#if isNonTechnical}}
This is a NON-TECHNICAL interview. Focus on impact, collaboration, and communication.
{{/if}}

Resume: {{{userResume}}}
Target Role: {{{role}}}
Current Question You Asked: {{{interviewQuestion}}}
User's Response to Analyze: {{{userResponse}}}

Return JSON with:
- analysis: concise analysis of the user's response
- score: number between 0 and 1
- nextQuestion: next basic question (or final summary if it's the end)
`,
});

const simulateTechnicalInterviewFlow = ai.defineFlow(
  {
    name: 'simulateTechnicalInterviewFlow',
    inputSchema: SimulateTechnicalInterviewInputSchema,
    outputSchema: SimulateTechnicalInterviewOutputSchema,
  },
  async input => {
    const isTechnical = input.interviewType === 'Technical';
    const isNonTechnical = input.interviewType === 'Non-technical';
    
    // Retry with exponential backoff on transient overloads; fall back to a secondary model if needed.
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    const maxAttempts = 3;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const {output} = await prompt({
          ...input,
          isTechnical,
          isNonTechnical,
        });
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

    // Fallback model
    try {
      const {output} = await fallbackPrompt({
        ...input,
        isTechnical,
        isNonTechnical,
      });
      return output!;
    } catch (err) {
      lastError = err;
    }

    console.error('Simulate technical interview failed after retry and fallback:', lastError);
    const lastMsg =
      (lastError && (lastError as any).message) ? (lastError as any).message : String(lastError || 'no additional details');
    throw new Error(`The interview assistant is temporarily busy. Please try again shortly. (${lastMsg})`);
  }
);
