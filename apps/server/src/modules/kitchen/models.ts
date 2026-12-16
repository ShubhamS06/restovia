import { Schema, model } from 'mongoose';

const stationSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  categoryIds: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  isDefault: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { timestamps: true, collection: 'kitchen_stations' });
stationSchema.index({ tenantId: 1, branchId: 1, name: 1 }, { unique: true });

const kotItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  notes: { type: String, default: '', maxlength: 300 },
  status: { type: String, enum: ['queued', 'preparing', 'ready', 'served', 'cancelled'], default: 'queued' },
}, { _id: true });

const ticketSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  orderNumber: { type: String, required: true },
  tableName: { type: String, default: '' },
  ticketNumber: { type: String, required: true },
  stationId: { type: Schema.Types.ObjectId, ref: 'KitchenStation', default: null },
  stationName: { type: String, required: true },
  items: { type: [kotItemSchema], required: true },
  status: { type: String, enum: ['queued', 'preparing', 'ready', 'served', 'cancelled'], default: 'queued', index: true },
  notes: { type: String, default: '', maxlength: 500 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startedAt: { type: Date, default: null },
  readyAt: { type: Date, default: null },
  servedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'kitchen_tickets' });
ticketSchema.index({ tenantId: 1, orderId: 1, stationId: 1 }, { unique: true });
ticketSchema.index({ tenantId: 1, branchId: 1, status: 1, createdAt: 1 });

export const KitchenStationModel = model('KitchenStation', stationSchema);
export const KitchenTicketModel = model('KitchenTicket', ticketSchema);
