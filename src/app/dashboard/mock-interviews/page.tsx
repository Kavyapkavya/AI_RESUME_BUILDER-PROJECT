'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send, Bot, User, BrainCircuit, FlagOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { simulateTechnicalInterview } from '@/ai/flows/simulate-technical-interview';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { loadPdfJs } from '@/lib/pdfLoader'; // ✅ fixed import

type Message = {
  role: 'user' | 'bot' | 'analysis' | 'summary';
  content: string;
  score?: number;
};

type InterviewType = 'Technical' | 'Non-technical';

const questionCounts: Record<InterviewType, number> = {
  Technical: 30,
  'Non-technical': 20,
};

export default function MockInterviewsPage() {
  const [role, setRole] = useState('');
  const [interviewType, setInterviewType] = useState<InterviewType | ''>('');
  const [userResume, setUserResume] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [pdfjsLib, setPdfjsLib] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentResponse, setCurrentResponse] = useState('');
  const [questionCount, setQuestionCount] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(30);
  const [isLoading, setIsLoading] = useState(false);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewFinished, setInterviewFinished] = useState(false);
  const { toast } = useToast();
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  // ✅ Load PDF.js safely (no canvas dependency)
  useEffect(() => {
    (async () => {
      const pdfjs = await loadPdfJs();
      if (pdfjs) {
        setPdfjsLib(pdfjs);
        console.log('✅ PDF.js loaded successfully in MockInterviews');
      } else {
        toast({
          title: 'PDF Engine Error',
          description: 'Failed to initialize PDF.js. Please reload the page.',
          variant: 'destructive',
        });
      }
    })();
  }, [toast]);

  // Auto-scroll chat
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 🧾 Handle PDF Upload
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || file.type !== 'application/pdf') {
      toast({
        title: 'Invalid File',
        description: 'Please upload a PDF file.',
        variant: 'destructive',
      });
      return;
    }

    setResumeFile(file);
    setIsLoading(true);

    try {
      if (!pdfjsLib) throw new Error('PDF.js not ready yet.');

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        fullText += textContent.items.map((item: any) => item.str || '').join(' ');
      }

      setUserResume(fullText);
      toast({
        title: 'Resume Parsed',
        description: 'Your resume has been successfully read.',
      });
    } catch (error) {
      console.error('Error parsing PDF:', error);
      toast({
        title: 'Error',
        description: 'Failed to parse the resume PDF.',
        variant: 'destructive',
      });
      setResumeFile(null);
      setUserResume('');
    } finally {
      setIsLoading(false);
    }
  };

  // 🚀 Start Interview
  const startInterview = () => {
    if (!role.trim() || !userResume.trim() || !interviewType) {
      toast({
        title: 'Missing Information',
        description: 'Please provide the role, interview type, and upload your resume.',
        variant: 'destructive',
      });
      return;
    }
    const questions = questionCounts[interviewType];
    setTotalQuestions(questions);
    setInterviewStarted(true);
    setInterviewFinished(false);
    setQuestionCount(1);
    setMessages([
      {
        role: 'bot',
        content: `Hello! I will be your interviewer today. I will ask you ${questions} questions for the ${interviewType} interview for the role of '${role}'. Let's start with the first one: Can you please introduce yourself?`,
      },
    ]);
  };

  // 🔄 Reset Interview
  const resetInterview = () => {
    setInterviewStarted(false);
    setInterviewFinished(false);
    setMessages([]);
    setQuestionCount(0);
    setResumeFile(null);
    setUserResume('');
  };

  // 💬 Handle User Response
  const handleSendMessage = async () => {
    if (!currentResponse.trim() || interviewFinished || !interviewType) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: currentResponse }];
    setMessages(newMessages);
    const userResponse = currentResponse;
    setCurrentResponse('');
    setIsLoading(true);

    try {
      const lastBotMessage = messages.slice().reverse().find((m) => m.role === 'bot');
      const result = await simulateTechnicalInterview({
        role,
        interviewType,
        userResume,
        interviewQuestion: lastBotMessage?.content || 'Tell me about yourself.',
        userResponse: userResponse,
        questionNumber: questionCount,
      });

      if (questionCount < totalQuestions) {
        setMessages((prev) => [
          ...prev,
          { role: 'analysis', content: result.analysis, score: result.score },
          { role: 'bot', content: result.nextQuestion },
        ]);
        setQuestionCount((prev) => prev + 1);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'analysis', content: result.analysis, score: result.score },
          { role: 'summary', content: result.nextQuestion },
        ]);
        setInterviewFinished(true);
      }
    } catch (error) {
      console.error('Error during interview simulation:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
      setMessages(newMessages);
    } finally {
      setIsLoading(false);
    }
  };

  // 🧠 UI Layout
  if (!interviewStarted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Mock Interview Setup</CardTitle>
          <CardDescription>
            Configure your practice session. Provide the role, interview type, and upload your resume to begin.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="role">Role</Label>
              <Input
                id="role"
                placeholder="e.g., Software Engineer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="interview-type">Interview Type</Label>
              <Select
                value={interviewType}
                onValueChange={(value: InterviewType) => setInterviewType(value)}
              >
                <SelectTrigger id="interview-type">
                  <SelectValue placeholder="Select a type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Technical">Technical</SelectItem>
                  <SelectItem value="Non-technical">Non-technical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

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
                <p className="text-sm text-muted-foreground">Selected: {resumeFile.name}</p>
              )}
            </div>
          </div>

          <Button
            onClick={startInterview}
            disabled={isLoading || !role || !userResume || !interviewType}
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <BrainCircuit className="mr-2 h-4 w-4" />
            )}
            Start Interview
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[calc(100vh-10rem)] flex flex-col">
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Mock Interview: {role}</CardTitle>
          <CardDescription>
            {interviewFinished
              ? 'Interview Complete.'
              : `Question ${questionCount} of ${totalQuestions}. Respond below.`}
          </CardDescription>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <FlagOff className="mr-2 h-4 w-4" /> End Interview
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will end your current interview session.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setInterviewFinished(true);
                  setMessages((prev) => [
                    ...prev,
                    { role: 'summary', content: 'Interview ended early by user.' },
                  ]);
                }}
              >
                End Interview
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardHeader>

      {/* 💬 Chat Content */}
      <CardContent className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-4">
          <div className="space-y-6">
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  'flex items-start gap-3',
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {message.role === 'bot' && (
                  <Avatar>
                    <AvatarFallback>
                      <Bot className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
                {message.role === 'summary' && (
                  <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 w-full">
                    <CardHeader className="p-3">
                      <CardTitle className="text-sm font-semibold text-green-800 dark:text-green-300">
                        Interview Complete
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 text-sm text-green-700 dark:text-green-400">
                      {message.content}
                    </CardContent>
                  </Card>
                )}
                {message.role === 'analysis' && (
                  <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 w-full">
                    <CardHeader className="p-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                          AI Analysis
                        </CardTitle>
                        <Badge
                          variant={
                            message.score && message.score > 0.7 ? 'default' : 'secondary'
                          }
                          className="bg-primary/10 text-primary dark:bg-primary/20"
                        >
                          Score: {((message.score || 0) * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 text-sm text-blue-700 dark:text-blue-400">
                      {message.content}
                    </CardContent>
                  </Card>
                )}
                {message.role !== 'analysis' && message.role !== 'summary' && (
                  <div
                    className={cn(
                      'p-3 rounded-lg max-w-2xl',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                )}
                {message.role === 'user' && (
                  <Avatar>
                    <AvatarFallback>
                      <User className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start gap-3 justify-start">
                <Avatar>
                  <AvatarFallback>
                    <Bot className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="p-3 rounded-lg bg-muted">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>
        </ScrollArea>
      </CardContent>

      {/* Input Area */}
      <div className="p-4 border-t bg-background">
        {interviewFinished ? (
          <div className="flex gap-4">
            <Button onClick={startInterview}>Start New Interview</Button>
            <Button variant="secondary" onClick={resetInterview}>
              Back to Setup
            </Button>
          </div>
        ) : (
          <div className="relative">
            <Textarea
              placeholder="Type your response..."
              value={currentResponse}
              onChange={(e) => setCurrentResponse(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              rows={2}
              className="pr-20"
              disabled={isLoading || interviewFinished}
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-16"
              onClick={handleSendMessage}
              disabled={isLoading || !currentResponse.trim() || interviewFinished}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
