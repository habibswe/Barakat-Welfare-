import { getDhakaToday, isPastDeadline } from "./dates";
import { subtractPoisha } from "./money";

export type ContributionStatus = "PAID" | "PARTIAL" | "PENDING" | "OVERDUE";

export interface DeriveContributionStatusInput {
  expectedPoisha: number;
  approvedAllocatedPoisha: number;
  dueIsoDate: string;
  todayDhakaIsoDate?: string;
}

/**
 * Derives contribution status strictly from approved allocations and Asia/Dhaka deadline:
 * - PAID: approved allocated >= expected (e.g. >= ৳5,000)
 * - OVERDUE: approved allocated < expected and deadline has passed
 * - PARTIAL: approved allocated > 0 and < expected (deadline not passed)
 * - PENDING: no approved allocation and deadline has not passed
 */
export function deriveContributionStatus({
  expectedPoisha,
  approvedAllocatedPoisha,
  dueIsoDate,
  todayDhakaIsoDate = getDhakaToday().isoDate,
}: DeriveContributionStatusInput): ContributionStatus {
  if (approvedAllocatedPoisha >= expectedPoisha) {
    return "PAID";
  }

  if (isPastDeadline(dueIsoDate, todayDhakaIsoDate)) {
    return "OVERDUE";
  }

  if (approvedAllocatedPoisha > 0) {
    return "PARTIAL";
  }

  return "PENDING";
}

export function calculateRemainingPoisha(
  expectedPoisha: number,
  approvedAllocatedPoisha: number
): number {
  const diff = subtractPoisha(expectedPoisha, approvedAllocatedPoisha);
  return diff > 0 ? diff : 0;
}
