import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/planner")({
  head: () => academicPageHead("Study Planner", "Plan study sessions and review important academic dates."),
  component: () => <WorkspacePage view="planner" />,
});