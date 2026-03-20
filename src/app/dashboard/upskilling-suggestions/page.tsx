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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Lightbulb, Youtube, Link as LinkIcon } from 'lucide-react';
import {
  suggestUpskilling,
  type SuggestUpskillingOutput,
} from '@/ai/flows/suggest-upskilling';
import { loadPdfJs } from '@/lib/pdfLoader'; // ✅ SAFE PDF.JS LOADER

export default function UpskillingSuggestionsPage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestUpskillingOutput | null>(null);
  const [pdfjsLib, setPdfjsLib] = useState<any>(null);
  const { toast } = useToast();

  // ✅ Load PDF.js safely for browser only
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

  // 🧾 Handle file upload
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setResumeFile(file);
      setSuggestions(null);
    } else {
      setResumeFile(null);
      toast({
        title: 'Invalid File',
        description: 'Please upload a valid PDF file.',
        variant: 'destructive',
      });
    }
  };

  // 🤖 Generate AI suggestions
  const handleGetSuggestions = async () => {
    if (!resumeFile) {
      toast({
        title: 'Missing Resume',
        description: 'Please upload your resume to get suggestions.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setSuggestions(null);

    try {
      if (!pdfjsLib) throw new Error('PDF.js not ready yet.');

      const arrayBuffer = await resumeFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let extractedText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        extractedText += textContent.items.map((item: any) => item.str || '').join(' ');
      }

      const result = await suggestUpskilling({ resumeText: extractedText });

      if (result && result.suggestions.length > 0) {
        setSuggestions(result);
      } else {
        toast({
          title: 'No Suggestions Found',
          description:
            'The AI could not generate suggestions. Please ensure your resume is text-based (not scanned).',
          variant: 'default',
        });
      }
    } catch (error: any) {
      console.error('Suggestion error:', error);
      toast({
        title: 'Failed to Get Suggestions',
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
          <CardTitle>AI-Powered Upskilling Suggestions</CardTitle>
          <CardDescription>
            Upload your resume and let our AI recommend the most impactful skills
            and resources to grow your career.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid w-full max-w-sm items-center gap-4">
            <div>
              <Label htmlFor="resume-upload">Upload Your Resume (PDF)</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="resume-upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                />
                {resumeFile && (
                  <p className="text-sm text-muted-foreground">
                    Selected: {resumeFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handleGetSuggestions} disabled={isLoading || !resumeFile}>
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Lightbulb className="mr-2 h-4 w-4" />
              )}
              Get Skill Suggestions
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="flex justify-center items-center p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-4 text-muted-foreground">AI is analyzing your resume...</p>
        </div>
      )}

      {suggestions && suggestions.suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Personalized Recommendations</CardTitle>
            <CardDescription>
              Here are the top skills we recommend you focus on to advance your career.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {suggestions.suggestions.map((suggestion, index) => (
              <Card key={index} className="p-0">
                <CardHeader>
                  <CardTitle className="text-xl">{suggestion.skill}</CardTitle>
                  <CardDescription>{suggestion.reason}</CardDescription>
                </CardHeader>
                <CardContent>
                  {suggestion.resources.length > 0 ? (
                    <>
                      <h4 className="font-semibold mb-2">Recommended Resources:</h4>
                      <div className="space-y-2">
                        {suggestion.resources.map((resource, resIndex) => (
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            key={resIndex}
                            className="block"
                          >
                            <div className="flex items-center gap-3 rounded-md border p-3 hover:bg-muted/50 transition-colors">
                              <Youtube className="h-5 w-5 text-red-600" />
                              <div className="flex-1">
                                <p className="font-medium text-primary">{resource.title}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  YouTube
                                </p>
                              </div>
                              <LinkIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                          </a>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No video resources were found for this skill.
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
