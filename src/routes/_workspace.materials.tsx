import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/materials")({
  head: () => academicPageHead("Learning Materials", "Organize course notes, guides and past papers in Academic Companion."),
  component: () => <WorkspacePage view="materials" />,
});