import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/tutor")({
  head: () => academicPageHead("AI Tutor", "A focused study conversation space in Academic Companion."),
  component: () => <WorkspacePage view="tutor" />,
});