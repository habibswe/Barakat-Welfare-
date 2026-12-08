"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateGroupSettingsAction } from "@/actions/members";
import { usePreferences } from "@/components/providers/preferences-provider";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AmountInput, FieldWrapper, Input } from "@/components/ui/input";
import { translateFeedback } from "@/lib/i18n/feedback";

export function GroupSettingsForm({
  initialName,
  initialMonthlyAmount,
  initialMonthlyDueDay = 20,
  currency,
  timezone,
  canEdit,
}: {
  initialName: string;
  initialMonthlyAmount: string;
  initialMonthlyDueDay?: number;
  currency: string;
  timezone: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const { lang } = usePreferences();
  const isBn = lang === "bn";

  const [name, setName] = React.useState(initialName);
  const [monthlyAmount, setMonthlyAmount] = React.useState(initialMonthlyAmount);
  const [monthlyDueDay, setMonthlyDueDay] = React.useState(String(initialMonthlyDueDay));
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setFeedback(null);
    setSaving(true);
    try {
      const res = await updateGroupSettingsAction({
        name,
        monthlyContributionAmount: monthlyAmount,
        monthlyDueDay: Number(monthlyDueDay),
      });
      setFeedback({
        tone: res.ok ? "success" : "error",
        text: translateFeedback(res.message, lang),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isBn ? "সোসাইটির কনফিগারেশন" : "Society Configuration"}
        </CardTitle>
        <CardDescription>
          {isBn
            ? "বারাকাত ওয়েলফেয়ার সোসাইটির নাম, মাসিক চাঁদা এবং জমার শেষ তারিখ নির্ধারণ করুন। পরিবর্তনগুলো অডিট লগে সংরক্ষিত হয়।"
            : "Manage Barakat Welfare Society identity and monthly contribution rule. Changes are recorded in the audit log."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!canEdit ? (
            <Alert tone="info">
              {isBn
                ? "শুধুমাত্র দেখার অনুমতি: শুধুমাত্র সুপার অ্যাডমিন সোসাইটির সেটিংস পরিবর্তন করতে পারবেন।"
                : "Read-only mode: Only the Super Admin can modify society settings."}
            </Alert>
          ) : null}

          {feedback ? (
            <Alert tone={feedback.tone}>{feedback.text}</Alert>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <FieldWrapper
              id="group-name"
              label={isBn ? "সোসাইটির নাম" : "Society name"}
              required
            >
              <Input
                id="group-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canEdit}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="group-monthly-amount"
              label={isBn ? "মাসিক চাঁদা (টাকা)" : "Monthly contribution (BDT)"}
              hint={
                isBn
                  ? "ডিফল্ট ৳৫,০০০.০০। নতুন মাসের জন্য প্রযোজ্য হবে।"
                  : "Default is ৳5,000.00. Applies to newly generated monthly obligations."
              }
              required
            >
              <AmountInput
                id="group-monthly-amount"
                value={monthlyAmount}
                onValueChange={setMonthlyAmount}
                disabled={!canEdit}
                required
              />
            </FieldWrapper>

            <FieldWrapper
              id="group-due-day"
              label={
                isBn ? "মাসিক চাঁদা জমার শেষ দিন" : "Monthly deposit due day"
              }
              hint={
                isBn
                  ? "নীতিমালা ৪ নং ধারা অনুযায়ী প্রতি মাসের ২০ তারিখ।"
                  : "Per constitution Article 4, default is the 20th of each month."
              }
              required
            >
              <Input
                id="group-due-day"
                type="number"
                min={1}
                max={28}
                value={monthlyDueDay}
                onChange={(e) => setMonthlyDueDay(e.target.value)}
                disabled={!canEdit}
                required
              />
            </FieldWrapper>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper
              id="group-currency"
              label={isBn ? "মুদ্রা (Currency)" : "Currency"}
            >
              <Input id="group-currency" value={`${currency} (৳)`} disabled />
            </FieldWrapper>
            <FieldWrapper
              id="group-timezone"
              label={isBn ? "টাইমজোন" : "Timezone"}
            >
              <Input id="group-timezone" value={timezone} disabled />
            </FieldWrapper>
          </div>

          {canEdit ? (
            <div className="flex justify-end">
              <Button
                type="submit"
                pill
                className="w-full sm:w-auto"
                isLoading={saving}
              >
                {isBn ? "সেটিংস সেভ করুন" : "Save settings"}
              </Button>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
