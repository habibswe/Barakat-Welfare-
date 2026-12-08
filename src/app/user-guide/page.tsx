import type { Metadata } from "next";
import { UserGuideView } from "@/components/features/guide/user-guide-view";

export const metadata: Metadata = {
  title: "User Guide | Barakat Welfare Society",
  description:
    "Step-by-step interactive manual for Members, Admins, and Super Admin of Barakat Welfare Society.",
};

export default function UserGuidePage() {
  return <UserGuideView />;
}
