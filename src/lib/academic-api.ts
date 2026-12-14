export const API_ENDPOINTS = {
  auth: "/auth",
  authLogin: "/auth/login",
  authSignup: "/auth/register",
  students: "/students",
  courses: "/courses",
  documents: "/documents",
  tutor: "/ai/tutor",
  chat: "/ai/chat",
  conversations: "/ai/conversations",
  summarise: "/ai/summarise",
  practice: "/ai/practice",
  assignments: "/assignments",
  materials: "/ai/materials",
  assessments: "/assessments",
  timetable: "/timetable",
  studyPlans: "/study-plans",
  budgets: "/budgets",
  goals: "/goals",
  wellbeing: "/wellbeing",
  notifications: "/notifications",
  exports: "/exports",
} as const;


export function conversationMessagesUrl(conversationId: string) {
  return `${API_ENDPOINTS.conversations}/${conversationId}/messages`;
}


export function conversationUrl(conversationId: string) {
  return `${API_ENDPOINTS.conversations}/${conversationId}`;
}

const apiBaseUrl = (import.meta.env["VITE_API_BASE_URL"] ?? "").replace(/\/+$/, "");

if (!apiBaseUrl && import.meta.env.DEV) {
  console.warn("VITE_API_BASE_URL is not set, using relative /api/v1");
}

type ApiRequestOptions = Omit<RequestInit, "body"> & { body?: unknown };
type AccessTokenProvider = () => string | null | Promise<string | null>;
type UnauthorizedHandler = () => void;

let accessTokenProvider: AccessTokenProvider | undefined;
let unauthorizedHandler: UnauthorizedHandler | undefined;

export function setAcademicAccessTokenProvider(provider: AccessTokenProvider | undefined) {
  accessTokenProvider = provider;
}

export function setAcademicUnauthorizedHandler(handler: UnauthorizedHandler | undefined) {
  unauthorizedHandler = handler;
}

export class AcademicApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AcademicApiError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body: requestBody, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);
  headers.set("Accept", "application/json");

  const isFormData = typeof FormData !== "undefined" && requestBody instanceof FormData;
  if (requestBody !== undefined && !isFormData && typeof requestBody !== "string") {
    headers.set("Content-Type", "application/json");
  }

  const accessToken = await accessTokenProvider?.();
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  // Materials upload = 5 min, AI chat = 2 min, normal = 15s
  const isMaterialUpload = normalizedPath.startsWith("/ai/materials");
  const isAiCall = normalizedPath.startsWith("/ai/");
  const timeout = isMaterialUpload ? 300000 : isAiCall ? 120000 : 15000;

  const response = await fetch(`${apiBaseUrl}/api/v1${normalizedPath}`, {
    ...requestOptions,
    headers,
    signal: requestOptions.signal ?? AbortSignal.timeout(timeout),
    ...(requestBody !== undefined
      ? { body: isFormData || typeof requestBody === "string" ? requestBody : JSON.stringify(requestBody) }
      : {}),
  });

  const responseText = response.status === 204 ? "" : await response.text();
  let payload: unknown = undefined;
  if (responseText) {
    try {
      payload = JSON.parse(responseText) as unknown;
    } catch {
      payload = responseText;
    }
  }

  if (!response.ok) {
    const isAuthCall = normalizedPath === API_ENDPOINTS.authLogin || normalizedPath === API_ENDPOINTS.authSignup;
    if (response.status === 401 && accessToken && !isAuthCall) {
      unauthorizedHandler?.();
    }

    const message = isRecord(payload)
      ? (typeof payload["detail"] === "string" && payload["detail"]) ||
        (typeof payload["message"] === "string" && payload["message"]) ||
        (typeof payload["error"] === "string" && payload["error"]) ||
        `Request failed (${response.status}).`
      : `Request failed (${response.status}).`;
    throw new AcademicApiError(response.status, message);
  }

  return payload as T;
}

export const academicApi = {
  get<T>(path: string, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "GET" });
  },
  post<T>(path: string, body: unknown, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "POST", body });
  },
  upload<T>(path: string, body: FormData, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "POST", body });
  },
  put<T>(path: string, body: unknown, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "PUT", body });
  },
  patch<T>(path: string, body: unknown, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "PATCH", body });
  },
  delete<T = void>(path: string, options?: ApiRequestOptions) {
    return request<T>(path, { ...options, method: "DELETE" });
  },
};