import { describe, expect, it } from "vitest";
import {
  getPaginationRange,
  getTotalPages,
  normalizePage,
  slicePage,
} from "@/lib/pagination";
import {
  createDirectMemberSchema,
  updateMemberRoleSchema,
  usernameSchema,
} from "@/lib/validation/member";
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
