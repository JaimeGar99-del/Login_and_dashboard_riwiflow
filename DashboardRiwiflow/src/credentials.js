// ─────────────────────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const BASE_URL = "http://localhost:3000";
const AUTH_KEY        = "riwiflow_user";


// ─────────────────────────────────────────────────────────────────────────────
// TYPED ERRORS
// ─────────────────────────────────────────────────────────────────────────────

export class NetworkError extends Error {
  constructor(message = "Network error. Check your connection or restart the server.") {
    super(message);
    this.name = "NetworkError";
  }
}

export class HttpError extends Error {
  constructor(status, message = `Request failed with status ${status}`) {
    super(message);
    this.name  = "HttpError";
    this.status = status;
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// FETCH WRAPPER
// ─────────────────────────────────────────────────────────────────────────────

async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new NetworkError();
  }
  if (!res.ok) throw new HttpError(res.status);
  // DELETE returns 200 with empty body
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}


// ─────────────────────────────────────────────────────────────────────────────
// AUTH STORE
// ─────────────────────────────────────────────────────────────────────────────

export const authStore = {
  setUser: (u) => localStorage.setItem(AUTH_KEY, JSON.stringify(u)),
  getUser: ()  => { const d = localStorage.getItem(AUTH_KEY); return d ? JSON.parse(d) : null; },
  logout:  ()  => localStorage.removeItem(AUTH_KEY),
};


// ─────────────────────────────────────────────────────────────────────────────
// AUTH SERVICE
// ─────────────────────────────────────────────────────────────────────────────

export async function loginUser(email, password) {
  const users = await request(`${BASE_URL}/users?email=${encodeURIComponent(email)}`);
  return users.find(u => u.email === email && u.password === password) ?? null;
}


// ─────────────────────────────────────────────────────────────────────────────
// TASK SERVICE
// ─────────────────────────────────────────────────────────────────────────────

export const getTasks    = ()    => request(`${BASE_URL}/tasks`);
export const getTaskById = (id)  => request(`${BASE_URL}/tasks/${id}`);

export const createTask = (task) =>
  request(`${BASE_URL}/tasks`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(task),
  });

export const updateTask = (id, data) =>
  request(`${BASE_URL}/tasks/${id}`, {
    method:  "PATCH",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(data),
  });

export const deleteTask = (id) =>
  request(`${BASE_URL}/tasks/${id}`, { method: "DELETE" });


// ─────────────────────────────────────────────────────────────────────────────
// USER SERVICE
// ─────────────────────────────────────────────────────────────────────────────

export const getUsers    = ()    => request(`${BASE_URL}/users`);
export const getUserById = (id)  => request(`${BASE_URL}/users/${id}`);

export const createUser = (userData) =>
  request(`${BASE_URL}/users`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(userData),
  });

export const updateUser = (id, data) =>
  request(`${BASE_URL}/users/${id}`, {
    method:  "PATCH",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(data),
  });

export const deleteUser = (id) =>
  request(`${BASE_URL}/users/${id}`, { method: "DELETE" });