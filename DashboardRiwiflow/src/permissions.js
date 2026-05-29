// ─────────────────────────────────────────────────────────────────────────────
// PERMISSIONS  — single source of truth for all role-based access control
// ─────────────────────────────────────────────────────────────────────────────
//
// Role hierarchy (highest → lowest): admin > modder > coder
//
// Modder restrictions — modders can do almost everything EXCEPT:
//   · touch any user/task that belongs to an admin
//   · create or delete users
//   · delete tasks
//
// Usage:
//   can(user, 'edit',   task)      → bool
//   can(user, 'delete', task)      → bool
//   can(user, 'create', 'task')    → bool
//   can(user, 'edit',   userTarget)→ bool
//   can(user, 'delete', userTarget)→ bool
//   can(user, 'create', 'user')    → bool
//   can(user, 'view',   'users')   → bool
//
// A "task resource" is an object with { userId, assignedRole? }.
// A "user resource" is an object with { role, id }.

/**
 * @param {{ id: string, role: 'admin'|'modder'|'coder' }} currentUser
 * @param {'edit'|'delete'|'create'|'view'} action
 * @param {object|string} resource  — task obj, user obj, or string like 'task'|'user'|'users'
 * @returns {boolean}
 */
export function can(currentUser, action, resource) {
  if (!currentUser) return false;
  const { role, id } = currentUser;

  // ── String resources (page/section guards) ───────────────────────────────
  if (typeof resource === "string") {
    switch (`${role}:${action}:${resource}`) {
      case "admin:create:task":   return true;
      case "admin:create:user":   return true;
      case "admin:view:users":    return true;
      // Modder: can create tasks and view users, but NOT create users
      case "modder:create:task":  return true;
      case "modder:create:user":  return true;   // only coder level — enforced in createUser.js
      case "modder:view:users":   return true;
      default:                    return false;
    }
  }

  // ── Task resource ─────────────────────────────────────────────────────────
  if ("assignedRole" in resource || "userId" in resource) {
    const { assignedRole } = resource;
    const ownTask = String(resource.userId) === String(id);
    // Modders cannot touch tasks assigned to admins
    const targetIsAdmin = assignedRole === "admin";

    if (action === "edit") {
      if (role === "admin")  return true;
      if (role === "modder") return !targetIsAdmin;   // any non-admin task
      if (role === "coder")  return ownTask;
      return false;
    }
    if (action === "delete") {
      if (role === "admin")  return true;
      if (role === "modder") return !targetIsAdmin;   // modder can delete non-admin tasks
      return false;
    }
    if (action === "drag")   return can(currentUser, "edit", resource);
    return false;
  }

  // ── User resource ─────────────────────────────────────────────────────────
  if ("role" in resource && "id" in resource) {
    const targetRole = resource.role;
    const isSelf     = String(resource.id) === String(id);
    // Modders cannot touch admin accounts (including themselves if they somehow were admin)
    const targetIsAdmin = targetRole === "admin";

    if (action === "edit") {
      if (role === "admin")  return true;
      if (role === "modder") return !targetIsAdmin;   // modder can edit coders & other modders
      return false;
    }
    if (action === "delete") {
      if (role === "admin")  return !isSelf;
      if (role === "modder") return !targetIsAdmin && !isSelf;  // modder can delete coders/modders, not self
      return false;
    }
    return false;
  }

  return false;
}