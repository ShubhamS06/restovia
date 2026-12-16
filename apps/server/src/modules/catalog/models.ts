import { Schema, model } from 'mongoose';

const categorySchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: '', maxlength: 300 },
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true, collection: 'categories' });
categorySchema.index({ tenantId: 1, name: 1 }, { unique: true });

const productSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  description: { type: String, default: '', maxlength: 500 },
  pricePaise: { type: Number, required: true, min: 0 },
  gstRateBps: { type: Number, required: true, default: 500, enum: [0, 500, 1200, 1800, 2800] },
  foodType: { type: String, enum: ['veg', 'non-veg', 'egg'], default: 'veg' },
  available: { type: Boolean, default: true },
  isBestseller: { type: Boolean, default: false },
  imageUrl: { type: String, default: '', maxlength: 1000 },
  imageStorageProvider: { type: String, enum: ['local', 'url', 'imagekit'], default: 'url' },
  imageStorageKey: { type: String, default: '', maxlength: 500 },
}, { timestamps: true, collection: 'products' });
productSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
productSchema.index({ tenantId: 1, categoryId: 1, available: 1 });

const menuSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  branchIds: [{ type: Schema.Types.ObjectId, ref: 'Branch' }],
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  active: { type: Boolean, default: true },
  startsAt: { type: String, default: '00:00' },
  endsAt: { type: String, default: '23:59' },
}, { timestamps: true, collection: 'menus' });
menuSchema.index({ tenantId: 1, name: 1 }, { unique: true });

export const CategoryModel = model('Category', categorySchema);
export const ProductModel = model('Product', productSchema);
export const MenuModel = model('Menu', menuSchema);
