import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/goals")({
  head: () => academicPageHead("Goals", "Set and track personal academic goals in Academic Companion."),
  component: () => <WorkspacePage view="goals" />,
});