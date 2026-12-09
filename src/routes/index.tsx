import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/")({
  head: () => academicPageHead("Overview", "A focused academic workspace for courses, study sessions, materials and goals."),
  component: () => <WorkspacePage view="overview" />,
});
