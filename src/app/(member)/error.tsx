"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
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
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  return (
    <Card className="mx-auto mt-8 max-w-lg">
      <CardHeader>
        <CardTitle>
          {isBn ? "পোর্টালের তথ্য লোড করা যায়নি" : "Unable to load portal data"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert tone="error">
          {error.message ||
            (isBn
              ? "তথ্য লোড করার সময় সাময়িক সংযোগ ত্রুটি হয়েছে।"
              : "A temporary connection error occurred while loading your data.")}
        </Alert>
        <Button onClick={reset}>{isBn ? "আবার চেষ্টা করুন" : "Try again"}</Button>
      </CardContent>
    </Card>
  );
}
