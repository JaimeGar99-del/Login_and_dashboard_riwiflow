import { createTask } from "../credentials.js";
import { users, invalidateTasks } from "../store.js";
import { Toast, escHtml } from "../components.js";
import { navigateTo } from "../router.js";
import { buildInlineFormPage } from "./_shell.js";

export async function createTaskPage() {
  const formArea = buildInlineFormPage("Create New Task", "Fill in the details below to add a task to the board");
  const userList = await users();

  formArea.innerHTML = `
    <div class="w-full max-w-[520px]">
      <div class="bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant rounded-xl p-xl space-y-lg shadow-sm">

        <div class="space-y-xs">
          <h3 class="font-title-sm text-title-sm text-on-surface">Task details</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">New tasks are added to the "To Do" column.</p>
        </div>

        <div class="border-t border-outline-variant"></div>

        <form id="createForm" class="space-y-lg">

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Title</label>
            <input id="title" type="text" placeholder="e.g. Design login screen" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all placeholder:text-outline" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Description</label>
            <textarea id="description" rows="3" placeholder="Describe the task…"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all resize-none placeholder:text-outline"></textarea>
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Assign to</label>
            <select id="userId"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all">
              ${userList.map(u => `<option value="${u.id}">${escHtml(u.name)} (${u.role})</option>`).join("")}
            </select>
          </div>

          <div class="border-t border-outline-variant"></div>

          <div class="flex gap-md justify-end">
            <button type="button" id="cancelBtn"
                    class="px-lg py-sm border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors">
              Cancel
            </button>
            <button type="submit"
                    class="px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all active:scale-[0.98] flex items-center gap-sm">
              <span class="material-symbols-outlined text-[18px]">add_task</span>
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>`;

  document.getElementById("cancelBtn").addEventListener("click", () => navigateTo("/dashboard"));

  document.getElementById("createForm").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector("[type=submit]");
    btn.disabled    = true;
    btn.textContent = "Creating…";

    try {
      await createTask({
        title:       document.getElementById("title").value.trim(),
        description: document.getElementById("description").value.trim(),
        status:      "todo",
        userId:      document.getElementById("userId").value,
      });
      invalidateTasks();
      Toast.show("Task created successfully.", "success");
      navigateTo("/dashboard");
    } catch (err) {
      Toast.show(err.message, "error");
      btn.disabled = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">add_task</span> Create Task`;
    }
  });
}