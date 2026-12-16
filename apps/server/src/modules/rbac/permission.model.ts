import { Schema, model } from 'mongoose';

const permissionSchema = new Schema({
  key: { type: String, required: true, unique: true, immutable: true },
  resource: { type: String, required: true },
  action: { type: String, required: true },
  description: { type: String, required: true },
}, { timestamps: true, collection: 'permissions' });

export const PermissionModel = model('Permission', permissionSchema);

export const permissionCatalog = [
  ['tenant.read', 'tenant', 'read', 'View restaurant profile and settings'],
  ['tenant.update', 'tenant', 'update', 'Update restaurant profile and settings'],
  ['branch.read', 'branch', 'read', 'View authorized branches'],
  ['branch.create', 'branch', 'create', 'Create branches'],
  ['branch.update', 'branch', 'update', 'Update branches'],
  ['branch.delete', 'branch', 'delete', 'Archive branches'],
  ['role.read', 'role', 'read', 'View roles and permissions'],
  ['role.create', 'role', 'create', 'Create roles'],
  ['role.update', 'role', 'update', 'Update roles'],
  ['role.delete', 'role', 'delete', 'Delete custom roles'],
  ['subscription.read', 'subscription', 'read', 'View plan and subscription'],
  ['subscription.manage', 'subscription', 'manage', 'Change subscription plan'],
  ['user.read', 'user', 'read', 'View team members'],
  ['user.invite', 'user', 'invite', 'Invite team members'],
  ['user.manage', 'user', 'manage', 'Manage team access'],
  ['catalog.read', 'catalog', 'read', 'View products, categories, and menus'],
  ['catalog.manage', 'catalog', 'manage', 'Manage products, categories, and menus'],
  ['table.read', 'table', 'read', 'View dining tables'],
  ['table.manage', 'table', 'manage', 'Manage dining tables'],
  ['order.read', 'order', 'read', 'View branch orders and invoices'],
  ['order.create', 'order', 'create', 'Create and update POS orders'],
  ['order.manage', 'order', 'manage', 'Cancel orders and collect payments'],
  ['kitchen.read', 'kitchen', 'read', 'View kitchen tickets and stations'],
  ['kitchen.manage', 'kitchen', 'manage', 'Route kitchen tickets and update preparation status'],
  ['table.reserve', 'table', 'reserve', 'Create and manage table reservations'],
  ['table.seat', 'table', 'seat', 'Seat guests at reserved tables'],
  ['inventory.read', 'inventory', 'read', 'View inventory, recipes, and stock movements'],
  ['inventory.manage', 'inventory', 'manage', 'Manage ingredients, recipes, and stock movements'],
  ['customer.read', 'customer', 'read', 'View customer profiles and loyalty history'],
  ['customer.manage', 'customer', 'manage', 'Manage customer profiles and loyalty points'],
  ['staff.read', 'staff', 'read', 'View staff, shifts, and attendance'],
  ['staff.manage', 'staff', 'manage', 'Manage staff members and shifts'],
  ['attendance.manage', 'attendance', 'manage', 'Record staff attendance'],
  ['expense.read', 'expense', 'read', 'View operating expenses'],
  ['expense.manage', 'expense', 'manage', 'Record operating expenses'],
  ['report.read', 'report', 'read', 'View operational and financial reports'],
  ['integration.manage', 'integration', 'manage', 'Send customer messages and manage provider workflows'],
] as const;

export const permissionKeys = permissionCatalog.map(([key]) => key);
