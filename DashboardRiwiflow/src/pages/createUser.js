import { createUser, getUsers } from "../credentials.js";
import { authStore } from "../credentials.js";
import { invalidateUsers } from "../store.js";
import { Toast, escHtml } from "../components.js";
import { navigateTo } from "../router.js";
import { buildInlineFormPage } from "./_shell.js";

export async function createUserPage() {
  const currentUser = authStore.getUser();
  const isModder    = currentUser.role === "modder";

  const formArea = buildInlineFormPage("Create New User", "Add a new member to the team", "/users");

  formArea.innerHTML = `
    <div class="w-full max-w-[520px]">
      <div class="bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant rounded-xl p-xl space-y-lg shadow-sm">

        <div class="space-y-xs">
          <h3 class="font-title-sm text-title-sm text-on-surface">User details</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">Fill in the information below to create the user.</p>
        </div>

        <div class="border-t border-outline-variant"></div>

        <form id="createUserForm" class="space-y-lg">

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Full Name</label>
            <input id="name" type="text" placeholder="John Doe" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all placeholder:text-outline" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Email</label>
            <input id="email" type="email" placeholder="user@company.com" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all placeholder:text-outline" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Password</label>
            <input id="password" type="password" placeholder="••••••••" required
              class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all placeholder:text-outline" />
          </div>

          <div class="space-y-sm">
            <label class="font-label-md text-label-md text-on-surface">Role</label>
            ${isModder
              ? `<input type="hidden" id="role" value="coder" />
                 <div class="w-full px-md py-md bg-surface-container border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface-variant">
                   Coder <span class="ml-2 text-outline font-body-sm">(modders can only create coders)</span>
                 </div>`
              : `<select id="role"
                   class="w-full px-md py-md bg-white border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface input-focus-ring transition-all">
                   <option value="coder">Coder</option>
                   <option value="modder">Modder</option>
                   <option value="admin">Admin</option>
                 </select>`
            }
          </div>

          <p class="text-error font-body-sm text-body-sm min-h-[16px]" id="userFormError"></p>

          <div class="border-t border-outline-variant"></div>

          <div class="flex gap-md justify-end">
            <button type="button" id="cancelBtn"
                    class="px-lg py-sm border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors">
              Cancel
            </button>
            <button type="submit"
                    class="px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-all active:scale-[0.98] flex items-center gap-sm">
              <span class="material-symbols-outlined text-[18px]">person_add</span>
              Create User
            </button>
          </div>
        </form>
      </div>
    </div>`;

  document.getElementById("cancelBtn").addEventListener("click", () => navigateTo("/users"));

  document.getElementById("createUserForm").addEventListener("submit", async e => {
    e.preventDefault();
    const errorEl = document.getElementById("userFormError");
    errorEl.textContent = "";

    const btn = e.target.querySelector("[type=submit]");
    btn.disabled    = true;
    btn.textContent = "Creating…";

    const name     = document.getElementById("name").value.trim();
    const email    = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const role     = document.getElementById("role").value;

    // Server-side style guard: modders can only create coders
    if (isModder && role !== "coder") {
      errorEl.textContent = "You can only create coder accounts.";
      btn.disabled  = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">person_add</span> Create User`;
      return;
    }

    try {
      const existing = await getUsers();
      if (existing.some(u => u.email === email)) {
        errorEl.textContent = "A user with this email already exists.";
        btn.disabled  = false;
        btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">person_add</span> Create User`;
        return;
      }

      await createUser({ name, email, password, role });
      invalidateUsers();
      Toast.show("User created.", "success");
      navigateTo("/users");
    } catch (err) {
      Toast.show(err.message, "error");
      btn.disabled  = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">person_add</span> Create User`;
    }
  });
}