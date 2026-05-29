// ─────────────────────────────────────────────────────────────────────────────
// ROUTER  — declarative routes, typed params, role guards
// ─────────────────────────────────────────────────────────────────────────────

import { authStore } from "./credentials.js";

export const app = document.getElementById("app");

const _routes = [];

/**
 * Register a route.
 * @param {string}   path     — e.g. "/edit-task/:id"
 * @param {Function} handler  — async fn(params, query)
 * @param {{ roles?: string[] }} [opts]
 */
export function addRoute(path, handler, opts = {}) {
  // Convert "/edit-task/:id" → regex + param names
  const paramNames = [];
  const regexStr   = path
    .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, (_, name) => {
      paramNames.push(name);
      return "([^/]+)";
    })
    .replace(/\//g, "\\/");

  _routes.push({
    pattern: new RegExp(`^${regexStr}$`),
    paramNames,
    handler,
    roles: opts.roles ?? null,
  });
}


// ── Navigation ────────────────────────────────────────────────────────────────

export function navigateTo(path) {
  history.pushState(null, null, path);
  renderRoute();
}

async function renderRoute() {
  const fullPath = window.location.pathname;
  const search   = window.location.search;
  const user     = authStore.getUser();

  // Auth guard
  if (fullPath !== "/" && !user) { navigateTo("/"); return; }
  if (fullPath === "/" && user)  { navigateTo("/dashboard"); return; }

  // Clear shell for login
  if (fullPath === "/") app.innerHTML = "";

  // Match route
  for (const route of _routes) {
    const match = fullPath.match(route.pattern);
    if (!match) continue;

    // Role guard
    if (route.roles && user && !route.roles.includes(user.role)) {
      navigateTo("/dashboard");
      return;
    }

    // Extract typed params
    const params = {};
    route.paramNames.forEach((name, i) => {
      params[name] = match[i + 1];
    });

    // Parse query string
    const query = Object.fromEntries(new URLSearchParams(search));

    try {
      await route.handler(params, query);
    } catch (err) {
      console.error("[Router] Page handler threw:", err);
      import("./components.js").then(({ Toast }) =>
        Toast.show(err.message ?? "An unexpected error occurred.", "error")
      );
    }
    return;
  }

  // Fallback
  navigateTo(user ? "/dashboard" : "/");
}

window.addEventListener("popstate", renderRoute);

export const initRouter = () => renderRoute();