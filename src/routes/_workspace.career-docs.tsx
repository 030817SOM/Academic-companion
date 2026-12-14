import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/career-docs")({
  head: () => academicPageHead("Career Documents", "Create and organize career documents in Academic Companion."),
  component: () => <WorkspacePage view="careerDocs" />,
});