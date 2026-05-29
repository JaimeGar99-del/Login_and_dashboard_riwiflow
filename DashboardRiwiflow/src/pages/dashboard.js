import { tasks, users } from "../store.js";
import { KanbanBoard } from "../components.js";
import { getOrBuildShell, updateNavHighlight } from "./_shell.js";

export async function dashboardPage() {
  const content = getOrBuildShell();
  updateNavHighlight();

  content.innerHTML = `
    <div class="flex-1 flex flex-col px-gutter py-md overflow-hidden h-full">
      <div class="flex items-center justify-between mb-md shrink-0">
        <div>
          <h2 class="font-headline-md text-headline-md text-on-surface">Project Board</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant">Drag cards between columns to update status</p>
        </div>
      </div>
      <div id="boardContainer" class="flex-1 overflow-hidden"></div>
    </div>`;

  await loadBoard(document.getElementById("boardContainer"));
}

async function loadBoard(container) {
  container.innerHTML = `
    <div class="flex items-center justify-center h-full text-on-surface-variant">
      <span class="material-symbols-outlined animate-spin mr-2">progress_activity</span>
      Loading…
    </div>`;

  const [taskList, userList] = await Promise.all([
    tasks(true),   // always fresh on dashboard load
    users(),
  ]);

  container.innerHTML = "";
  container.appendChild(
    KanbanBoard(taskList, userList, () => loadBoard(container))
  );
}