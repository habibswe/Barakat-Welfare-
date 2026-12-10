import * as React from "react";

const AVATAR_PALETTE = [
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
] as const;

export function getMemberInitials(name: string): string {
  const cleaned = name
    .replace(/^(Md\.?|Mst\.?|Mr\.?|Mrs\.?|Dr\.?)\s+/i, "")
    .trim();
  const source = cleaned || name.trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BW";
  if (parts.length === 1) {
    return (parts[0]?.slice(0, 2) ?? "BW").toUpperCase();
  }
  const first = parts[0]?.[0] ?? "B";
  const second = parts[1]?.[0] ?? "W";
  return `${first}${second}`.toUpperCase();
}

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function MemberAvatar({
  name,
  seed,
  sizeClass = "h-10 w-10 text-[13px]",
  solidBrand = false,
  className = "",
}: {
  name: string;
  seed?: string;
  sizeClass?: string;
  solidBrand?: boolean;
  className?: string;
}) {
  const initials = getMemberInitials(name);
  const idx = hashSeed(seed ?? name) % AVATAR_PALETTE.length;
  const colorClass = solidBrand
    ? "bg-[#2E2A85] text-white dark:bg-[#4F46E5]"
    : AVATAR_PALETTE[idx] ?? AVATAR_PALETTE[0];

  return (
    <div
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-bold ${sizeClass} ${colorClass} ${className}`}
    >
      {initials}
    </div>
  );
}
