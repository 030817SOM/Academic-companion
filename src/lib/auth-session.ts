import {
  setAcademicAccessTokenProvider,
  setAcademicUnauthorizedHandler,
} from "@/lib/academic-api";

const ACCESS_TOKEN_KEY = "compass.access_token";
const ACCESS_TOKEN_CHANGE_EVENT = "compass:access-token-change";

function emitChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ACCESS_TOKEN_CHANGE_EVENT));
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // storage blocked - session will not persist, but app won't crash
  }
  emitChange();
}

export function clearAccessToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // nothing to clear
  }
  emitChange();
}

export function subscribeToAccessToken(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(ACCESS_TOKEN_CHANGE_EVENT, listener);
  return () => window.removeEventListener(ACCESS_TOKEN_CHANGE_EVENT, listener);
}


setAcademicAccessTokenProvider(getAccessToken);

setAcademicUnauthorizedHandler(() => {
  clearAccessToken();
 
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (path !== "/login" && path !== "/signup" && path !== "/register") {
      window.location.assign("/login");
    }
  }
});