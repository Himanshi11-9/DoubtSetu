const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001/api";

const getToken = () => localStorage.getItem("doubtsetu_token");

const request = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new Error(`Backend is not reachable at ${API_URL}. Start the server and check MongoDB connection.`);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
};

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  sessions: () => request("/sessions"),
  createSession: (payload) => request("/sessions", { method: "POST", body: JSON.stringify(payload) }),
  getSession: (id) => request(`/sessions/${id}`),
  upload: (id, file) => {
    const form = new FormData();
    form.append("document", file);
    return request(`/sessions/${id}/upload`, { method: "POST", body: form });
  },
  setActiveDocument: (id, documentId) => request(`/sessions/${id}/documents/${documentId}/active`, { method: "POST", body: JSON.stringify({}) }),
  reanalyzeDocument: (id, documentId) => request(`/sessions/${id}/documents/${documentId}/reanalyze`, { method: "POST", body: JSON.stringify({}) }),
  chat: (id, message, documentId) => request(`/sessions/${id}/chat`, { method: "POST", body: JSON.stringify({ message, documentId }) }),
  quiz: (id, documentId, options = {}) => request(`/sessions/${id}/quiz`, { method: "POST", body: JSON.stringify({ documentId, ...options }) }),
  saveQuizAttempt: (id, payload) => request(`/sessions/${id}/quiz-attempt`, { method: "POST", body: JSON.stringify(payload) }),
  examPanic: (id, examText, documentId) => request(`/sessions/${id}/exam-panic`, { method: "POST", body: JSON.stringify({ examText, documentId }) }),
  learningPath: (id, goal, documentId) => request(`/sessions/${id}/learning-path`, { method: "POST", body: JSON.stringify({ goal, documentId }) }),
  teacher: (id, prompt, documentId) => request(`/sessions/${id}/teacher`, { method: "POST", body: JSON.stringify({ prompt, documentId }) }),
  askWithoutTerms: (id, description, documentId) => request(`/sessions/${id}/ask-without-terms`, { method: "POST", body: JSON.stringify({ description, documentId }) }),
  documentAction: (id, action, documentId) => request(`/sessions/${id}/action`, { method: "POST", body: JSON.stringify({ action, documentId }) })
};
