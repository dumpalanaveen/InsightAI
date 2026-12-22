import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const client = axios.create({
  baseURL: import.meta.env.DEV ? "/" : API_BASE_URL,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("insightai_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || "";
    const isAuthRequest = /\/api\/auth\/(login|register|google)$/.test(requestUrl);

    // Invalid credentials belong on the login form. Only expire the local
    // session when an authenticated endpoint rejects its bearer token.
    const currentToken = localStorage.getItem("insightai_token");
    if (error.response?.status === 401 && !isAuthRequest && currentToken &&
        error.config?.headers?.Authorization === `Bearer ${currentToken}`) {
      localStorage.removeItem("insightai_token");
      localStorage.removeItem("insightai_user");
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default client;

// --------------------
// Authentication API
// --------------------

export const authAPI = {
  googleConfig: () => client.get("/api/auth/google/config"),
  google: (credential, password) => client.post("/api/auth/google", { credential, password }),
  register: (data) => client.post("/api/auth/register", data),

  login: (data) => client.post("/api/auth/login", data),

  me: () => client.get("/api/auth/me"),
};

// --------------------
// Dataset API
// --------------------

export const datasetAPI = {
  upload: (file) => {
    const form = new FormData();
    form.append("file", file);

    return client.post("/api/datasets/upload", form, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  list: () => client.get("/api/datasets"),

  preview: (id) => client.get(`/api/datasets/${id}/preview`),

  delete: (id) => client.delete(`/api/datasets/${id}`),
};

// --------------------
// Document API
// --------------------

export const documentAPI = {
  upload: (file) => {
    const form = new FormData();
    form.append("file", file);

    return client.post("/api/documents/upload", form, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  list: () => client.get("/api/documents"),

  delete: (id) => client.delete(`/api/documents/${id}`),
};

// --------------------
// Chat API
// --------------------

export const chatAPI = {
  send: (payload) => client.post("/api/chat", payload),

  conversations: () => client.get("/api/chat/conversations"),

  createConversation: (payload = {}) =>
    client.post("/api/chat/conversations", payload),

  renameConversation: (conversationId, title) =>
    client.patch(`/api/chat/conversations/${conversationId}`, { title }),

  deleteConversation: (conversationId) =>
    client.delete(`/api/chat/conversations/${conversationId}`),

  messages: (conversationId) =>
    client.get(`/api/chat/conversations/${conversationId}/messages`),
};

// --------------------
// Analytics API
// --------------------

export const analyticsAPI = {
  dashboard: (datasetId) =>
    client.get(`/api/analytics/${datasetId}/dashboard`),

  insights: (datasetId) =>
    client.get(`/api/analytics/${datasetId}/insights`),
};

// --------------------
// Reports API
// --------------------

export const reportAPI = {
  list: () => client.get("/api/reports"),

  generate: (datasetId) =>
    client.post(`/api/reports/generate/${datasetId}`),

  download: (id) =>
  client.get(`/api/reports/${id}/download`, {
    responseType: "blob",
  }),

  delete: (id) =>
    client.delete(`/api/reports/${id}`),
};
