import { Schema, model } from 'mongoose';

const diningTableSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 40 },
  section: { type: String, default: '', trim: true, maxlength: 60 },
  capacity: { type: Number, required: true, min: 1, max: 100 },
  active: { type: Boolean, default: true },
  state: { type: String, enum: ['available', 'occupied', 'reserved'], default: 'available' },
  qrTokenHash: { type: String, default: null, select: false },
}, { timestamps: true, collection: 'dining_tables' });
diningTableSchema.index({ tenantId: 1, branchId: 1, name: 1 }, { unique: true });

export const DiningTableModel = model('DiningTable', diningTableSchema);

const reservationSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  branchId: { type: Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  tableId: { type: Schema.Types.ObjectId, ref: 'DiningTable', required: true, index: true },
  guestName: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  guestCount: { type: Number, required: true, min: 1, max: 100 },
  startsAt: { type: Date, required: true, index: true },
  endsAt: { type: Date, required: true },
  notes: { type: String, default: '', maxlength: 500 },
  status: { type: String, enum: ['reserved', 'seated', 'cancelled', 'completed'], default: 'reserved', index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, collection: 'table_reservations' });
reservationSchema.index({ tenantId: 1, branchId: 1, startsAt: 1, status: 1 });
export const ReservationModel = model('TableReservation', reservationSchema);
