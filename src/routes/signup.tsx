import { createFileRoute } from "@tanstack/react-router";
import { AccountAccessPage } from "@/components/compass-public-pages";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/signup")({
  head: () => academicPageHead("Create an account", "Create a Compass account for your university workspace."),
  component: () => <AccountAccessPage mode="signup" />,
});
