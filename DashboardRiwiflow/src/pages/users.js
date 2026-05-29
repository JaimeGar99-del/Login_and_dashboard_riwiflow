import { authStore, deleteUser } from "../credentials.js";
import { users, invalidateUsers } from "../store.js";
import { can } from "../permissions.js";
import { Toast, escHtml } from "../components.js";
import { navigateTo } from "../router.js";
import { getOrBuildShell, updateNavHighlight } from "./_shell.js";

export async function usersPage() {
  const currentUser = authStore.getUser();

  const content = getOrBuildShell();
  updateNavHighlight();

  content.innerHTML = `
    <div class="flex-1 flex flex-col px-gutter py-md overflow-auto">
      <div class="flex items-center justify-between mb-md shrink-0">
        <div>
          <h2 class="font-headline-md text-headline-md text-on-surface">User Management</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant">Manage team members and roles</p>
        </div>
        ${can(currentUser, "create", "user") ? `
        <button id="createUserBtn"
                class="flex items-center gap-sm px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all active:scale-[0.98]">
          <span class="material-symbols-outlined text-[18px]">person_add</span>
          New User
        </button>` : ""}
      </div>
      <div id="usersTableArea"></div>
    </div>`;

  content.querySelector("#createUserBtn")?.addEventListener("click", () => navigateTo("/create-user"));
  await loadUsersTable(document.getElementById("usersTableArea"), currentUser);
}

async function loadUsersTable(container, currentUser) {
  container.innerHTML = `
    <div class="flex items-center justify-center h-32 text-on-surface-variant">
      <span class="material-symbols-outlined animate-spin mr-2">progress_activity</span>
      Loading…
    </div>`;

  const allUsers = await users(true);
  const visible  = currentUser.role === "admin"
    ? allUsers
    : allUsers.filter(u => u.role === "coder");

  const roleChip = role =>
    role === "admin"  ? "bg-primary-fixed text-on-primary-fixed-variant" :
    role === "modder" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" :
                        "bg-secondary-container text-on-secondary-fixed";

  container.innerHTML = `
    <div class="bg-surface border border-outline-variant rounded-xl overflow-hidden shadow-sm">
      <table class="w-full">
        <thead class="bg-surface-container-low border-b border-outline-variant">
          <tr>
            <th class="text-left px-lg py-md font-label-md text-label-md text-on-surface-variant">Name</th>
            <th class="text-left px-lg py-md font-label-md text-label-md text-on-surface-variant">Email</th>
            <th class="text-left px-lg py-md font-label-md text-label-md text-on-surface-variant">Role</th>
            <th class="text-right px-lg py-md font-label-md text-label-md text-on-surface-variant">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${visible.map(u => `
          <tr class="border-b border-outline-variant last:border-0 hover:bg-surface-container-low/50 transition-colors">
            <td class="px-lg py-md">
              <div class="flex items-center gap-sm">
                <div class="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center shrink-0">
                  <span class="font-label-sm text-on-primary-fixed-variant text-xs">
                    ${u.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <span class="font-label-md text-label-md text-on-surface">${escHtml(u.name)}</span>
                ${String(u.id) === String(currentUser.id)
                  ? `<span class="bg-primary-fixed text-on-primary-fixed-variant px-2 py-0.5 rounded-full font-label-sm text-label-sm">You</span>`
                  : ""}
              </div>
            </td>
            <td class="px-lg py-md font-body-sm text-body-sm text-on-surface-variant">${escHtml(u.email)}</td>
            <td class="px-lg py-md">
              <span class="px-2 py-0.5 rounded-full font-label-sm text-label-sm capitalize ${roleChip(u.role)}">
                ${escHtml(u.role)}
              </span>
            </td>
            <td class="px-lg py-md text-right">
              <div class="flex items-center justify-end gap-sm">
                ${can(currentUser, "edit", u) ? `
                <button class="btn-edit-user flex items-center gap-xs text-primary font-label-sm text-label-sm hover:underline" data-id="${u.id}">
                  <span class="material-symbols-outlined text-[16px]">edit</span>Edit
                </button>` : ""}
                ${can(currentUser, "delete", u) ? `
                <button class="btn-delete-user material-symbols-outlined text-[18px] text-outline hover:text-error transition-colors" data-id="${u.id}">
                  delete
                </button>` : ""}
              </div>
            </td>
          </tr>`).join("")}
        </tbody>
      </table>
      ${visible.length === 0
        ? `<p class="text-center text-on-surface-variant py-xl font-body-sm">No users to display.</p>`
        : ""}
    </div>`;

  container.querySelectorAll(".btn-edit-user").forEach(btn =>
    btn.addEventListener("click", () => navigateTo(`/edit-user/${btn.dataset.id}`))
  );

  container.querySelectorAll(".btn-delete-user").forEach(btn =>
    btn.addEventListener("click", async () => {
      try {
        await deleteUser(btn.dataset.id);
        invalidateUsers();
        Toast.show("User deleted.", "success");
        loadUsersTable(container, currentUser);
      } catch (err) {
        Toast.show(err.message, "error");
      }
    })
  );
}