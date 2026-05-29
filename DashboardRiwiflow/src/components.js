import { authStore, updateTask, deleteTask } from "./credentials.js";
import { can } from "./permissions.js";
import { invalidateTasks } from "./store.js";
import { navigateTo } from "./router.js";


// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export const escHtml = (s = "") =>
  s.replace(/&/g, "&amp;")
   .replace(/</g, "&lt;")
   .replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");

export const initials = (name = "") =>
  name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();


// ─────────────────────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────────────────────

export const Toast = (() => {
  let container = null;

  function ensureContainer() {
    if (container && document.body.contains(container)) return;
    container = document.createElement("div");
    container.id        = "toast-container";
    container.className = "fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none";
    document.body.appendChild(container);
  }

  /**
   * @param {string} message
   * @param {'success'|'error'|'info'} type
   * @param {number} duration  — ms, default 3500
   */
  function show(message, type = "info", duration = 3500) {
    ensureContainer();

    const colours = {
      success: "bg-secondary-container text-on-surface border-secondary",
      error:   "bg-error-container text-on-error-container border-error",
      info:    "bg-primary-fixed text-on-primary-fixed-variant border-primary",
    };
    const icons = { success: "check_circle", error: "error", info: "info" };

    const toast = document.createElement("div");
    toast.className = [
      "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl",
      "border shadow-md font-body-sm text-body-sm",
      "transition-all duration-300 translate-y-2 opacity-0",
      colours[type] ?? colours.info,
    ].join(" ");
    toast.innerHTML = `
      <span class="material-symbols-outlined text-[18px]" style="font-variation-settings:'FILL' 1">${icons[type]}</span>
      <span class="flex-1">${escHtml(message)}</span>
      <button class="material-symbols-outlined text-[16px] opacity-60 hover:opacity-100">close</button>`;

    container.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.classList.remove("translate-y-2", "opacity-0");
    });

    const dismiss = () => {
      toast.classList.add("opacity-0", "translate-y-2");
      toast.addEventListener("transitionend", () => toast.remove(), { once: true });
    };

    toast.querySelector("button").addEventListener("click", dismiss);
    setTimeout(dismiss, duration);
  }

  return { show };
})();


// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

export function renderSidebar() {
  const user    = authStore.getUser();
  const canSeeUsers = can(user, "view", "users");
  const isAdmin     = user.role === "admin";
  const canCreateTask = can(user, "create", "task");
  const path        = window.location.pathname;

  const aside = document.createElement("aside");
  aside.id        = "app-sidebar";
  aside.className = "hidden md:flex flex-col pt-md pb-xl gap-xs h-full bg-surface-container-low border-r border-outline-variant w-[280px] shrink-0";

  aside.innerHTML = `
    <div class="px-gutter mb-xl">
      <h1 class="font-headline-md text-headline-md font-bold text-primary">Riwiflow</h1>
      <p class="font-body-sm text-body-sm text-on-surface-variant">Product Team</p>
    </div>

    <nav class="flex-1 space-y-1">
      <a id="navDashboard"
         class="flex items-center text-secondary hover:text-primary hover:bg-primary-container/10 rounded-lg mx-2 px-4 py-3 font-body-sm text-body-sm transition-all cursor-pointer"
         data-route="/dashboard">
        <span class="material-symbols-outlined mr-3">dashboard</span>
        <span>Dashboard</span>
      </a>

      ${canSeeUsers ? `
      <a id="navUsers"
         class="flex items-center text-secondary hover:text-primary hover:bg-primary-container/10 px-4 py-3 mx-2 font-body-sm text-body-sm rounded-lg transition-all cursor-pointer"
         data-route="/users">
        <span class="material-symbols-outlined mr-3">manage_accounts</span>
        <span>Users</span>
      </a>` : ""}
    </nav>

    <div class="px-4 mt-auto space-y-2">
      ${canCreateTask ? `
      <button id="navCreate"
              class="w-full bg-primary text-on-primary py-3 rounded-xl font-label-md text-label-md flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-opacity">
        <span class="material-symbols-outlined">add</span>
        New Task
      </button>` : ""}

      <button id="logoutBtn"
              class="w-full flex items-center justify-center gap-2 py-3 border border-outline-variant rounded-xl font-label-md text-label-md text-on-surface-variant hover:bg-surface-container transition-colors">
        <span class="material-symbols-outlined text-[18px]">logout</span>
        Logout
      </button>
    </div>`;

  // Active highlight
  aside.querySelectorAll("a[data-route]").forEach(a => {
    const isActive = a.dataset.route === path;
    a.classList.toggle("bg-primary-fixed",              isActive);
    a.classList.toggle("text-on-primary-fixed-variant", isActive);
    a.classList.toggle("text-secondary",               !isActive);
  });

  aside.querySelector("#navDashboard")?.addEventListener("click", () => navigateTo("/dashboard"));
  aside.querySelector("#navUsers")?.addEventListener("click",     () => navigateTo("/users"));
  aside.querySelector("#navCreate")?.addEventListener("click",    () => navigateTo("/create-task"));
  aside.querySelector("#logoutBtn").addEventListener("click", () => {
    authStore.logout();
    navigateTo("/");
  });

  return aside;
}


// ─────────────────────────────────────────────────────────────────────────────
// TASK CARD
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STYLES = {
  "todo":        { badge: "bg-surface-container-high text-on-surface-variant", border: "" },
  "in progress": { badge: "bg-primary-fixed text-on-primary-fixed-variant",    border: "border-l-4 border-l-primary" },
  "in review":   { badge: "bg-primary-fixed text-on-primary-fixed-variant",    border: "" },
  "done":        { badge: "bg-secondary-container text-secondary",             border: "" },
};

const ROLE_LABEL = { admin: "Ops", coder: "Engineering", modder: "Moderation" };

function buildActionHtml(task, canEditTask, canDeleteTask) {
  const { status } = task;

  // Status badge (always shown)
  const statusBadge =
    status === "done"        ? `<span class="font-label-sm text-label-sm text-outline">Completed</span>` :
    status === "in progress" ? `<span class="font-label-sm text-label-sm text-primary font-bold flex items-center gap-1"><span class="material-symbols-outlined text-sm">hourglass_empty</span>Today</span>` :
    status === "in review"   ? `<span class="font-label-sm text-label-sm text-tertiary font-bold">In Review</span>` :
    "";

  const editDeleteHtml = `
    <div class="flex items-center gap-xs">
      ${canEditTask   ? `<button class="btn-edit text-primary font-label-sm text-label-sm hover:underline">Edit</button>` : ""}
      ${canDeleteTask ? `<button class="btn-delete material-symbols-outlined text-[18px] text-outline hover:text-error transition-colors">delete</button>` : ""}
    </div>`;

  if (!canEditTask && !canDeleteTask) return statusBadge;

  return `
    <div class="flex flex-col items-end gap-xs">
      ${statusBadge ? `<div>${statusBadge}</div>` : ""}
      ${editDeleteHtml}
    </div>`;
}

export function TaskCard(task, users = [], onDelete, onDragStart) {
  const currentUser  = authStore.getUser();
  const assigned     = users.find(u => String(u.id) === String(task.userId));
  const taskResource = { userId: task.userId, assignedRole: assigned?.role };

  const canEditTask   = can(currentUser, "edit",   taskResource);
  const canDeleteTask = can(currentUser, "delete", taskResource);

  const isDone   = task.status === "done";
  const isInProg = task.status === "in progress";
  const isReview = task.status === "in review";
  const styles   = STATUS_STYLES[task.status] ?? STATUS_STYLES["todo"];
  const category = ROLE_LABEL[assigned?.role] ?? assigned?.role ?? "Task";

  const topIcon = isDone
    ? `<span class="material-symbols-outlined text-tertiary-container text-sm" style="font-variation-settings:'FILL' 1">check_circle</span>`
    : isInProg
      ? `<span class="material-symbols-outlined text-primary text-sm" style="font-variation-settings:'FILL' 1">star</span>`
      : "";

  const actionHtml = buildActionHtml(task, canEditTask, canDeleteTask);

  const card = document.createElement("div");
  card.className = [
    "task-card bg-surface border border-outline-variant rounded-xl p-md shadow-sm",
    isDone   ? "opacity-80"   : "",
    isInProg ? styles.border  : "",
    canEditTask ? "cursor-grab active:cursor-grabbing" : "cursor-default",
  ].filter(Boolean).join(" ");
  card.setAttribute("draggable", canEditTask ? "true" : "false");

  card.innerHTML = `
    <div class="flex items-start justify-between mb-xs">
      <span class="${styles.badge} px-2 py-0.5 rounded-full font-label-sm text-label-sm">${escHtml(category)}</span>
      ${topIcon}
    </div>
    <h4 class="font-label-md text-label-md text-on-surface mb-xs ${isDone ? "line-through" : ""}">
      ${escHtml(task.title)}
    </h4>
    <p class="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
      ${escHtml(task.description)}
    </p>
    <div class="mt-md flex flex-col gap-xs">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-xs">
          <div class="w-6 h-6 rounded-full bg-primary-fixed flex items-center justify-center shrink-0 border-2 border-surface">
            <span class="font-label-sm text-on-primary-fixed-variant" style="font-size:10px">${initials(assigned?.name)}</span>
          </div>
          <div class="flex flex-col leading-tight min-w-0">
            <span class="font-label-md text-label-md text-on-surface truncate" style="font-size:12px">
              ${escHtml(assigned?.name ?? "Unassigned")}
            </span>
            ${assigned ? `<span class="font-body-sm text-on-surface-variant capitalize" style="font-size:10px">${escHtml(assigned.role)}</span>` : ""}
          </div>
        </div>
        ${actionHtml}
      </div>

    </div>`;

  // Drag
  card.addEventListener("dragstart", e => {
    if (!canEditTask) { e.preventDefault(); return; }
    e.dataTransfer.effectAllowed = "move";
    onDragStart?.(task.id);
  });

  card.querySelector(".btn-edit")?.addEventListener("click", () =>
    navigateTo(`/edit-task/${task.id}`)
  );

  card.querySelector(".btn-delete")?.addEventListener("click", async () => {
    try {
      await deleteTask(task.id);
      invalidateTasks();
      onDelete?.();
      Toast.show("Task deleted.", "success");
    } catch (err) {
      Toast.show(err.message, "error");
    }
  });

  return card;
}


// ─────────────────────────────────────────────────────────────────────────────
// KANBAN BOARD
// ─────────────────────────────────────────────────────────────────────────────

const COLUMNS = [
  { id: "todo",        label: "To Do",       counterClass: "bg-surface-container-high text-on-surface-variant" },
  { id: "in progress", label: "In Progress", counterClass: "bg-primary-container text-on-primary" },
  { id: "in review",   label: "In Review",   counterClass: "bg-surface-container-high text-on-surface-variant" },
  { id: "done",        label: "Done",        counterClass: "bg-surface-container-high text-on-surface-variant" },
];

export function KanbanBoard(taskList, userList, onRefresh) {
  const board       = document.createElement("div");
  board.className   = "flex gap-gutter h-full overflow-x-auto pb-md";
  const currentUser = authStore.getUser();
  let draggedTaskId = null;

  // Build column elements keyed by status
  const colLists = {};

  COLUMNS.forEach(({ id, label, counterClass }) => {
    const col = document.createElement("div");
    col.className = "kanban-column flex flex-col w-1/4 h-full";
    col.innerHTML = `
      <div class="flex items-center justify-between mb-md">
        <div class="flex items-center gap-2">
          <h3 class="font-title-sm text-title-sm text-on-surface">${label}</h3>
          <span class="col-counter ${counterClass} px-2 py-0.5 rounded-full font-label-sm text-label-sm"></span>
        </div>
        <button class="material-symbols-outlined text-outline">more_horiz</button>
      </div>
      <div class="col-list flex-1 space-y-md p-2 bg-surface-container-low/50 rounded-xl overflow-y-auto custom-scrollbar transition-colors duration-200"></div>`;

    const list = col.querySelector(".col-list");
    colLists[id] = { list, counter: col.querySelector(".col-counter"), col };

    list.addEventListener("dragover", e => {
      e.preventDefault();
      list.classList.add("bg-primary-fixed/30", "ring-2", "ring-primary");
    });
    list.addEventListener("dragleave", () => {
      list.classList.remove("bg-primary-fixed/30", "ring-2", "ring-primary");
    });
    list.addEventListener("drop", async e => {
      e.preventDefault();
      list.classList.remove("bg-primary-fixed/30", "ring-2", "ring-primary");
      if (!draggedTaskId) return;

      const task         = taskList.find(t => String(t.id) === String(draggedTaskId));
      const assigned     = userList.find(u => String(u.id) === String(task?.userId));
      const taskResource = { userId: task?.userId, assignedRole: assigned?.role };

      if (!task || task.status === id) return;
      if (!can(currentUser, "drag", taskResource)) return;

      try {
        await updateTask(draggedTaskId, { status: id });
        invalidateTasks();
        onRefresh?.();
        Toast.show("Task moved.", "success");
      } catch (err) {
        Toast.show(err.message, "error");
      }
    });

    board.appendChild(col);
  });

  // Render cards with optional filter
  function renderCards(query = "") {
    const q = query.toLowerCase().trim();

    COLUMNS.forEach(({ id }) => {
      const { list, counter } = colLists[id];
      list.innerHTML = "";

      const colTasks = taskList.filter(t => {
        if (t.status !== id) return false;
        if (!q) return true;
        const assigned = userList.find(u => String(u.id) === String(t.userId));
        return (
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          assigned?.name.toLowerCase().includes(q) ||
          assigned?.role.toLowerCase().includes(q)
        );
      });

      counter.textContent = colTasks.length;
      colTasks.forEach(task =>
        list.appendChild(
          TaskCard(task, userList, onRefresh, taskId => { draggedTaskId = taskId; })
        )
      );

      // Empty state when filtering
      if (colTasks.length === 0 && q) {
        const empty = document.createElement("p");
        empty.className = "text-center text-on-surface-variant font-body-sm py-md text-xs opacity-60";
        empty.textContent = "No results";
        list.appendChild(empty);
      }
    });
  }

  renderCards();

  // Wire up the global search bar (lives in the shell top-bar)
  const searchInput = document.getElementById("globalSearch");
  if (searchInput) {
    // Clear previous listener by cloning
    const fresh = searchInput.cloneNode(true);
    searchInput.parentNode.replaceChild(fresh, searchInput);
    fresh.addEventListener("input", e => renderCards(e.target.value));
  }

  return board;
}