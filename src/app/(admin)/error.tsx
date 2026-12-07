"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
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
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  return (
    <Card className="mx-auto mt-8 max-w-lg">
      <CardHeader>
        <CardTitle>
          {isBn
            ? "অ্যাডমিনিস্ট্রেশন তথ্য লোড করা যায়নি"
            : "Unable to load administration view"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert tone="error">
          {error.message ||
            (isBn
              ? "অ্যাডমিন রেকর্ড লোড করার সময় সাময়িক ত্রুটি হয়েছে।"
              : "A temporary error occurred while loading administration records.")}
        </Alert>
        <Button onClick={reset}>{isBn ? "আবার চেষ্টা করুন" : "Retry"}</Button>
      </CardContent>
    </Card>
  );
}
