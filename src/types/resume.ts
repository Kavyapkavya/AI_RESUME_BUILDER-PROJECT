import type { FormatResumeOutput } from '@/ai/flows/format-resume';

export interface Resume extends FormatResumeOutput {
  _id?: string;
  userId: string; // MongoDB ObjectId as string
  title?: string; // User-given name for the resume
  createdAt: Date;
  updatedAt: Date;
}

export interface ResumeInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  skills: string;
  education: Array<{ degree: string; institution: string; year: string }>;
  experience: Array<{ role: string; company: string }>;
  projects: Array<{ title: string }>;
  linkedinUrl?: string;
  template: 'classic' | 'modern';
}


