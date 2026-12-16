import { Schema, model } from 'mongoose';

const ingredientSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, name: { type: String, required: true, trim: true, maxlength: 100 }, sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 }, unit: { type: String, required: true, enum: ['g', 'kg', 'ml', 'l', 'each'] }, active: { type: Boolean, default: true } }, { timestamps: true, collection: 'ingredients' });
ingredientSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
const branchStockSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true }, quantity: { type: Number, required: true, min: 0, default: 0 }, reorderLevel: { type: Number, required: true, min: 0, default: 0 }, unitCostPaise: { type: Number, required: true, min: 0, default: 0 } }, { timestamps: true, collection: 'branch_stock' });
branchStockSchema.index({ tenantId: 1, branchId: 1, ingredientId: 1 }, { unique: true });
const recipeSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true }, ingredients: [{ ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true }, quantity: { type: Number, required: true, min: 0.0001 } }] }, { timestamps: true, collection: 'recipes' });
recipeSchema.index({ tenantId: 1, productId: 1 }, { unique: true });
const stockMovementSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true }, kind: { type: String, enum: ['opening', 'purchase', 'adjustment', 'waste', 'sale', 'return'], required: true }, quantityDelta: { type: Number, required: true }, unitCostPaise: { type: Number, default: 0 }, note: { type: String, default: '', maxlength: 300 }, orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null }, createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true } }, { timestamps: true, collection: 'stock_movements' });
stockMovementSchema.index({ tenantId: 1, branchId: 1, createdAt: -1 });
stockMovementSchema.index({ tenantId: 1, orderId: 1, ingredientId: 1, kind: 1 }, { unique: true, partialFilterExpression: { orderId: { $type: 'objectId' }, kind: 'sale' } });

const customerSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, name: { type: String, required: true, trim: true, maxlength: 120 }, phone: { type: String, required: true, trim: true, maxlength: 30 }, email: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 }, points: { type: Number, default: 0, min: 0 }, lifetimeSpendPaise: { type: Number, default: 0, min: 0 } }, { timestamps: true, collection: 'customers' });
customerSchema.index({ tenantId: 1, phone: 1 }, { unique: true });
const loyaltySchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true }, pointsDelta: { type: Number, required: true }, reason: { type: String, enum: ['earned', 'redeemed', 'adjustment'], required: true }, orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null }, note: { type: String, default: '', maxlength: 200 }, createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true } }, { timestamps: true, collection: 'loyalty_movements' });
loyaltySchema.index({ tenantId: 1, orderId: 1, reason: 1 }, { unique: true, partialFilterExpression: { orderId: { $type: 'objectId' }, reason: 'earned' } });

const staffSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, name: { type: String, required: true, trim: true, maxlength: 120 }, phone: { type: String, default: '', trim: true, maxlength: 30 }, email: { type: String, default: '', lowercase: true, trim: true, maxlength: 254 }, jobTitle: { type: String, required: true, trim: true, maxlength: 80 }, hourlyRatePaise: { type: Number, default: 0, min: 0 }, active: { type: Boolean, default: true } }, { timestamps: true, collection: 'staff' });
staffSchema.index({ tenantId: 1, branchId: 1, active: 1 });
const shiftSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, staffId: { type: Schema.Types.ObjectId, ref: 'Staff', required: true }, startsAt: { type: Date, required: true }, endsAt: { type: Date, required: true }, status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' }, notes: { type: String, default: '', maxlength: 300 } }, { timestamps: true, collection: 'staff_shifts' });
shiftSchema.index({ tenantId: 1, branchId: 1, startsAt: 1 });
const attendanceSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, staffId: { type: Schema.Types.ObjectId, ref: 'Staff', required: true }, shiftId: { type: Schema.Types.ObjectId, ref: 'StaffShift', default: null }, clockInAt: { type: Date, required: true }, clockOutAt: { type: Date, default: null }, note: { type: String, default: '', maxlength: 300 } }, { timestamps: true, collection: 'attendance' });
attendanceSchema.index({ tenantId: 1, staffId: 1, clockInAt: -1 });
attendanceSchema.index({ tenantId: 1, staffId: 1 }, { unique: true, partialFilterExpression: { clockOutAt: null } });
const expenseSchema = new Schema({ tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true }, branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true }, category: { type: String, required: true, trim: true, maxlength: 80 }, amountPaise: { type: Number, required: true, min: 1 }, spentAt: { type: Date, required: true }, vendor: { type: String, default: '', trim: true, maxlength: 120 }, description: { type: String, default: '', trim: true, maxlength: 300 }, createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true } }, { timestamps: true, collection: 'expenses' });
expenseSchema.index({ tenantId: 1, branchId: 1, spentAt: -1 });

export const IngredientModel = model('Ingredient', ingredientSchema);
export const BranchStockModel = model('BranchStock', branchStockSchema);
export const RecipeModel = model('Recipe', recipeSchema);
export const StockMovementModel = model('StockMovement', stockMovementSchema);
export const CustomerModel = model('Customer', customerSchema);
export const LoyaltyMovementModel = model('LoyaltyMovement', loyaltySchema);
export const StaffModel = model('Staff', staffSchema);
export const ShiftModel = model('StaffShift', shiftSchema);
export const AttendanceModel = model('Attendance', attendanceSchema);
export const ExpenseModel = model('Expense', expenseSchema);
