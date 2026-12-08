import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import { store } from "@/store/store";
import { resetWorkspace } from "@/store/slice/workspaceSlice";
import {
  isApiEndpointAllowedForScope,
  resolveUserScope,
} from "@/lib/auth/access-control";
import type { ApiError } from "@/types";

type RetryConfig = AxiosRequestConfig & { _retry?: boolean };

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

function extractApiPathname(rawUrl?: string): string {
  if (!rawUrl) return "/";
  let pathname = rawUrl.split("?")[0] || "/";
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return "/";
    }
  }
  if (!pathname.startsWith("/")) {
    pathname = `/${pathname}`;
  }
  if (API_URL) {
    try {
      const basePath = new URL(API_URL).pathname.replace(/\/+$/, "");
      if (basePath && pathname.startsWith(basePath)) {
        pathname = pathname.slice(basePath.length) || "/";
      }
    } catch {
      // Ignore relative API_URL
    }
  }
  return pathname;
}

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

type QueueItem = {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueueItem[] = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((item) => {
    if (error || !token) {
      item.reject(error);
    } else {
      item.resolve(token);
    }
  });
  failedQueue = [];
}

function setAuthorizationHeader(
  headers: AxiosRequestConfig["headers"],
  token: string
): Record<string, string> {
  return {
    ...((headers as Record<string, string> | undefined) ?? {}),
    Authorization: `Bearer ${token}`,
  };
}

apiClient.interceptors.request.use((config) => {
  const state = store.getState();
  const { accessToken, verificationToken } = state.auth;
  const token = accessToken || verificationToken;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    if (typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
    } else {
      delete config.headers["Content-Type"];
    }
  }

  delete config.headers["x-organization-id"];
  const { workspaces, selectedWorkspaceId } = state.workspace;
  const activeWorkspace = workspaces.find((workspace) => workspace.id === selectedWorkspaceId);
  if (
    token &&
    activeWorkspace?.type === "ORGANIZATION" &&
    activeWorkspace.organizationId
  ) {
    config.headers["x-organization-id"] = activeWorkspace.organizationId;
  }

  if (token) {
    const activeScope = resolveUserScope(activeWorkspace, state.auth.user);
    const endpointPath = extractApiPathname(config.url);
    if (!isApiEndpointAllowedForScope(endpointPath, activeScope)) {
      return Promise.reject(
        new axios.AxiosError(
          `Blocked request to ${endpointPath} for user scope ${activeScope ?? "NONE"}`,
          "ERR_FORBIDDEN_WORKSPACE_SCOPE",
          config
        )
      );
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as RetryConfig | undefined;
    const isRefreshEndpoint = extractApiPathname(original?.url) === "/auth/refresh";

    if (
      error?.response?.status === 401 &&
      error?.response?.data?.code === "TOKEN_EXPIRED" &&
      original &&
      !original._retry &&
      !isRefreshEndpoint
    ) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers = setAuthorizationHeader(original.headers, token);
          return apiClient.request(original);
        });
      }

      original._retry = true;
      isRefreshing = true;
      const { refreshToken } = store.getState().auth;

      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${API_URL}/auth/refresh`,
            { refreshToken },
            { withCredentials: true }
          );
          const { accessToken, refreshToken: newRefreshToken } = data.data;

          store.dispatch({
            type: "auth/tokensRefreshed",
            payload: { accessToken, refreshToken: newRefreshToken },
          });

          processQueue(null, accessToken);
          original.headers = setAuthorizationHeader(original.headers, accessToken);
          return apiClient.request(original);
        } catch (refreshError) {
          processQueue(refreshError, null);
          store.dispatch({ type: "auth/logout" });
          store.dispatch(resetWorkspace());
          if (typeof window !== "undefined") {
            window.location.href = "/login";
          }
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      isRefreshing = false;
      processQueue(error, null);
      store.dispatch({ type: "auth/logout" });
      store.dispatch(resetWorkspace());
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);
