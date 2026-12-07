import { describe, expect, it } from "vitest";
import {
  getPaginationRange,
  getTotalPages,
  normalizePage,
  slicePage,
} from "@/lib/pagination";
import {
  createDirectMemberSchema,
  updateMemberDetailsSchema,
  updateMemberRoleSchema,
  usernameSchema,
} from "@/lib/validation/member";
import { translateFeedback } from "@/lib/i18n/feedback";
import { formatAuditDetails, translateAuditEntity } from "@/lib/i18n/labels";
import { submitDepositForMemberSchema } from "@/lib/validation/deposit";
import { formatMemberRoleLabel, isAdminRole } from "@/types/domain";

describe("3-tier RBAC helpers", () => {
  it("treats SUPER_ADMIN and ADMIN as admin-portal roles, excluding MEMBER", () => {
    expect(isAdminRole("SUPER_ADMIN")).toBe(true);
    expect(isAdminRole("ADMIN")).toBe(true);
    expect(isAdminRole("MEMBER")).toBe(false);
  });

  it("formats readable role labels", () => {
    expect(formatMemberRoleLabel("SUPER_ADMIN")).toBe("Super Admin");
    expect(formatMemberRoleLabel("ADMIN")).toBe("Administration");
    expect(formatMemberRoleLabel("MEMBER")).toBe("Member");
  });
});

describe("direct member creation & username validation", () => {
  it("normalizes valid usernames and rejects invalid patterns", () => {
    expect(usernameSchema.parse("  Karim_01 ")).toBe("karim_01");
    expect(() => usernameSchema.parse("ab")).toThrow();
    expect(() => usernameSchema.parse("bad user!")).toThrow();
    expect(() => usernameSchema.parse("has@symbol")).toThrow();
  });

  it("accepts 6-character password with optional email", () => {
    const parsed = createDirectMemberSchema.parse({
      username: "member_one",
      password: "secret",
      email: "",
      fullName: "Member One",
      phone: "",
      role: "MEMBER",
      joinedMonth: "2026-12-01",
    });

    expect(parsed.username).toBe("member_one");
    expect(parsed.email).toBe("");
    expect(parsed.role).toBe("MEMBER");
  });

  it("rejects assigning SUPER_ADMIN via updateMemberRoleSchema", () => {
    expect(() =>
      updateMemberRoleSchema.parse({
        memberId: "11111111-1111-4111-8111-111111111111",
        newRole: "SUPER_ADMIN",
      })
    ).toThrow();
  });

  it("validates Super Admin member profile edits requiring username or email", () => {
    const validWithUsername = updateMemberDetailsSchema.parse({
      memberId: "11111111-1111-4111-8111-111111111111",
      fullName: "Mahbubur Rahman",
      username: "mahbub",
      email: "",
      phone: "+8801700000000",
      address: "Sabalia, Tangail Sadar",
    });
    expect(validWithUsername.address).toBe("Sabalia, Tangail Sadar");

    expect(() =>
      updateMemberDetailsSchema.parse({
        memberId: "11111111-1111-4111-8111-111111111111",
        fullName: "No Contact",
        username: "",
        email: "",
      })
    ).toThrow();
  });
});

describe("bilingual feedback translation", () => {
  it("translates toast and server feedback messages to Bangla when locale is bn", () => {
    expect(translateFeedback("Society settings saved.", "bn")).toBe(
      "সোসাইটির সেটিংস সংরক্ষণ করা হয়েছে।"
    );
    expect(translateFeedback("Society settings saved.", "en")).toBe(
      "Society settings saved."
    );
    expect(translateFeedback("Updated details for Karim.", "bn")).toBe(
      "Karim-এর তথ্য সফলভাবে আপডেট হয়েছে।"
    );
  });

  it("validates Super Admin proxy deposit inputs", () => {
    const valid = submitDepositForMemberSchema.parse({
      targetMemberId: "11111111-1111-4111-8111-111111111111",
      amount: "5000.00",
      depositDate: "2026-12-08",
      note: "[Cash] Collected in hand",
    });
    expect(valid.amount).toBe("5000.00");

    expect(() =>
      submitDepositForMemberSchema.parse({
        targetMemberId: "not-a-uuid",
        amount: "5000.00",
        depositDate: "2026-12-08",
      })
    ).toThrow();
  });

  it("formats audit metadata into human-readable Bangla and English without raw UUIDs", () => {
    const metadata = {
      amount: 5000,
      bank_reference: "TNX-MAHBUB-11",
      ledger_entry_id: "010e2460-c5f0-4b5b-a379-ffc478578021",
      allocated_amount: 5000,
      unallocated_credit: 0,
    };

    const bn = formatAuditDetails("DEPOSIT_APPROVED", metadata, "bn");
    expect(bn).toContain("পরিমাণ: ৳৫,০০০");
    expect(bn).toContain("রেফারেন্স: TNX-MAHBUB-11");
    expect(bn).toContain("বরাদ্দ: ৳৫,০০০");
    expect(bn).not.toContain("010e2460");

    const en = formatAuditDetails("DEPOSIT_APPROVED", metadata, "en");
    expect(en).toContain("Amount: ৳5,000");
    expect(en).toContain("Ref: TNX-MAHBUB-11");
    expect(translateAuditEntity("deposits", "bn")).toBe("ডিপোজিট");
  });
});

describe("pagination helpers", () => {
  it("normalizes invalid or negative page numbers to 1", () => {
    expect(normalizePage(undefined)).toBe(1);
    expect(normalizePage("0")).toBe(1);
    expect(normalizePage("-5")).toBe(1);
    expect(normalizePage("abc")).toBe(1);
    expect(normalizePage(["3", "4"])).toBe(3);
  });

  it("computes inclusive Supabase ranges and total pages", () => {
    expect(getTotalPages(0, 25)).toBe(1);
    expect(getTotalPages(51, 25)).toBe(3);
    expect(getPaginationRange(1, 25)).toEqual({ page: 1, from: 0, to: 24 });
    expect(getPaginationRange(3, 25)).toEqual({ page: 3, from: 50, to: 74 });
  });

  it("slices client arrays safely and clamps overflowing pages", () => {
    const items = Array.from({ length: 30 }, (_, i) => i + 1);
    const page2 = slicePage(items, 2, 20);
    expect(page2.page).toBe(2);
    expect(page2.totalPages).toBe(2);
    expect(page2.items).toEqual([21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);

    const overflow = slicePage(items, 99, 20);
    expect(overflow.page).toBe(2);
    expect(overflow.items.length).toBe(10);
  });
});
