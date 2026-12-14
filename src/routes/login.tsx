import { createFileRoute } from "@tanstack/react-router";
import { AccountAccessPage } from "@/components/compass-public-pages";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/login")({
  head: () => academicPageHead("Sign in", "Sign in to your Compass account."),
  component: () => <AccountAccessPage mode="login" />,
});
