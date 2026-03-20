'use client';

import { LoginForm } from '@/components/auth/login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CompassIcon } from '@/components/icons';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LoginPage() {
  const { user, loading, logout } = useAuth();

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center space-y-2 text-center">
          <Link href="/" className="flex items-center gap-2">
            <CompassIcon className="h-10 w-10 text-primary" />
            <h1 className="text-3xl font-bold text-foreground font-headline">AI Resume Builder</h1>
          </Link>
          <p className="text-muted-foreground">Sign in to your account</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              {user ? 'You are already signed in.' : 'Enter your credentials to access your account.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {user ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  You are currently signed in as <span className="font-semibold">{user.email}</span>.
                </p>
                <div className="flex gap-2">
                  <Button asChild className="flex-1">
                    <Link href="/dashboard">Go to Dashboard</Link>
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={logout}>
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <LoginForm />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

