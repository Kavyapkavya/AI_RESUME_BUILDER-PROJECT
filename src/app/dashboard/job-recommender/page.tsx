'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  matchJobsToResume,
  type MatchJobsToResumeOutput,
} from '@/ai/flows/match-jobs-to-resume';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { fetchJobs } from '@/services/adzuna';
import { loadPdfJs } from '@/lib/pdfLoader'; // ✅ Correct import (make sure file exists)

export default function JobRecommenderPage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [matches, setMatches] = useState<MatchJobsToResumeOutput>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pdfjsLib, setPdfjsLib] = useState<any>(null);
  const { toast } = useToast();

  // ✅ Load PDF.js dynamically — browser-safe, no canvas dependency
  useEffect(() => {
    (async () => {
      const pdfjs = await loadPdfJs();
      if (pdfjs) {
        setPdfjsLib(pdfjs);
        console.log('✅ PDF.js loaded successfully');
      } else {
        console.error('❌ Failed to load PDF.js');
        toast({
          title: 'PDF Engine Error',
          description: 'Failed to initialize PDF.js. Please reload the page.',
          variant: 'destructive',
        });
      }
    })();
  }, [toast]);

  // 🧾 Handle PDF upload & extract text
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || file.type !== 'application/pdf') {
      toast({
        title: 'Invalid File',
        description: 'Please upload a valid PDF file.',
        variant: 'destructive',
      });
      return;
    }

    setResumeFile(file);
    setIsLoading(true);

    try {
      if (!pdfjsLib) {
        toast({
          title: 'PDF Engine Not Ready',
          description: 'Please wait a few seconds and try again.',
          variant: 'default',
        });
        return;
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let extractedText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        extractedText += textContent.items.map((item: any) => item.str || '').join(' ');
      }

      setResumeText(extractedText);
      toast({
        title: 'Success',
        description: 'Resume parsed successfully.',
      });
    } catch (error) {
      console.error('Error parsing PDF:', error);
      toast({
        title: 'Error',
        description: 'Failed to parse the PDF file.',
        variant: 'destructive',
      });
      setResumeFile(null);
      setResumeText('');
    } finally {
      setIsLoading(false);
    }
  };

  // 🤖 Handle AI job matching
  const handleMatchJobs = async () => {
    if (!resumeText.trim()) {
      toast({
        title: 'Missing Resume',
        description: 'Please upload your resume first.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setMatches([]);

    try {
      const fetchedJobs = await fetchJobs();
      if (!fetchedJobs?.length) {
        toast({
          title: 'No Jobs Found',
          description: 'Could not fetch job listings. Please try again later.',
          variant: 'destructive',
        });
        return;
      }

      const jobDescriptions = fetchedJobs.map((job) => job.description);
      const result = await matchJobsToResume({ resumeText, jobDescriptions });

      const matchedJobs = result.map((match) => {
        const originalJob = fetchedJobs.find(
          (job) => job.description === match.jobDescription
        );
        return { ...match, job: originalJob };
      });

      setMatches(matchedJobs as any);
    } catch (error) {
      console.error('Error matching jobs:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong while matching jobs.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Smart Job Recommender</CardTitle>
          <CardDescription>
            Upload your resume PDF to find the best job matches from live job postings.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="resume-upload">Upload Your Resume (PDF)</Label>
            <div className="flex items-center gap-3">
              <Input
                id="resume-upload"
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                className="max-w-xs"
              />
              {resumeFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {resumeFile.name}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handleMatchJobs} disabled={isLoading || !resumeFile}>
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Find Matches
            </Button>
          </div>
        </CardContent>
      </Card>

      {matches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Top Job Matches</CardTitle>
            <CardDescription>
              Based on your resume, here are the most relevant job opportunities.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {matches.map((match: any, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <a
                        href={match.job.redirect_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        <h3 className="font-semibold text-lg text-primary">
                          {match.job.title}
                        </h3>
                      </a>
                      <p className="text-sm font-medium text-muted-foreground">
                        {match.job.company.display_name} -{' '}
                        {match.job.location.display_name}
                      </p>
                      <p className="text-muted-foreground mt-2 text-sm line-clamp-3">
                        {match.jobDescription}
                      </p>
                    </div>
                  </div>
                  <Progress value={match.similarityScore * 100} className="mt-2 h-2" />
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
