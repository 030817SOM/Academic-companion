import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  FileText,
  HeartHandshake,
  LoaderCircle,
  Plus,
  RefreshCw,
  Send,
  Upload,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { academicApi, API_ENDPOINTS, conversationMessagesUrl } from "@/lib/academic-api";
import { getAccessToken } from "@/lib/auth-session";

type FormField = {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "datetime-local" | "textarea";
  required?: boolean;
  min?: string;
};

type ManagedView = "courses" | "materials" | "planner" | "assignments" | "budget" | "goals" | "wellbeing" | "careerDocs";
type WorkspaceView = "overview" | "tutor" | ManagedView;

type PageConfig = {
  title: string;
  description: string;
  endpoint: string;
  recordTitle: string;
  emptyTitle: string;
  emptyDescription: string;
  actionLabel: string;
  icon: LucideIcon;
  fields: FormField[];
  listable: boolean;
};

type TutorMessage = { id: string; role: "student" | "tutor"; text: string };
type Conversation = { id: string; title: string; created_at?: string };
type ConversationMessageResponse = {
  id?: string | number;
  role?: string;
  content?: string;
  text?: string;
  message?: string;
};

const pages: Record<ManagedView, PageConfig> = {
  courses: {
    title: "Courses",
    description: "Keep the courses that shape your semester in one place.",
    endpoint: API_ENDPOINTS.courses,
    recordTitle: "Your courses",
    emptyTitle: "No courses have been loaded",
    emptyDescription: "Connect your account or add a course to start building your academic workspace.",
    actionLabel: "Add a course",
    icon: BookOpen,
    fields: [
      { name: "title", label: "Course name", type: "text", required: true },
      { name: "course_code", label: "Course code", type: "text" },
    ],
    listable: true,
  },
  materials: {
    title: "Learning materials",
    description: "Your notes, course guides and past papers, together in one library.",
    endpoint: API_ENDPOINTS.materials,
    recordTitle: "Your materials",
    emptyTitle: "Your library is clear",
    emptyDescription: "Upload a course document to add it to your workspace.",
    actionLabel: "Upload material",
    icon: BookOpen,
    fields: [],
    listable: true,
  },
  planner: {
    title: "Study planner",
    description: "Keep study time and important dates easy to see.",
    endpoint: API_ENDPOINTS.studyPlans,
    recordTitle: "Study sessions",
    emptyTitle: "Nothing is planned yet",
    emptyDescription: "Add a study session to give your week a starting point.",
    actionLabel: "Plan a session",
    icon: CalendarDays,
    fields: [
      { name: "title", label: "Session title", type: "text", required: true },
      { name: "start_at", label: "Start time", type: "datetime-local", required: true },
      { name: "duration_minutes", label: "Duration in minutes", type: "number", min: "1" },
    ],
    listable: true,
  },
  assignments: {
    title: "Assignments",
    description: "Keep assignment work and due dates together.",
    endpoint: API_ENDPOINTS.assignments,
    recordTitle: "Assignments",
    emptyTitle: "No assignments have been loaded",
    emptyDescription: "Add an assignment or connect your account to see existing work.",
    actionLabel: "Add assignment",
    icon: FileText,
    fields: [
      { name: "title", label: "Assignment name", type: "text", required: true },
      { name: "due_date", label: "Due date", type: "date" },
    ],
    listable: true,
  },
  budget: {
    title: "Budget",
    description: "Bring your student budget and spending into view.",
    endpoint: API_ENDPOINTS.budgets,
    recordTitle: "Budget entries",
    emptyTitle: "No budget entries have been loaded",
    emptyDescription: "Connect your account or add an entry when you are ready.",
    actionLabel: "Add an entry",
    icon: Wallet,
    fields: [
      { name: "title", label: "Entry name", type: "text", required: true },
      { name: "amount", label: "Amount", type: "number", min: "0.01", required: true },
      { name: "category", label: "Category", type: "text" },
    ],
    listable: true,
  },
  goals: {
    title: "Goals",
    description: "Make room for the milestones that matter to you.",
    endpoint: API_ENDPOINTS.goals,
    recordTitle: "Your goals",
    emptyTitle: "Your goals will appear here",
    emptyDescription: "Add a goal to give your next milestone a home.",
    actionLabel: "Set a goal",
    icon: Check,
    fields: [
      { name: "title", label: "Goal", type: "text", required: true },
      { name: "target_date", label: "Target date", type: "date" },
    ],
    listable: true,
  },
  wellbeing: {
    title: "Wellbeing",
    description: "A private place to pause and find support.",
    endpoint: API_ENDPOINTS.wellbeing,
    recordTitle: "Support",
    emptyTitle: "A little space to check in",
    emptyDescription: "Start a private conversation when you are ready.",
    actionLabel: "Start a conversation",
    icon: HeartHandshake,
    fields: [{ name: "message", label: "What is on your mind?", type: "textarea", required: true }],
    listable: false,
  },
  careerDocs: {
    title: "Career documents",
    description: "Keep your career documents ready for the next opportunity.",
    endpoint: API_ENDPOINTS.documents,
    recordTitle: "Your documents",
    emptyTitle: "No career documents have been loaded",
    emptyDescription: "Create a blank document or connect your account to see saved work.",
    actionLabel: "Create a document",
    icon: FileText,
    fields: [
      { name: "title", label: "Document name", type: "text", required: true },
      { name: "organization", label: "Organization", type: "text" },
      { name: "role", label: "Role", type: "text" },
    ],
    listable: true,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function recordsFromResponse(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (isRecord(payload) && Array.isArray(payload["items"])) return payload["items"];
  return [];
}

function firstString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

function displayTitle(item: unknown) {
  if (typeof item === "string" && item.trim()) return item;
  if (isRecord(item)) {
    return firstString(item, ["title", "name", "course_name", "course_code", "file_name", "subject"]) ?? "Saved item";
  }
  return "Saved item";
}

const DETAIL_KEYS = [
  "status",
  "due_datetime",
  "due_date",
  "start_at",
  "target_date",
  "category",
  "amount",
  "course_code",
  "target_company",
  "doc_type",
];

function formatDetail(value: string) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }
  return value;
}

function displayDetail(item: unknown) {
  if (!isRecord(item)) return undefined;
  const parts: string[] = [];
  for (const key of DETAIL_KEYS) {
    const value = firstString(item, [key]);
    if (value) parts.push(formatDetail(value));
    if (parts.length === 2) break;
  }
  return parts.length ? parts.join(" · ") : undefined;
}

function responseText(value: unknown) {
  if (!isRecord(value)) return typeof value === "string" ? value : "";
  return firstString(value, ["answer", "response", "reply", "message"]) ?? "";
}

function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="mb-2 text-xs font-semibold uppercase text-primary">{eyebrow}</p>
        <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">{description}</p>
      </div>
      {children}
    </div>
  );
}

function OverviewPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeading eyebrow="Academic Companion" title="Your study space" description="A clearer view of your courses, work and study time." />
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <div className="rounded-md border border-border bg-card p-6 sm:p-8">
          <div className="flex size-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <BookOpen aria-hidden="true" className="size-5" />
          </div>
          <h2 className="mt-5 font-display text-2xl">Start with your courses</h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Your account has no academic records loaded yet. Add a course or connect your account to begin.
          </p>
          <Button asChild className="mt-5">
            <Link to="/courses">Open courses <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>
        <div className="flex flex-col justify-between rounded-md bg-sidebar p-6 text-sidebar-foreground sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase text-sidebar-primary">Your workspace</p>
            <h2 className="mt-3 font-display text-2xl">Ready when you are.</h2>
            <p className="mt-2 text-sm leading-6 text-sidebar-foreground/75">
              Courses, deadlines and study sessions will appear here when your account is connected.
            </p>
          </div>
        </div>
      </section>
      <section aria-labelledby="quick-actions-title" className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Continue</p>
          <h2 id="quick-actions-title" className="mt-1 font-display text-2xl">Choose where to begin</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction to="/tutor" title="Ask the tutor" detail="Open a study conversation" icon={BookOpen} />
          <QuickAction to="/materials" title="Learning materials" detail="Open your document library" icon={ArrowDownToLine} />
          <QuickAction to="/planner" title="Plan your week" detail="Open the study planner" icon={CalendarDays} />
          <QuickAction to="/career-docs" title="Career documents" detail="Open your document workspace" icon={FileText} />
        </div>
      </section>
    </div>
  );
}

function QuickAction({
  to,
  title,
  detail,
  icon: Icon,
}: {
  to: "/tutor" | "/materials" | "/planner" | "/career-docs";
  title: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <Link to={to} className="group flex min-h-24 items-center gap-4 rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/40">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">{title}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{detail}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-md border border-dashed border-border bg-card px-5 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-md bg-accent text-accent-foreground">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h2 className="mt-4 font-display text-xl">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}

function FormFieldControl({ field }: { field: FormField }) {
  const commonProps = {
    id: field.name,
    name: field.name,
    required: field.required,
    placeholder: field.label,
  };
  return (
    <div className="space-y-2">
      <label htmlFor={field.name} className="text-sm font-medium">{field.label}</label>
      {field.type === "textarea" ? (
        <Textarea {...commonProps} rows={4} />
      ) : (
        <Input {...commonProps} type={field.type} min={field.min} />
      )}
    </div>
  );
}

function extractErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Your request could not be completed. Check the connection and try again.";
}

function ManagedWorkspace({ view, config }: { view: ManagedView; config: PageConfig }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [supportReply, setSupportReply] = useState("");
  const uploadInput = useRef<HTMLInputElement>(null);

  const listQuery = useQuery({
    queryKey: ["workspace", view],
    queryFn: async () => recordsFromResponse(await academicApi.get<unknown>(config.endpoint)),
    enabled: config.listable,
    retry: false,
  });
  const items = listQuery.data ?? [];
  const loaded = listQuery.isSuccess;
  const busy = saving || listQuery.isFetching;
  const error = actionError || (listQuery.error ? extractErrorMessage(listQuery.error) : "");

  const loadItems = () => {
    if (!config.listable) return;
    setActionError("");
    setNotice("");
    void listQuery.refetch();
  };

  const submitEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values: Record<string, FormDataEntryValue> = Object.fromEntries(new FormData(form).entries());
    for (const field of config.fields) {
      const raw = values[field.name];
      if (field.type === "datetime-local" && typeof raw === "string" && raw) {
        const parsed = new Date(raw);
        if (!Number.isNaN(parsed.getTime())) values[field.name] = parsed.toISOString();
      }
    }
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      const result = await academicApi.post<unknown>(config.endpoint, values);
      if (view === "wellbeing") {
        setSupportReply(responseText(result) || "Your message was received.");
        setDialogOpen(false);
        form.reset();
      } else {
        setDialogOpen(false);
        form.reset();
        if (config.listable) await listQuery.refetch();
        setNotice("Saved to your workspace.");
      }
    } catch (requestError) {
      setActionError(extractErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const uploadDocument = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append("file", file);
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      await academicApi.upload<unknown>(config.endpoint, data);
      await listQuery.refetch();
      setNotice("Your file was sent to the workspace.");
    } catch (requestError) {
      setActionError(extractErrorMessage(requestError));
    } finally {
      setSaving(false);
      input.value = "";
    }
  };

  const openForm = () => {
    setActionError("");
    setNotice("");
    setDialogOpen(true);
  };

  const ActionIcon = view === "materials" ? Upload : Plus;
  const ResourceIcon = config.icon;

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeading eyebrow="Workspace" title={config.title} description={config.description}>
        <div className="flex flex-wrap gap-2">
          {config.listable && (
            <Button variant="outline" onClick={loadItems} disabled={busy}>
              {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <RefreshCw aria-hidden="true" />}
              Refresh
            </Button>
          )}
          {view === "materials" ? (
            <>
              <input
                ref={uploadInput}
                type="file"
                className="sr-only"
                accept=".pdf,.txt,.md"
                aria-label="Choose a learning material"
                onChange={uploadDocument}
              />
              <Button onClick={() => uploadInput.current?.click()} disabled={busy}>
                <ActionIcon aria-hidden="true" />
                {config.actionLabel}
              </Button>
            </>
          ) : (
            <Button onClick={openForm} disabled={busy}>
              <ActionIcon aria-hidden="true" />
              {config.actionLabel}
            </Button>
          )}
        </div>
      </PageHeading>

      {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-primary/30 bg-accent px-4 py-3 text-sm text-accent-foreground">{notice}</p>}

      {view === "wellbeing" && supportReply && (
        <Card className="rounded-md border-border p-5 shadow-none sm:p-6">
          <p className="text-xs font-semibold uppercase text-primary">Response</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{supportReply}</p>
        </Card>
      )}

      {config.listable ? (
        <section aria-labelledby="resource-list-title" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Saved items</p>
              <h2 id="resource-list-title" className="mt-1 font-display text-2xl">{config.recordTitle}</h2>
            </div>
            {loaded && <p className="text-sm text-muted-foreground">{items.length} {items.length === 1 ? "item" : "items"}</p>}
          </div>

          {items.length ? (
            <div className="divide-y divide-border rounded-md border border-border bg-card">
              {items.map((item, index) => {
                const title = displayTitle(item);
                const detail = displayDetail(item);
                return (
                  <div key={`${title}-${index}`} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                      <ResourceIcon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{title}</span>
                      {detail && <span className="mt-1 block truncate text-xs text-muted-foreground">{detail}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={ResourceIcon}
              title={loaded ? "Nothing here yet" : config.emptyTitle}
              description={config.emptyDescription}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={loadItems} disabled={busy}>
                    <RefreshCw aria-hidden="true" />
                    Load saved items
                  </Button>
                  {view === "materials" ? (
                    <Button onClick={() => uploadInput.current?.click()} disabled={busy}>
                      <Upload aria-hidden="true" />
                      Upload material
                    </Button>
                  ) : (
                    <Button onClick={openForm} disabled={busy}>
                      <Plus aria-hidden="true" />
                      {config.actionLabel}
                    </Button>
                  )}
                </div>
              }
            />
          )}
        </section>
      ) : (
        <EmptyState
          icon={ResourceIcon}
          title={config.emptyTitle}
          description={config.emptyDescription}
          action={<Button onClick={openForm} disabled={busy}><Plus aria-hidden="true" />{config.actionLabel}</Button>}
        />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{config.actionLabel}</DialogTitle>
            <DialogDescription>Details are sent to your connected workspace.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitEntry} className="space-y-4">
            {config.fields.map((field) => <FormFieldControl key={field.name} field={field} />)}
            <DialogFooter className="pt-2">
              <Button type="submit" disabled={busy}>
                {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Check aria-hidden="true" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TutorWorkspace() {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    academicApi.get<Conversation[]>(API_ENDPOINTS.conversations)
      .then((list) => setConversations(Array.isArray(list) ? list : []))
      .catch(() => {
        setConversations([]);
      });
  }, []);

  const loadConversation = async (id: string) => {
    setConversationId(id);
    setError("");
    try {
      const list = await academicApi.get<ConversationMessageResponse[]>(conversationMessagesUrl(id));
      const items = Array.isArray(list) ? list : [];
      const mapped: TutorMessage[] = items.map((m, i) => ({
        id: `${m.id ?? i}`,
        role: m.role === "user" || m.role === "student" ? "student" : "tutor",
        text: m.content ?? m.text ?? m.message ?? "",
      }));
      setMessages(mapped);
    } catch (e) {
      setError(extractErrorMessage(e));
    }
  };

  const startNewChat = () => {
    setConversationId(null);
    setMessages([]);
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = prompt.trim();
    if (!message || busy) return;
    const studentMessage: TutorMessage = { id: `${Date.now()}-student`, role: "student", text: message };
    setMessages((cur) => [...cur, studentMessage]);
    setPrompt("");
    setBusy(true);
    setError("");
    const tutorId = `${Date.now()}-tutor`;
    setMessages((cur) => [...cur, { id: tutorId, role: "tutor", text: "" }]);
    try {
      const base = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
      const token = getAccessToken();
      const res = await fetch(`${base}/api/v1/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
          "Accept": "text/event-stream",
        },
        body: JSON.stringify({ message, conversationId }),
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) throw new Error("Tutor failed");
      if (!res.body) throw new Error("No response");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          const lines = part.split("\n");
          const dataLine = lines.find((l) => l.startsWith("data:"));
          if (!dataLine) continue;
          const data = dataLine.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data) as unknown;
            if (parsed && typeof parsed === "object" && "conversation_id" in parsed) {
              const meta = parsed as { conversation_id?: unknown };
              if (typeof meta.conversation_id === "string" && !conversationId) {
                setConversationId(meta.conversation_id);
                academicApi.get<Conversation[]>(API_ENDPOINTS.conversations)
                  .then((list) => setConversations(Array.isArray(list) ? list : []))
                  .catch(() => {
                    // Keep old history list if refresh fails
                    void 0;
                  });
              }
              continue;
            }
            if (typeof parsed === "string") {
              const tokenText = parsed;
              setMessages((cur) => {
                const copy = [...cur];
                const last = copy[copy.length - 1];
                if (last && last.id === tutorId) last.text += tokenText;
                return copy;
              });
            }
          } catch {
            // Ignore non-JSON SSE lines like heartbeats
            void data;
          }
        }
      }
    } catch (requestError) {
      setError(extractErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-14rem)] max-w-6xl gap-4 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <aside className="hidden w-64 shrink-0 flex-col gap-2 md:flex">
        <Button onClick={startNewChat} variant="outline">+ New chat</Button>
        <p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">History</p>
        <div className="space-y-1 overflow-y-auto">
          {conversations.length === 0 && <p className="text-sm text-muted-foreground">No chats yet</p>}
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => loadConversation(c.id)}
              className={`w-full truncate rounded-md border px-3 py-2 text-left text-sm ${c.id === conversationId ? "border-primary bg-accent" : "border-border bg-card"}`}
            >
              {c.title || "Untitled chat"}
            </button>
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeading eyebrow="Study support" title="AI tutor" description="A quiet place to work through a question." />
        <div className="flex flex-1 flex-col py-6">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
              <span className="flex size-14 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <BookOpen aria-hidden="true" className="size-6" />
              </span>
              <h2 className="mt-5 font-display text-2xl">What are you working through?</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Start with a question or a topic from your studies.</p>
            </div>
          ) : (
            <div className="flex-1 space-y-5 py-4" aria-live="polite">
              {messages.map((message) => (
                <div key={message.id} className={message.role === "student" ? "ml-auto max-w-2xl rounded-md bg-sidebar px-4 py-3 text-sidebar-foreground" : "mr-auto max-w-2xl rounded-md border border-border bg-card px-4 py-3 text-foreground"}>
                  <p className="mb-2 text-xs font-semibold uppercase opacity-70">{message.role === "student" ? "You" : "Tutor"}</p>
                  {message.role === "tutor" ? (
                    <div className="prose prose-sm max-w-none text-sm leading-7">
                      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {message.text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-7">{message.text}</p>
                  )}
                </div>
              ))}
              {busy && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Working on your response…</p>}
            </div>
          )}
        </div>
        {error && <p role="alert" className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
        <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-md border border-border bg-card p-2 shadow-sm">
          <label className="sr-only" htmlFor="tutor-prompt">Your question</label>
          <Textarea
            id="tutor-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Write your question…"
            rows={2}
            className="min-h-12 resize-none border-0 shadow-none focus-visible:ring-0"
          />
          <Button type="submit" size="icon" className="mb-1 shrink-0" disabled={busy || !prompt.trim()} aria-label="Send question" title="Send question">
            {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function WorkspacePage({ view }: { view: WorkspaceView }) {
  if (view === "overview") return <OverviewPage />;
  if (view === "tutor") return <TutorWorkspace />;
  return <ManagedWorkspace key={view} view={view} config={pages[view]} />;
}