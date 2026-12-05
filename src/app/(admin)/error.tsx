"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminAreaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto mt-8 max-w-lg">
      <CardHeader>
        <CardTitle>Unable to load administration view</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert tone="error">
          {error.message || "A temporary error occurred while loading administration records."}
        </Alert>
        <Button onClick={reset}>Retry</Button>
      </CardContent>
    </Card>
  );
}
