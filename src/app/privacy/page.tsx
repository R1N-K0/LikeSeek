import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/PrivacyPolicyView";

export const metadata: Metadata = {
  title: "Privacy Policy — LikeSeek",
  description: "How LikeSeek accesses, stores, and deletes your YouTube liked video metadata.",
};

export default function PrivacyPage() {
  return <PrivacyPolicyView />;
}
