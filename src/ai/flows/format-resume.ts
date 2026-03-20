'use server';
/**
 * @fileOverview A resume formatting AI agent.
 *
 * - formatResume - A function that handles the resume formatting process.
 * - FormatResumeInput - The input type for the formatResume function.
 * - FormatResumeOutput - The return type for the formatResume function.
 */

import {getAI} from '@/ai/genkit';
import {z} from 'genkit';

const ai = getAI();

const FormatResumeInputSchema = z.object({
  firstName: z.string().describe('The first name of the resume owner.'),
  lastName: z.string().describe('The last name of the resume owner.'),
  email: z.string().email().describe('The email address of the resume owner.'),
  phone: z.string().describe('The phone number of the resume owner.'),
  skills: z.string().describe('The skills of the resume owner.'),
  education: z.string().describe('The education history of the resume owner. Each entry is separated by a newline.'),
  experience: z.string().describe('The work experience of the resume owner, including roles and companies.'),
  projects: z.string().describe('The projects of the resume owner, including titles.'),
  linkedinUrl: z.string().optional().describe('The LinkedIn profile URL of the resume owner.'),
  template: z.enum(['classic', 'modern']).describe('The resume template to use.'),
});
export type FormatResumeInput = z.infer<typeof FormatResumeInputSchema>;

const FormatResumeOutputSchema = z.object({
  summary: z.string().describe('A professional summary of the candidate, written in the third person. This should be a 2-3 sentence paragraph.'),
  formattedSkills: z.string().describe("A comma-separated list of the user's skills."),
  formattedEducation: z.string().describe("The user's education history, with each entry formatted on multiple lines: Institution on the first line, Degree on the second, and Year on the third."),
  formattedExperience: z.string().describe("The user's work experience. For each job, include the title, company, and duration. Format the description into HTML bullet points using <ul> and <li> tags."),
  formattedProjects: z.string().describe("The user's projects. For each project, include the title. Format the description into HTML bullet points using <ul> and <li> tags."),
  template: z.enum(['classic', 'modern']).describe('The selected resume template.'),
  name: z.string().describe('The full name of the resume owner.'),
  email: z.string().email().describe('The email address of the resume owner.'),
  phone: z.string().describe('The phone number of the resume owner.'),
  linkedinUrl: z.string().optional().describe('The LinkedIn profile URL of the resume owner.'),
});
export type FormatResumeOutput = z.infer<typeof FormatResumeOutputSchema>;

export async function formatResume(input: FormatResumeInput): Promise<FormatResumeOutput> {
  return formatResumeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'formatResumePrompt',
  input: {schema: FormatResumeInputSchema},
  output: {schema: FormatResumeOutputSchema},
  model: 'googleai/gemini-2.5-flash',
  prompt: `You are an expert resume writer and career consultant. Your task is to take the user's raw information and transform it into a polished, professional resume using the specified '{{{template}}}' template.

  Provided Data:
  - Full Name: {{{firstName}}} {{{lastName}}}
  - Contact: {{{email}}}, {{{phone}}}
  - LinkedIn: {{{linkedinUrl}}}
  - Skills: {{{skills}}}
  - Education Entries (newline-separated): {{{education}}}
  - Experience Roles (newline-separated): {{{experience}}}
  - Project Titles (newline-separated): {{{projects}}}

  Your Instructions:
  1.  **Professional Summary**: Write a concise, impactful professional summary (2-3 sentences) for the candidate in the third person.
  2.  **Skills**: Format the provided skills as a simple, clean, comma-separated list.
  3.  **Education**:
      - The 'education' data is a single string where each entry is like "Degree, Institution (Year)".
      - You MUST parse each entry and reformat it to have the Institution on the first line, the Degree on the second line, and the Year on the third line.
      - Each complete entry should be separated by a blank line.
      - Example Input: "B.S. in Computer Science, University of Example (2026)"
      - Example Output for one entry:
        University of Example
        B.S. in Computer Science
        2026
  4.  **Work Experience**:
      - For each job entry in the 'experience' field (e.g., "Software Engineer at Tech Corp"), generate a compelling description.
      - **Crucially, this description MUST be a concise set of 2-3 HTML bullet points.** Start with '<ul>' and wrap each point in '<li>'. Do not write paragraphs.
      - Make the role and company bold using '<p><b>...</b></p>'.
      - The final output for each job must look like this: <p><b>Role at Company</b></p><ul><li>Bullet point 1.</li><li>Bullet point 2.</li></ul>
  5.  **Projects**:
      - For each project title in the 'projects' field, generate a brief description.
      - **This description MUST be a concise set of 1-2 HTML bullet points.** Start with '<ul>' and wrap each point in '<li>'.
      - Make the project title bold using '<p><b>...</b></p>'.
      - The final output for each project must look like this: <p><b>Project Title</b></p><ul><li>Bullet point 1.</li></ul>
  6.  **Final Output**: Return ONLY the formatted content for each field as specified in the output schema. Do not add any extra titles, labels, or markdown like "SUMMARY:" or "SKILLS:". The output must be a clean JSON object.
  `,
});

// Fallback prompt using a different model to improve resiliency during outages.
const fallbackPrompt = ai.definePrompt({
  name: 'formatResumePromptFallback',
  input: {schema: FormatResumeInputSchema},
  output: {schema: FormatResumeOutputSchema},
  model: 'googleai/gemini-2.5-pro',
  prompt: `You are an expert resume writer and career consultant. Your task is to take the user's raw information and transform it into a polished, professional resume using the specified '{{{template}}}' template.

  Provided Data:
  - Full Name: {{{firstName}}} {{{lastName}}}
  - Contact: {{{email}}}, {{{phone}}}
  - LinkedIn: {{{linkedinUrl}}}
  - Skills: {{{skills}}}
  - Education Entries (newline-separated): {{{education}}}
  - Experience Roles (newline-separated): {{{experience}}}
  - Project Titles (newline-separated): {{{projects}}}

  Your Instructions:
  1.  Professional Summary: 2-3 sentences in third person.
  2.  Skills: Comma-separated list.
  3.  Education: Parse into three lines per entry: Institution, Degree, Year. Separate entries with a blank line.
  4.  Work Experience: For each role, return: <p><b>Role at Company</b></p><ul><li>...</li><li>...</li></ul>
  5.  Projects: For each title, return: <p><b>Project Title</b></p><ul><li>...</li></ul>
  6.  Return ONLY a clean JSON object per the output schema.
  `,
});

const formatResumeFlow = ai.defineFlow(
  {
    name: 'formatResumeFlow',
    inputSchema: FormatResumeInputSchema,
    outputSchema: FormatResumeOutputSchema,
  },
  async input => {
    // Basic exponential backoff retry to gracefully handle transient 5xx/model overloads.
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    const maxAttempts = 3;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const {output} = await prompt(input);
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

        // Only retry on transient/overload server conditions
        if (attempt < maxAttempts && isServiceUnavailable) {
          // Exponential backoff: 600ms, 1500ms
          const delay = attempt === 1 ? 600 : 1500;
          await sleep(delay);
          continue;
        }
        break;
      }
    }

    // Try the fallback model briefly if the primary failed
    try {
      const {output} = await fallbackPrompt(input);
      return output!;
    } catch (err) {
      lastError = err;
    }

    // Provide a friendly, actionable message up the stack
    throw new Error(
      'The resume formatter is temporarily busy. Please try again in a few seconds.'
    );
  }
);
