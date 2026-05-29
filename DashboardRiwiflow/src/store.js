// ─────────────────────────────────────────────────────────────────────────────
// STORE  — pub/sub cache for users & tasks
// ─────────────────────────────────────────────────────────────────────────────
//
// Prevents duplicate fetches across pages and broadcasts data changes.
//
// Events:
//   "tasks:loaded"   → tasks[]
//   "users:loaded"   → users[]
//   "tasks:changed"  → (no payload — consumers should call store.tasks())
//   "users:changed"  → (no payload)

import { getTasks, getUsers } from "./credentials.js";

const _listeners = {};
let _tasks = null;
let _users = null;
let _fetchingTasks = false;
let _fetchingUsers = false;

// ── Pub / Sub ────────────────────────────────────────────────────────────────

/**
 * Subscribe to a store event.
 * @param {string} event
 * @param {Function} cb
 * @returns {Function} unsubscribe
 */
export function subscribe(event, cb) {
  if (!_listeners[event]) _listeners[event] = new Set();
  _listeners[event].add(cb);
  return () => _listeners[event].delete(cb);
}

export function emit(event, data) {
  (_listeners[event] ?? new Set()).forEach(cb => cb(data));
}

// ── Data accessors ────────────────────────────────────────────────────────────

/** Returns cached tasks or fetches them once. */
export async function tasks(force = false) {
  if (_tasks && !force) return _tasks;
  if (_fetchingTasks) {
    // wait for the in-flight request
    return new Promise(resolve => {
      const unsub = subscribe("tasks:loaded", data => { unsub(); resolve(data); });
    });
  }
  _fetchingTasks = true;
  _tasks = await getTasks();
  _fetchingTasks = false;
  emit("tasks:loaded", _tasks);
  return _tasks;
}

/** Returns cached users or fetches them once. */
export async function users(force = false) {
  if (_users && !force) return _users;
  if (_fetchingUsers) {
    return new Promise(resolve => {
      const unsub = subscribe("users:loaded", data => { unsub(); resolve(data); });
    });
  }
  _fetchingUsers = true;
  _users = await getUsers();
  _fetchingUsers = false;
  emit("users:loaded", _users);
  return _users;
}

/** Call after any mutation to bust the cache and notify subscribers. */
export function invalidateTasks() {
  _tasks = null;
  emit("tasks:changed");
}

export function invalidateUsers() {
  _users = null;
  emit("users:changed");
}