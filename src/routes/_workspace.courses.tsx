import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/workspace-page";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/_workspace/courses")({
  head: () => academicPageHead("Courses", "Organize university courses and course details in Academic Companion."),
  component: () => <WorkspacePage view="courses" />,
});