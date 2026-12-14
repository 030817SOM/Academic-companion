import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/assignments")({
  head: () => academicPageHead("Assignments", "Track assignment work and due dates in Academic Companion."),
  component: () => <WorkspacePage view="assignments" />,
});