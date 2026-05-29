import { authStore, getUserById, updateUser, getUsers } from "../credentials.js";
import { invalidateUsers } from "../store.js";
import { can } from "../permissions.js";
import { Toast, escHtml } from "../components.js";
import { navigateTo } from "../router.js";
import { buildInlineFormPage } from "./_shell.js";

/**
 * Route: /edit-user/:id
 */
export async function editUserPage({ id } = {}) {
  if (!id) { navigateTo("/users"); return; }

  const currentUser = authStore.getUser();
  const targetUser  = await getUserById(id);

  if (!targetUser) { navigateTo("/users"); return; }

  if (!can(currentUser, "edit", targetUser)) {
    navigateTo("/users");
    return;
  }

  const isAdmin  = currentUser.role === "admin";
  const isModder = currentUser.role === "modder";
  const isSelf   = String(currentUser.id) === String(id);
  const canEditRole = isAdmin || isModder;  // modder can change roles too (non-admin only)

  const formArea = buildInlineFormPage("Edit User", "Update the user's information", "/users");

  formArea.innerHTML = `
    <div class="w-full max-w-[520px]">
      <div class="bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant rounded-xl p-xl space-y-lg shadow-sm">

        <div class="space-y-xs">
          <h3 class="font-title-sm text-title-sm text-on-surface">User details</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            ${isModder ? "You can edit name, email, and password of coders." : "Update the user information below."}
          </p>
        </div>

        <div class="border-t border-outline-variant"></div>

        <form id="editUserForm" class="space-y-lg">

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Full Name</label>
            <input id="name" type="text" value="${escHtml(targetUser.name)}" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Email</label>
            <input id="email" type="email" value="${escHtml(targetUser.email)}" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">
              New Password
              <span class="text-outline font-normal">(leave blank to keep current)</span>
            </label>
            <input id="password" type="password" placeholder="••••••••"
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all placeholder:text-outline" />
          </div>

          ${canEditRole ? `
          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Role</label>
            <select id="role" ${isSelf ? "disabled" : ""}
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all disabled:opacity-50 disabled:cursor-not-allowed">
              <option value="coder"  ${targetUser.role === "coder"  ? "selected" : ""}>Coder</option>
              <option value="modder" ${targetUser.role === "modder" ? "selected" : ""}>Modder</option>
              ${isAdmin ? `<option value="admin" ${targetUser.role === "admin" ? "selected" : ""}>Admin</option>` : ""}
            </select>
            ${isSelf ? `<p class="font-body-sm text-body-sm text-outline">You cannot change your own role.</p>` : ""}
          </div>` : ""}

          <p class="text-error font-body-sm text-body-sm min-h-[16px]" id="editUserError"></p>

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

  document.getElementById("cancelBtn").addEventListener("click", () => navigateTo("/users"));

  document.getElementById("editUserForm").addEventListener("submit", async e => {
    e.preventDefault();
    const errorEl = document.getElementById("editUserError");
    errorEl.textContent = "";

    const btn = e.target.querySelector("[type=submit]");
    btn.disabled    = true;
    btn.textContent = "Saving…";

    const patch = {
      name:  document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
    };

    const pw = document.getElementById("password").value.trim();
    if (pw) patch.password = pw;
    if (canEditRole && !isSelf) patch.role = document.getElementById("role").value;

    try {
      const allUsers = await getUsers();
      const conflict = allUsers.find(u => u.email === patch.email && String(u.id) !== String(id));
      if (conflict) {
        errorEl.textContent = "That email is already in use by another account.";
        btn.disabled  = false;
        btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">save</span> Save Changes`;
        return;
      }

      await updateUser(id, patch);
      invalidateUsers();

      if (isSelf) authStore.setUser({ ...currentUser, ...patch });
      Toast.show("User updated.", "success");
      navigateTo("/users");
    } catch (err) {
      Toast.show(err.message, "error");
      btn.disabled  = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">save</span> Save Changes`;
    }
  });
}