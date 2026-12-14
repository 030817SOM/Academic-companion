import { createFileRoute } from "@tanstack/react-router";
import { CompassLandingPage } from "@/components/compass-public-pages";
import { academicPageHead } from "@/lib/academic-metadata";

export const Route = createFileRoute("/")({
  head: () => academicPageHead("Home", "Find your direction through every semester with Compass."),
  component: CompassLandingPage,
});
