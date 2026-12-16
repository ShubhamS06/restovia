import { AppError } from '../../common/errors.js';
import { UserModel } from '../auth/user.model.js';
import type { AuthContext } from '../auth/auth.types.js';
import { PermissionModel, permissionKeys } from './permission.model.js';
import { RoleModel } from './role.model.js';

function assertPermissionAssignment(auth: AuthContext, requested: string[]) {
  if (requested.some((permission) => !new Set<string>(permissionKeys).has(permission))) throw new AppError(400, 'UNKNOWN_PERMISSION', 'One or more permissions are not supported.');
  if (!auth.permissions.includes('*') && requested.some((permission) => !auth.permissions.includes(permission))) throw new AppError(403, 'PERMISSION_ESCALATION', 'You cannot grant permissions you do not hold.');
}

function roleKey(name: string) {
  return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

export async function listPermissions() {
  return PermissionModel.find({}).select('key resource action description').sort({ resource: 1, action: 1 }).lean();
}

export async function listRoles(auth: AuthContext) {
  return RoleModel.find({ tenantId: auth.tenantId }).select('name key description permissions allBranches isSystem createdAt updatedAt').sort({ isSystem: -1, name: 1 }).lean();
}

export async function createRole(auth: AuthContext, input: { name: string; description?: string; permissions: string[]; allBranches: boolean }) {
  assertPermissionAssignment(auth, input.permissions);
  if (input.allBranches && !auth.allBranches) throw new AppError(403, 'BRANCH_SCOPE_ESCALATION', 'You cannot create an all-branches role.');
  const key = roleKey(input.name);
  if (!key) throw new AppError(400, 'INVALID_ROLE_NAME', 'Enter a role name containing letters or numbers.');
  return RoleModel.create({ ...input, tenantId: auth.tenantId, key, isSystem: false });
}

export async function updateRole(auth: AuthContext, roleId: string, input: { name?: string; description?: string; permissions?: string[]; allBranches?: boolean }) {
  if (input.permissions) assertPermissionAssignment(auth, input.permissions);
  if (input.allBranches === true && !auth.allBranches) throw new AppError(403, 'BRANCH_SCOPE_ESCALATION', 'You cannot assign access to every branch.');
  const update = { ...input, ...(input.name ? { key: roleKey(input.name) } : {}) };
  const role = await RoleModel.findOneAndUpdate({ _id: roleId, tenantId: auth.tenantId, isSystem: false }, { $set: update }, { new: true, runValidators: true });
  if (!role) throw new AppError(404, 'CUSTOM_ROLE_NOT_FOUND', 'Custom role not found.');
  return role;
}

export async function deleteRole(auth: AuthContext, roleId: string) {
  const role = await RoleModel.findOne({ _id: roleId, tenantId: auth.tenantId, isSystem: false });
  if (!role) throw new AppError(404, 'CUSTOM_ROLE_NOT_FOUND', 'Custom role not found.');
  const inUse = await UserModel.exists({ 'memberships.tenantId': auth.tenantId, 'memberships.roleId': role._id, 'memberships.status': 'active' });
  if (inUse) throw new AppError(409, 'ROLE_IN_USE', 'A role assigned to active team members cannot be deleted.');
  await role.deleteOne();
  return { id: role.id, deleted: true };
}
