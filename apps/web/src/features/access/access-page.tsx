import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiDelete, apiGet, apiPost, ApiError } from "@/services/api";
import { useAuth } from "@/features/auth/auth-context";

type Role = {
  _id: string;
  name: string;
  key: string;
  description: string;
  permissions: string[];
  allBranches: boolean;
  isSystem: boolean;
};
type Permission = {
  key: string;
  resource: string;
  action: string;
  description: string;
};
type Member = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  branchIds: string[];
};
type Branch = { _id: string; name: string; code: string };

export function AccessPage() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([
    "branch.read",
  ]);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [branchIds, setBranchIds] = useState<string[]>([]);
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const canReadRoles = Boolean(
    user?.permissions.includes("*") || user?.permissions.includes("role.read"),
  );
  const canManageRoles = Boolean(
    user?.permissions.includes("*") ||
    user?.permissions.includes("role.create"),
  );
  const canInvite = Boolean(
    user?.permissions.includes("*") ||
    user?.permissions.includes("user.invite"),
  );
  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const result = await Promise.all([
        apiGet<Member[]>("/users"),
        apiGet<Branch[]>("/branches"),
        canReadRoles ? apiGet<Role[]>("/rbac/roles") : Promise.resolve([]),
        canReadRoles
          ? apiGet<Permission[]>("/rbac/permissions")
          : Promise.resolve([]),
      ]);
      setMembers(result[0]);
      setBranches(result[1]);
      setRoles(result[2]);
      setPermissions(result[3]);
      setRoleId((current) => current || result[2][0]?._id || "");
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Could not load team access.",
      );
    }
  }, [user, canReadRoles]);
  useEffect(() => {
    void load();
  }, [load]);
  const togglePermission = (key: string) =>
    setSelectedPermissions((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  const createRole = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiPost("/rbac/roles", {
        name,
        description,
        permissions: selectedPermissions,
        allBranches: false,
      });
      setName("");
      setDescription("");
      setNotice("Role created.");
      await load();
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : "Could not create role.",
      );
    } finally {
      setBusy(false);
    }
  };
  const deleteRole = async (role: Role) => {
    if (!window.confirm(`Delete ${role.name}?`)) return;
    setError("");
    try {
      await apiDelete(`/rbac/roles/${role._id}`);
      setNotice("Role deleted.");
      await load();
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : "Could not delete role.",
      );
    }
  };
  const toggleBranch = (id: string) =>
    setBranchIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  const invite = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInviteUrl("");
    try {
      const result = await apiPost<{ developmentVerificationUrl?: string }>(
        "/users/invitations",
        { email, roleId, branchIds },
      );
      setInviteUrl(result.developmentVerificationUrl ?? "");
      setNotice(
        result.developmentVerificationUrl
          ? "Invitation created. Use the development link below."
          : "Invitation email sent.",
      );
      setEmail("");
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Could not create the invitation.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="management-page">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">PEOPLE & PERMISSIONS</span>
          <h1>Team & access</h1>
          <p>
            Define workspace roles, choose permissions, and invite teammates
            into specific branches.
          </p>
        </div>
        <span className="count-chip">{members.length} members</span>
      </div>
      {error && <div className="form-error page-error">{error}</div>}
      {notice && <div className="form-notice">{notice}</div>}
      <section className="management-panel">
        <div className="management-panel-head">
          <div>
            <h2>Team members</h2>
            <p>
              Membership and branch scope are enforced by the API on every
              request.
            </p>
          </div>
        </div>
        <div className="data-list">
          {members.map((member) => (
            <div className="data-row" key={member.id}>
              <div className="member-avatar">
                {member.name
                  .split(" ")
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div className="member-main">
                <b>{member.name}</b>
                <span>{member.email}</span>
              </div>
              <span className="role-tag">{member.role}</span>
              <span className="verified-tag">
                {member.emailVerified ? "Verified" : "Unverified"}
              </span>
              <small>
                {member.branchIds.length
                  ? `${member.branchIds.length} assigned branch${member.branchIds.length > 1 ? "es" : ""}`
                  : "All branches"}
              </small>
            </div>
          ))}
        </div>
      </section>
      {canReadRoles && (
        <section className="management-panel">
          <div className="management-panel-head">
            <div>
              <h2>Roles</h2>
              <p>
                Permissions are checked server-side; built-in Owner and Manager
                roles stay protected.
              </p>
            </div>
          </div>
          <div className="role-grid">
            {roles.map((role) => (
              <article className="role-card" key={role._id}>
                <div>
                  <b>{role.name}</b>
                  {role.isSystem && (
                    <span className="system-tag">Built in</span>
                  )}
                </div>
                <p>{role.description || "Custom workspace role"}</p>
                <small>
                  {role.permissions.includes("*")
                    ? "All permissions"
                    : `${role.permissions.length} permission${role.permissions.length === 1 ? "" : "s"}`}{" "}
                  · {role.allBranches ? "All branches" : "Assigned branches"}
                </small>
                {!role.isSystem && (
                  <button
                    className="text-button danger-text"
                    onClick={() => void deleteRole(role)}
                  >
                    Delete role
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {canManageRoles && canReadRoles && (
        <section className="management-panel">
          <div className="management-panel-head">
            <div>
              <h2>Create a role</h2>
              <p>You can only grant permissions your own role holds.</p>
            </div>
          </div>
          <form className="stack-form" onSubmit={createRole}>
            <div className="management-form-grid">
              <label>
                Role name
                <input
                  required
                  minLength={2}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label>
                Description
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            </div>
            <div className="permission-grid">
              {permissions.map((permission) => (
                <label key={permission.key} className="permission-choice">
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(permission.key)}
                    onChange={() => togglePermission(permission.key)}
                  />
                  <span>
                    <b>{permission.key}</b>
                    <small>{permission.description}</small>
                  </span>
                </label>
              ))}
            </div>
            <button
              className="primary-action"
              disabled={busy || selectedPermissions.length === 0}
            >
              {busy ? "Creating…" : "Create role"}
            </button>
          </form>
        </section>
      )}
      {canInvite && canReadRoles && (
        <section className="management-panel">
          <div className="management-panel-head">
            <div>
              <h2>Invite a teammate</h2>
              <p>
                Invitation links expire after seven days and can be accepted
                once.
              </p>
            </div>
          </div>
          <form className="stack-form" onSubmit={invite}>
            <div className="management-form-grid">
              <label>
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label>
                Role
                <select
                  required
                  value={roleId}
                  onChange={(event) => setRoleId(event.target.value)}
                >
                  {roles.map((role) => (
                    <option key={role._id} value={role._id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="assignment-list">
              <b>Branch assignment</b>
              {branches.map((branch) => (
                <label key={branch._id}>
                  <input
                    type="checkbox"
                    checked={branchIds.includes(branch._id)}
                    onChange={() => toggleBranch(branch._id)}
                  />
                  {branch.name} <small>{branch.code}</small>
                </label>
              ))}
            </div>
            <button className="primary-action" disabled={busy || !roleId}>
              {busy ? "Creating invite…" : "Create invitation"}
            </button>
            {inviteUrl && (
              <div className="dev-link">
                <span>Development invite link</span>
                <a href={inviteUrl}>{inviteUrl}</a>
              </div>
            )}
          </form>
        </section>
      )}
    </main>
  );
}
