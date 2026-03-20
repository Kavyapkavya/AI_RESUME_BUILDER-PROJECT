
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Briefcase, MessageCircle, ArrowRight, CheckCircle, TrendingUp, MessageSquareQuote } from 'lucide-react';
import { CompassIcon } from '@/components/icons';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-slate-950/90 via-background to-background">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center rounded-2xl border border-white/5 bg-background/80 px-6 py-3 shadow-lg shadow-primary/10 backdrop-blur">
          <Link href="/" className="flex items-center gap-2">
            <CompassIcon className="h-8 w-8 text-primary drop-shadow-lg" />
            <h1 className="text-2xl font-bold text-foreground font-headline">AI Resume Builder</h1>
          </Link>
          <div className="flex items-center gap-4">
            <Button variant="outline" asChild className="border-primary/30 bg-background/90 text-primary shadow-sm shadow-primary/20 transition hover:border-primary/60 hover:bg-primary/10">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-gradient-to-r from-primary to-primary/70 shadow-lg shadow-primary/40 transition hover:scale-[1.02] hover:shadow-primary/50">
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative py-20 md:py-24">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.35),_transparent_55%)]" />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-center">
              <div className="text-center max-w-3xl rounded-3xl border border-primary/20 bg-background/70 p-10 shadow-xl shadow-primary/20 backdrop-blur-md">
                <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground font-headline">
                  AI-Resume Builder & Job Matching Portal
                </h2>
                <p className="mt-4 mx-auto text-lg md:text-xl text-muted-foreground">
                  From crafting the perfect, AI-optimized resume to discovering jobs that perfectly match your skills, our portal guides you every step of the way.
                </p>
                <div className="mt-8">
                  <Button size="lg" asChild className="bg-gradient-to-r from-primary to-primary/70 shadow-xl shadow-primary/40 transition hover:scale-[1.02] hover:shadow-primary/50">
                    <Link href="/signup">
                      Get Started Now <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 justify-center text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 backdrop-blur">
                    <CheckCircle className="size-4 text-primary" /> AI Resume Generation
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 backdrop-blur">
                    <CheckCircle className="size-4 text-primary" /> Intelligent Job Matching
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 backdrop-blur">
                    <CheckCircle className="size-4 text-primary" /> Interview Preparation
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative py-20">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_bottom,_rgba(59,130,246,0.25),_transparent_60%)]" />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-3xl font-bold text-center text-foreground font-headline">Features to Propel Your Career</h3>
            <p className="mt-2 text-center text-muted-foreground">Everything you need in your job search, all in one place.</p>
            <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border border-primary/20 bg-background/80 shadow-lg shadow-primary/15 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-primary/30">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <FileText className="h-7 w-7 text-primary" />
                  </div>
                  <CardTitle>AI Resume Builder</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Provide your details and let our AI craft a professional, keyword-optimized resume designed to get past automated screeners.
                  </p>
                </CardContent>
              </Card>
              <Card className="border border-primary/20 bg-background/80 shadow-lg shadow-primary/15 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-primary/30">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Briefcase className="h-7 w-7 text-primary" />
                  </div>
                  <CardTitle>Smart Job Matching</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Upload your resume and instantly see live job postings that are the best fit for your unique skills and experience.
                  </p>
                </CardContent>
              </Card>
              <Card className="border border-primary/20 bg-background/80 shadow-lg shadow-primary/15 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-primary/30">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <MessageCircle className="h-7 w-7 text-primary" />
                  </div>
                  <CardTitle>Mock Interviews</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Build confidence by practicing with our AI interviewer. Get instant feedback and analysis on your answers.
                  </p>
                </CardContent>
              </Card>
               <Card className="border border-primary/20 bg-background/80 shadow-lg shadow-primary/15 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-primary/30">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <TrendingUp className="h-7 w-7 text-primary" />
                  </div>
                  <CardTitle>Upskilling Suggestions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Let our AI analyze your resume to recommend the most impactful skills you should learn next for career growth.
                  </p>
                </CardContent>
              </Card>
               <Card className="border border-primary/20 bg-background/80 shadow-lg shadow-primary/15 transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-primary/30">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <MessageSquareQuote className="h-7 w-7 text-primary" />
                  </div>
                  <CardTitle>Resume Feedback</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Get instant, constructive feedback on your resume's strengths, weaknesses, and areas for improvement.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-16 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 py-8 text-gray-400">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm">
          <p className="tracking-wide text-gray-300">&copy; {new Date().getFullYear()} AI Resume Builder. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
