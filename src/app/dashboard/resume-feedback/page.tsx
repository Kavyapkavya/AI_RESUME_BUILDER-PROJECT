'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  WandSparkles,
  CheckCircle,
  AlertTriangle,
  Info,
  ShieldCheck,
} from 'lucide-react';
import {
  getResumeFeedback,
  type GetResumeFeedbackOutput,
} from '@/ai/flows/get-resume-feedback';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { loadPdfJs } from '@/lib/pdfLoader'; // ✅ centralized safe loader

export default function ResumeFeedbackPage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<GetResumeFeedbackOutput | null>(null);
  const [pdfjsLib, setPdfjsLib] = useState<any>(null);
  const { toast } = useToast();

  // ✅ Load PDF.js safely via our shared utility
  useEffect(() => {
    (async () => {
      const pdfjs = await loadPdfJs();
      if (pdfjs) {
        setPdfjsLib(pdfjs);
        console.log('✅ PDF.js loaded successfully');
      } else {
        toast({
          title: 'PDF Engine Error',
          description: 'Failed to initialize PDF.js. Please reload the page.',
          variant: 'destructive',
        });
      }
    })();
  }, [toast]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setResumeFile(file);
      setFeedback(null);
    } else {
      setResumeFile(null);
      toast({
        title: 'Invalid File',
        description: 'Please upload a PDF file.',
        variant: 'destructive',
      });
    }
  };

  const handleGetFeedback = async () => {
    if (!resumeFile) {
      toast({
        title: 'Missing Resume',
        description: 'Please upload your resume to get feedback.',
        variant: 'destructive',
      });
      return;
    }
    if (!jobDescription) {
      toast({
        title: 'Missing Job Description',
        description: 'Please paste a job description to compare your resume against.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      if (!pdfjsLib) throw new Error('PDF.js not ready yet.');

      const arrayBuffer = await resumeFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        fullText += textContent.items.map((item: any) => item.str || '').join(' ');
      }

      const result = await getResumeFeedback({ resumeText: fullText, jobDescription });

      if (result && (result.goodPoints.length > 0 || result.badPoints.length > 0)) {
        setFeedback(result);
      } else {
        toast({
          title: 'Analysis Complete',
          description:
            'The AI could not generate specific feedback. Please ensure the PDF is text-based and not an image.',
          variant: 'default',
        });
      }
    } catch (error: any) {
      console.error('Feedback error:', error);
      toast({
        title: 'Failed to Get Feedback',
        description: error.message || 'An unexpected error occurred.',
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
          <CardTitle>Resume ATS Checker</CardTitle>
          <CardDescription>
            Upload your resume and paste a job description to see how well you match.
            This simulates how an ATS (Applicant Tracking System) scores your resume for a role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="grid w-full items-center gap-2">
                <Label htmlFor="resume-upload">1. Upload Your Resume (PDF)</Label>
                <Input
                  id="resume-upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="job-description">2. Paste Job Description</Label>
              <Textarea
                id="job-description"
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={6}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-4">
            <Button
              onClick={handleGetFeedback}
              disabled={isLoading || !resumeFile || !jobDescription}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Analyze My Resume
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="flex justify-center items-center p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-4 text-muted-foreground">
            AI is analyzing your resume against the job description...
          </p>
        </div>
      )}

      {feedback && (
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <ShieldCheck /> ATS Match Score
              </CardTitle>
              <CardDescription>
                An estimate of how well your resume matches the job description.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-4">
                <span className="text-4xl font-bold text-primary">
                  {feedback.atsScore}%
                </span>
                <Progress value={feedback.atsScore} className="w-full h-3" />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <ThumbsUp /> Strong Matches
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {feedback.goodPoints.map((point, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 mt-1 text-green-500 flex-shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-600">
                  <ThumbsDown /> Potential Gaps
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {feedback.badPoints.map((point, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 mt-1 text-amber-500 flex-shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-600">
                  <WandSparkles /> Actionable Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {feedback.improvementSuggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <Info className="h-5 w-5 mt-1 text-blue-500 flex-shrink-0" />
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
