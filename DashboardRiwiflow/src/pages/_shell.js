// ─────────────────────────────────────────────────────────────────────────────
// SHELL  — persistent sidebar + top-bar; only #pageContent swaps per navigation
// ─────────────────────────────────────────────────────────────────────────────

import { authStore } from "../credentials.js";
import { app } from "../router.js";
import { renderSidebar, escHtml } from "../components.js";

let shellActive = false;

export function getOrBuildShell() {
  if (shellActive && document.getElementById("app-sidebar")) {
    return document.getElementById("pageContent");
  }

  const user = authStore.getUser();

  app.innerHTML = `<div id="layout" class="bg-background text-on-background overflow-hidden h-screen flex relative"></div>`;
  const layout  = document.getElementById("layout");

  // Decorative blobs
  const blobs = document.createElement("div");
  blobs.className = "pointer-events-none absolute inset-0 overflow-hidden z-0";
  blobs.innerHTML = `
    <div style="position:absolute;top:-12%;right:-8%;width:42%;height:42%;background:rgba(235,221,255,0.35);filter:blur(100px);border-radius:50%"></div>
    <div style="position:absolute;bottom:-12%;left:-8%;width:32%;height:32%;background:rgba(227,225,237,0.25);filter:blur(90px);border-radius:50%"></div>
    <div style="position:absolute;top:40%;left:30%;width:25%;height:25%;background:rgba(83,0,183,0.06);filter:blur(80px);border-radius:50%"></div>`;

  layout.appendChild(blobs);
  layout.appendChild(renderSidebar());

  const rightSide = document.createElement("div");
  rightSide.id        = "rightSide";
  rightSide.className = "flex-1 flex flex-col min-w-0 relative z-10";

  const topBar = document.createElement("header");
  topBar.id        = "appTopBar";
  topBar.className = "flex justify-between items-center h-16 px-gutter w-full bg-surface border-b border-outline-variant z-40 shrink-0";
  topBar.innerHTML = `
    <div class="flex items-center gap-4 flex-1">
      <div class="relative max-w-md w-full">
        <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
        <input
          class="w-full pl-10 pr-4 py-2 bg-surface-container border border-outline-variant rounded-full font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="Search tasks or files..."
          id="globalSearch"
          type="text" />
      </div>
    </div>
    <div class="flex items-center gap-4 ml-4">
      <button class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-low p-2 rounded-full transition-colors">
        notifications
      </button>
      <button class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-low p-2 rounded-full transition-colors">
        help_outline
      </button>
      <div class="flex items-center gap-sm cursor-pointer">
        <div class="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center border border-outline-variant">
          <span class="font-label-md text-on-primary-fixed-variant text-xs">
            ${user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div class="hidden sm:block">
          <p class="font-label-md text-label-md text-on-surface leading-none">${escHtml(user.name)}</p>
          <p class="font-body-sm text-body-sm text-on-surface-variant capitalize">${escHtml(user.role)}</p>
        </div>
      </div>
    </div>`;

  const pageContent = document.createElement("div");
  pageContent.id        = "pageContent";
  pageContent.className = "flex-1 flex flex-col overflow-auto";

  rightSide.appendChild(topBar);
  rightSide.appendChild(pageContent);
  layout.appendChild(rightSide);

  shellActive = true;
  return pageContent;
}

export function resetShell() {
  shellActive = false;
}

export function updateNavHighlight() {
  const path = window.location.pathname;
  document.querySelectorAll("#app-sidebar a[data-route]").forEach(a => {
    const active = a.dataset.route === path;
    a.classList.toggle("bg-primary-fixed",              active);
    a.classList.toggle("text-on-primary-fixed-variant", active);
    a.classList.toggle("text-secondary",               !active);
  });
}

/**
 * Renders a titled form page with a back button.
 * Returns the #formArea element where the actual form HTML goes.
 */
export function buildInlineFormPage(title, subtitle, backRoute = "/dashboard") {
  const content = getOrBuildShell();
  updateNavHighlight();

  content.innerHTML = `
    <div class="flex-1 flex flex-col overflow-auto">
      <div class="flex items-center justify-between px-xl py-md border-b border-outline-variant bg-surface/80 backdrop-blur-sm shrink-0">
        <div class="flex items-center gap-md">
          <button id="backBtn"
                  class="flex items-center gap-xs text-on-surface-variant hover:text-on-surface transition-colors">
            <span class="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div>
            <h2 class="font-headline-md text-headline-md text-on-surface">${title}</h2>
            <p class="font-body-sm text-body-sm text-on-surface-variant">${subtitle}</p>
          </div>
        </div>
      </div>
      <div class="flex-1 flex items-start justify-center px-xl py-xl overflow-auto" id="formArea"></div>
    </div>`;

  content.querySelector("#backBtn").addEventListener("click", () => {
    import("../router.js").then(({ navigateTo }) => navigateTo(backRoute));
  });

  return document.getElementById("formArea");
}