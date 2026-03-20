'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { MessageSquareQuote, TrendingUp, Briefcase, FileText, MessageCircle } from 'lucide-react';

export default function DashboardPage() {
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to AI Resume Builder!</CardTitle>
          <CardDescription>Your personalized dashboard is ready. Here are some quick actions to get you started.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Resume Builder</CardTitle>
              <CardDescription>Create a new resume or manage existing ones.</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild>
                <Link href="/dashboard/resume-builder">Go to Builder</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Job Recommender</CardTitle>
              <CardDescription>Find jobs that match your profile.</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild>
                <Link href="/dashboard/job-recommender">Find Jobs</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Mock Interview</CardTitle>
              <CardDescription>Practice your interview skills with an AI.</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild>
                <Link href="/dashboard/mock-interviews">Start Practice</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Upskilling Suggestions</CardTitle>
              <CardDescription>Get AI-driven advice on what to learn next.</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild>
                <Link href="/dashboard/upskilling-suggestions">Get Advice</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Resume Feedback</CardTitle>
              <CardDescription>Get instant AI feedback on your resume.</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild>
                <Link href="/dashboard/resume-feedback">Get Feedback</Link>
              </Button>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
