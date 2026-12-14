import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Bot,
  CalendarDays,
  FileText,
  Goal,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Search,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearAccessToken } from "@/lib/auth-session";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/tutor", label: "AI tutor", icon: Bot },
  { to: "/materials", label: "Materials", icon: BookOpen },
  { to: "/planner", label: "Planner", icon: CalendarDays },
  { to: "/assignments", label: "Assignments", icon: FileText },
  { to: "/budget", label: "Budget", icon: Wallet },
  { to: "/goals", label: "Goals", icon: Goal },
  { to: "/wellbeing", label: "Wellbeing", icon: HeartHandshake },
  { to: "/career-docs", label: "Career docs", icon: FileText },
] as const;

type NavigationPath = (typeof navigation)[number]["to"];

function NavigationLinks({
  pathname,
  filter,
  onNavigate,
  mobile = false,
}: {
  pathname: string;
  filter: string;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const visibleItems = navigation.filter((item) => item.label.toLowerCase().includes(filter.toLowerCase()));

  if (!visibleItems.length) {
    return <p className="px-3 py-5 text-sm text-sidebar-foreground/65">No sections found.</p>;
  }

  return (
    <div className={cn("flex", mobile ? "min-w-max gap-1" : "flex-col gap-1")}>
      {visibleItems.map((item) => {
        const selected = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
        const Icon = item.icon;

        return (
          <Link
            key={item.to}
            to={item.to as NavigationPath}
            aria-current={selected ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              mobile && "min-w-16 flex-col gap-1 px-2 py-2 text-[11px]",
              selected
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
            )}
          >
            <Icon aria-hidden="true" className={cn("size-4 shrink-0", mobile && "size-4.5")} />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function AcademicShell({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState("");
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = () => {
    clearAccessToken();
    queryClient.clear();            
    void navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <aside className="workspace-sidebar hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <Link to="/" className="flex items-center gap-3 px-5 py-6" aria-label="Academic Companion overview">
          <span className="flex size-10 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap aria-hidden="true" className="size-5" />
          </span>
          <span className="font-display text-lg leading-tight text-sidebar-foreground">Compass</span>
        </Link>

        <div className="px-4 pb-5">
          <label className="sr-only" htmlFor="section-search">Search sections</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sidebar-foreground/55" />
            <Input
              id="section-search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Find a section"
              className="h-10 border-sidebar-border bg-sidebar-accent/60 pl-9 text-sidebar-foreground placeholder:text-sidebar-foreground/50 focus-visible:ring-sidebar-ring"
            />
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 pb-6">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase text-sidebar-foreground/50">Workspace</p>
          <NavigationLinks pathname={pathname} filter={filter} />
        </nav>

        <div className="border-t border-sidebar-border px-5 py-4 text-xs text-sidebar-foreground/55">
          Compass
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 lg:hidden" aria-label="Academic Companion overview">
            <span className="flex size-9 items-center justify-center rounded-md bg-sidebar text-sidebar-foreground">
              <GraduationCap aria-hidden="true" className="size-5" />
            </span>
            <span className="font-display text-base">Compass</span>
          </Link>
          <p className="hidden text-sm font-medium text-muted-foreground lg:block">A focused space for your studies</p>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            <span className="text-xs text-muted-foreground">Workspace</span>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Search sections" title="Search sections" onClick={() => document.getElementById("mobile-section-search")?.focus()}>
            <Search aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </header>

        <div className="border-b border-border bg-background px-4 py-3 lg:hidden">
          <label className="sr-only" htmlFor="mobile-section-search">Search sections</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="mobile-section-search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Find a section"
              className="h-10 pl-9"
            />
          </div>
        </div>

        <main id="main-content" className="min-w-0 flex-1 pb-24 lg:pb-0">
          {children}
        </main>

        <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 overflow-x-auto border-t border-sidebar-border bg-sidebar px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 lg:hidden">
          <NavigationLinks pathname={pathname} filter={filter} mobile />
        </nav>
      </div>
    </div>
  );
}