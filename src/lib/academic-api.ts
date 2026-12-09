export const API_ENDPOINTS = {
  auth: "/auth",
  students: "/students",
  courses: "/courses",
  documents: "/documents",
  tutor: "/ai/tutor",
  summarise: "/ai/summarise",
  practice: "/ai/practice",
  assignments: "/assignments",
  assessments: "/assessments",
  timetable: "/timetable",
  studyPlans: "/study-plans",
  budgets: "/budgets",
  goals: "/goals",
  wellbeing: "/wellbeing",
  notifications: "/notifications",
  exports: "/exports",
} as const;

const apiBaseUrl = (import.meta.env["VITE_API_BASE_URL"] ?? "").replace(/\/+$/, "");

type ApiRequestOptions = Omit<RequestInit, "body"> & { body?: unknown };
type AccessTokenProvider = () => string | null | Promise<string | null>;

let accessTokenProvider: AccessTokenProvider | undefined;

export class AcademicApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AcademicApiError";
    this.status = status;
  }
}

export function setAcademicAccessTokenProvider(provider: AccessTokenProvider | undefined) {
  accessTokenProvider = provider;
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
  const response = await fetch(`${apiBaseUrl}/api/v1${normalizedPath}`, {
    ...requestOptions,
    headers,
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
    const message = isRecord(payload)
      ? (typeof payload["detail"] === "string" && payload["detail"]) ||
        (typeof payload["message"] === "string" && payload["message"]) ||
        `Request failed (${response.status}).`
      : `Request failed (${response.status}).`;
    throw new AcademicApiError(response.status, message);
  }

  return payload as T;
}

export const academicApi = {
  get<T>(path: string) {
    return request<T>(path, { method: "GET" });
  },
  post<T>(path: string, body: unknown) {
    return request<T>(path, { method: "POST", body });
  },
  upload<T>(path: string, body: FormData) {
    return request<T>(path, { method: "POST", body });
  },
};