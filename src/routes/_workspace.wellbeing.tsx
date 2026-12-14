import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/wellbeing")({
  head: () => academicPageHead("Wellbeing", "A private space for student wellbeing conversations."),
  component: () => <WorkspacePage view="wellbeing" />,
});