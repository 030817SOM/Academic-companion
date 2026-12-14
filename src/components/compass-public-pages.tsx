import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, Compass as CompassIcon, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import studyHero from "@/assets/compass-study-hero.png";
import { academicApi, AcademicApiError, API_ENDPOINTS} from "@/lib/academic-api";
import { saveAccessToken } from "@/lib/auth-session";

const landingFeatures = [
  { title: "Study", description: "Work through challenging ideas at your own pace.", icon: BookOpen },
  { title: "Plan", description: "Make space for classes, deadlines and rest.", icon: CalendarDays },
  { title: "Move forward", description: "Keep goals and career documents within reach.", icon: FileText },
];

function CompassBrand() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Compass home">
      <span className="flex size-10 items-center justify-center rounded-md bg-sidebar text-sidebar-primary">
        <CompassIcon aria-hidden="true" className="size-5" />
      </span>
      <span className="font-display text-xl text-foreground">Compass</span>
    </Link>
  );
}

function PublicHeader() {
  return (
    <header className="relative z-10 flex h-16 items-center justify-between border-b border-border bg-background px-4 sm:px-6 lg:px-10">
      <CompassBrand />
      <nav aria-label="Account navigation" className="flex items-center gap-1 sm:gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/login">Sign in</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/signup">Create account</Link>
        </Button>
      </nav>
    </header>
  );
}

function FeatureStrip() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="mb-7 max-w-2xl">
        <p className="text-xs font-semibold uppercase text-primary">Navigate the semester</p>
        <h2 className="mt-2 font-display text-3xl text-foreground sm:text-4xl">More clarity for each next step.</h2>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {landingFeatures.map(({ title, description, icon: Icon }) => (
          <div key={title} className="flex min-h-32 items-start gap-4 rounded-md border border-border bg-card p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CompassLandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <main>
        <section className="relative isolate flex min-h-100 items-center overflow-hidden bg-sidebar sm:min-h-110 lg:min-h-130">
          <img
            src={studyHero}
            alt="A student studying at a campus library desk"
            className="absolute inset-0 size-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-sidebar/45" />
          <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <p className="text-xs font-semibold uppercase text-sidebar-primary">For the whole university journey</p>
            <h1 className="mt-4 font-display text-5xl leading-tight text-sidebar-foreground sm:text-6xl lg:text-7xl">Compass</h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-sidebar-foreground/90 sm:text-xl">
              Find your direction through every semester.
            </p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-sidebar-foreground/75 sm:text-base">
              A considered space for study, planning and the next step beyond campus.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/signup">Create your account <ArrowRight aria-hidden="true" /></Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-sidebar-border bg-sidebar/20 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
              >
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>
        <FeatureStrip />
      </main>
    </div>
  );
}

type AccountMode = "login" | "signup";

type AuthResponse = { access_token?: string };

export function AccountAccessPage({ mode }: { mode: AccountMode }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("password_confirmation") ?? "");

    if (isSignup && password !== confirmation) {
      setError("Those passwords do not match.");
      setMessage("");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const endpoint = isSignup ? API_ENDPOINTS.authSignup : API_ENDPOINTS.authLogin;
      const response = await academicApi.post<AuthResponse>(endpoint, { email, password });
      if (!response?.access_token) throw new Error("The account service did not return a session.");
      saveAccessToken(response.access_token);
      queryClient.clear();
      await navigate({ to: "/courses" });
    } catch (requestError) {
      setError(
        requestError instanceof AcademicApiError
          ? requestError.message
          : "Compass could not reach the account service. Try again when it is available.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <CompassBrand />
        </div>
      </header>
      <main className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6">
        <section className="w-full max-w-md">
          <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <CompassIcon aria-hidden="true" className="size-4" />
            Compass home
          </Link>
          <Card className="rounded-md border-border p-6 shadow-none sm:p-8">
            <p className="text-xs font-semibold uppercase text-primary">{isSignup ? "Get started" : "Welcome back"}</p>
            <h1 className="mt-2 font-display text-3xl">{isSignup ? "Create your account" : "Sign in to Compass"}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {isSignup ? "Begin your university workspace." : "Return to your university workspace."}
            </p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <label htmlFor="account-email" className="text-sm font-medium">Email address</label>
                <Input id="account-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <label htmlFor="account-password" className="text-sm font-medium">Password</label>
                <Input
                  id="account-password"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={8}
                  required
                  placeholder={isSignup ? "At least 8 characters" : "Your password"}
                />
              </div>
              {isSignup && (
                <div className="space-y-2">
                  <label htmlFor="password-confirmation" className="text-sm font-medium">Confirm password</label>
                  <Input
                    id="password-confirmation"
                    name="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Enter your password again"
                  />
                </div>
              )}

              {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
              {message && <p role="status" className="rounded-md border border-primary/30 bg-accent px-3 py-2 text-sm text-accent-foreground">{message}</p>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Sending…" : isSignup ? "Create account" : "Sign in"}
                {!busy && <ArrowRight aria-hidden="true" />}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {isSignup ? "Already have an account?" : "New to Compass?"}{" "}
              <Link to={isSignup ? "/login" : "/signup"} className="font-semibold text-primary hover:underline">
                {isSignup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </Card>
        </section>
      </main>
    </div>
  );
}