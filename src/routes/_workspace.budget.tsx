import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/budget")({
  head: () => academicPageHead("Budget", "Review student budget entries in a clear, private workspace."),
  component: () => <WorkspacePage view="budget" />,
});