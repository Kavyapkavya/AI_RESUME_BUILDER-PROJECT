'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ResumeForm } from '@/components/resume-form';
import { ResumeDisplay } from '@/components/resume-display';
import type { FormatResumeOutput } from '@/ai/flows/format-resume';
import { Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface SavedResume extends FormatResumeOutput {
  id: string;
  createdAt: any;
}

export default function ResumeBuilderPage() {
  const [resumeData, setResumeData] = useState<FormatResumeOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = () => {
    setResumeData(null);
  }

  if (resumeData) {
    return <ResumeDisplay resumeData={resumeData} onReset={handleReset} />;
  }

  return (
    <div className="grid gap-8">
        <div className="text-center mb-8 lg:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">AI Resume Builder</h1>
          <p className="mt-4 text-xl text-muted-foreground">
            Fill in your details, and our AI will craft a professional resume tailored for you.
          </p>
        </div>
        <ResumeForm
          setResumeData={setResumeData}
          setIsLoading={setIsLoading}
          isLoading={isLoading}
        />
    </div>
  );
}
