import { useEffect, useSyncExternalStore } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";

import { getAccessToken, subscribeToAccessToken } from "@/lib/auth-session";

function WorkspaceLayout() {
  const navigate = useNavigate();
  const accessToken = useSyncExternalStore(subscribeToAccessToken, getAccessToken, () => null);

  useEffect(() => {
    if (!accessToken) void navigate({ to: "/login", replace: true });
  }, [accessToken, navigate]);

  if (!accessToken) {
    return (
      <div className="flex min-h-64 items-center justify-center px-4 text-sm text-muted-foreground" role="status">
        Checking your sign-in…
      </div>
    );
  }

  return <Outlet />;
}

export const Route = createFileRoute("/_workspace")({
  component: WorkspaceLayout,
});
