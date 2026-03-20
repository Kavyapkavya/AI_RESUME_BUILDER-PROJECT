'use server';

import { getAI } from '@/ai/genkit';
import { z } from 'genkit';

const ai = getAI();

const MatchJobsToResumeInputSchema = z.object({
  resumeText: z.string().describe('The text content of the resume.'),
  jobDescriptions: z.array(z.string()).describe('An array of job descriptions.'),
});
export type MatchJobsToResumeInput = z.infer<typeof MatchJobsToResumeInputSchema>;

const JobMatchSchema = z.object({
  jobDescription: z.string().describe('The job description.'),
  similarityScore: z.number().describe('Cosine similarity between resume and job.'),
});
const MatchJobsToResumeOutputSchema = z.array(JobMatchSchema);
export type MatchJobsToResumeOutput = z.infer<typeof MatchJobsToResumeOutputSchema>;

// --- Helper Functions ---

function cleanText(text: string): string {
  return text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] ** 2;
    magB += b[i] ** 2;
  }
  magA = Math.sqrt(magA);
  magB = Math.sqrt(magB);
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}

async function getEmbedding(text: string): Promise<number[] | null> {
  const cleanedText = cleanText(text);
  if (!cleanedText) {
    console.warn('⚠️ No text to embed after cleaning');
    return null;
  }

  console.log('🔑 GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
  console.log('📘 Text snippet for embedding:', cleanedText.slice(0, 100));

  try {
    const { embedding } = await ai.embed({
      model: 'googleai/text-embedding-004',
      text: cleanedText,
    });
    console.log('✅ Embedding generated successfully');
    return embedding;
  } catch (error: any) {
    console.error('❌ Error in getEmbedding:', error.message || error);
    return null;
  }
}

// --- Main Flow ---
const matchJobsToResumeFlow = ai.defineFlow(
  {
    name: 'matchJobsToResumeFlow',
    inputSchema: MatchJobsToResumeInputSchema,
    outputSchema: MatchJobsToResumeOutputSchema,
  },
  async ({ resumeText, jobDescriptions }) => {
    console.log('📝 Generating resume embedding...');
    let resumeEmbedding: number[] = Array(768).fill(0);
    try {
        const embedding = await getEmbedding(resumeText);
        if (embedding) {
            resumeEmbedding = embedding;
            console.log('✅ Resume embedding generated.');
        } else {
             console.warn("⚠️ CRITICAL: Failed to generate resume embedding. Using fallback zero-vector. All similarity scores will be affected.");
        }
    } catch (error: any) {
        console.error(`🚨 AI Plugin Error on resume embedding: ${error.message}. Using fallback.`);
    }

    console.log(`📝 Generating embeddings for ${jobDescriptions.length} jobs...`);
    const jobEmbeddings: (number[] | null)[] = [];
    // Process job embeddings in parallel for efficiency
    await Promise.all(jobDescriptions.map(async (desc, index) => {
        let emb: number[] | null = null;
        try {
            emb = await getEmbedding(desc);
        } catch (error: any) {
             console.error(`🚨 AI Plugin Error on job embedding ${index}: ${error.message}. Using fallback.`);
        }
        jobEmbeddings[index] = emb;
    }));
    
    console.log('✅ Job embeddings generated.');

    const matches = jobEmbeddings.map((emb, i) => {
      let score = 0;
      // Ensure embedding exists, otherwise use a zero-vector for calculation
      const jobEmbedding = emb || Array(768).fill(0);
      score = cosineSimilarity(resumeEmbedding, jobEmbedding);
      return {
          jobDescription: jobDescriptions[i],
          similarityScore: score,
      };
    });

    const sorted = matches.sort((a, b) => b.similarityScore - a.similarityScore);
    console.log('✅ Top 5 similarity scores:', sorted.slice(0, 5).map(m => m.similarityScore.toFixed(4)));

    return sorted.slice(0, 10);
  }
);

export async function matchJobsToResume(input: MatchJobsToResumeInput): Promise<MatchJobsToResumeOutput> {
  return matchJobsToResumeFlow(input);
}
