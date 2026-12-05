"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MemberAreaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto mt-8 max-w-lg">
      <CardHeader>
        <CardTitle>Unable to load portal data</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert tone="error">
          {error.message || "A temporary connection error occurred while loading your data."}
        </Alert>
        <Button onClick={reset}>Try again</Button>
      </CardContent>
    </Card>
  );
}
