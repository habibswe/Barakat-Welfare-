"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateGroupSettingsAction } from "@/actions/members";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldWrapper, Input } from "@/components/ui/input";

export function GroupSettingsForm({
  initialName,
  initialMonthlyAmount,
  currency,
  timezone,
  canEdit,
}: {
  initialName: string;
  initialMonthlyAmount: string;
  currency: string;
  timezone: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [name, setName] = React.useState(initialName);
  const [monthlyAmount, setMonthlyAmount] = React.useState(initialMonthlyAmount);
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
      });
      setFeedback({
        tone: res.ok ? "success" : "error",
        text: res.message,
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Society Configuration</CardTitle>
        <CardDescription>
          Manage Barakat Welfare Society identity and monthly contribution rule.
          Changes are recorded in the audit log.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!canEdit ? (
            <Alert tone="info">
              Read-only mode: Only the Super Admin can modify society settings.
            </Alert>
          ) : null}

          {feedback ? (
            <Alert tone={feedback.tone}>{feedback.text}</Alert>
          ) : null}

          <FieldWrapper id="group-name" label="Society name" required>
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
            label="Monthly contribution (BDT)"
            hint="Default is ৳5,000.00. Applies to newly generated monthly obligations."
            required
          >
            <Input
              id="group-monthly-amount"
              inputMode="decimal"
              value={monthlyAmount}
              onChange={(e) => setMonthlyAmount(e.target.value)}
              disabled={!canEdit}
              required
            />
          </FieldWrapper>

          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper id="group-currency" label="Currency">
              <Input id="group-currency" value={`${currency} (৳)`} disabled />
            </FieldWrapper>
            <FieldWrapper id="group-timezone" label="Timezone">
              <Input id="group-timezone" value={timezone} disabled />
            </FieldWrapper>
          </div>

          {canEdit ? (
            <Button type="submit" isLoading={saving}>
              Save settings
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
