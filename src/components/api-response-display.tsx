'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ApiResponseDisplayProps {
  data: any;
}

export function ApiResponseDisplay({ data }: ApiResponseDisplayProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>API Response</CardTitle>
        <CardDescription>
          This is the raw JSON data returned from the job matching flow for debugging purposes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] w-full rounded-md border bg-muted p-4">
          <pre className="text-sm">
            <code>{JSON.stringify(data, null, 2)}</code>
          </pre>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
