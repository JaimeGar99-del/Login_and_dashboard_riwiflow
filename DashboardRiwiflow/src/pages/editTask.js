import { authStore, getTaskById, updateTask } from "../credentials.js";
import { users, invalidateTasks } from "../store.js";
import { can } from "../permissions.js";
import { Toast, escHtml } from "../components.js";
import { navigateTo } from "../router.js";
import { buildInlineFormPage } from "./_shell.js";

const STATUSES = ["todo", "in progress", "in review", "done"];

/**
 * Route: /edit-task/:id
 * Params injected by router: { id }
 */
export async function editTaskPage({ id } = {}) {
  if (!id) { navigateTo("/dashboard"); return; }

  const currentUser = authStore.getUser();
  const [task, userList] = await Promise.all([getTaskById(id), users()]);

  if (!task) { navigateTo("/dashboard"); return; }

  const assigned     = userList.find(u => String(u.id) === String(task.userId));
  const taskResource = { userId: task.userId, assignedRole: assigned?.role };

  if (!can(currentUser, "edit", taskResource)) {
    navigateTo("/dashboard");
    return;
  }

  const isAdmin  = currentUser.role === "admin";
  const isModder = currentUser.role === "modder";
  const canEditAll = isAdmin || isModder;   // both get title + assignee fields
  const formArea = buildInlineFormPage("Edit Task", "Update the task information below");

  formArea.innerHTML = `
    <div class="w-full max-w-[520px]">
      <div class="bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant rounded-xl p-xl space-y-lg shadow-sm">

        <div class="space-y-xs">
          <h3 class="font-title-sm text-title-sm text-on-surface">Task details</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            ${isAdmin ? "You can update all fields as admin." : isModder ? "You can update all fields as modder." : "You can update description and status."}
          </p>
        </div>

        <div class="border-t border-outline-variant"></div>

        <form id="editForm" class="space-y-lg">

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Title</label>
            <input id="title" type="text" value="${escHtml(task.title)}" ${!canEditAll ? "disabled" : ""} required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all disabled:opacity-50 disabled:cursor-not-allowed" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Description</label>
            <textarea id="description" rows="4"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all resize-none">${escHtml(task.description)}</textarea>
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Status</label>
            <select id="status"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all">
              ${STATUSES.map(s => `<option value="${s}" ${task.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>

          ${canEditAll ? `
          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Assigned to</label>
            <select id="userId"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all">
              ${userList
                // Modders can only assign to non-admins
                .filter(u => isAdmin || u.role !== "admin")
                .map(u => `<option value="${u.id}" ${String(u.id) === String(task.userId) ? "selected" : ""}>${escHtml(u.name)} (${u.role})</option>`).join("")}
            </select>
          </div>` : ""}

          <div class="border-t border-outline-variant"></div>

          <div class="flex gap-md justify-end">
            <button type="button" id="cancelBtn"
                    class="px-lg py-sm border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors">
              Cancel
            </button>
            <button type="submit"
                    class="px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all active:scale-[0.98] flex items-center gap-sm">
              <span class="material-symbols-outlined text-[18px]">save</span>
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>`;

  document.getElementById("cancelBtn").addEventListener("click", () => navigateTo("/dashboard"));

  document.getElementById("editForm").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector("[type=submit]");
    btn.disabled    = true;
    btn.textContent = "Saving…";

    const patch = {
      description: document.getElementById("description").value.trim(),
      status:      document.getElementById("status").value,
    };

    if (canEditAll) {
      patch.title  = document.getElementById("title").value.trim();
      patch.userId = document.getElementById("userId").value;
    }

    try {
      await updateTask(id, patch);
      invalidateTasks();
      Toast.show("Task updated.", "success");
      navigateTo("/dashboard");
    } catch (err) {
      Toast.show(err.message, "error");
      btn.disabled = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">save</span> Save Changes`;
    }
  });
}