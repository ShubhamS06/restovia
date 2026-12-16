import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { TenantModel } from '../src/modules/tenants/tenant.model.js';
import { BranchModel } from '../src/modules/branches/branch.model.js';
import { CategoryModel, MenuModel, ProductModel } from '../src/modules/catalog/models.js';

const tenantId = new Types.ObjectId('6b216a809d3de4f5e077b421');
const branchId = new Types.ObjectId('6b216a809d3de4f5e077b424');
const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=82`;
const dishes = [
  ['Paneer Tikka', 'Starters', 'DEMO-PANEER-TIKKA', 220, 'char-grilled cottage cheese with mint chutney and pickled onions', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Samosa', 'Starters', 'DEMO-P8-SAMOSA', 70, 'crisp pastry filled with spiced potato and peas, served with tamarind chutney', 'veg', 5, 'photo-1601050690597-df0568f70950'],
  ['Veg Spring Rolls', 'Starters', 'DEMO-P8-SPRING-ROLLS', 160, 'golden rolls packed with crunchy seasonal vegetables and sweet chilli dip', 'veg', 5, 'photo-1544025162-d76694265947'],
  ['Chicken Tikka', 'Starters', 'DEMO-P8-CHICKEN-TIKKA', 260, 'tandoor-roasted chicken marinated with yogurt, ginger, and warming spices', 'non-veg', 5, 'photo-1555939594-58d7cb561ad1'],
  ['Chicken 65', 'Starters', 'DEMO-P8-CHICKEN-65', 240, 'crisp South Indian chicken tossed with curry leaves and green chilli', 'non-veg', 5, 'photo-1562967914-608f82629710'],
  ['Hara Bhara Kebab', 'Starters', 'DEMO-P8-HARA-BHARA', 180, 'spinach and green pea patties with coriander, mint, and a bright chutney', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Dal Makhani', 'Main Course', 'DEMO-DAL-MAKHANI', 190, 'slow-simmered black lentils finished with butter and a touch of cream', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Butter Chicken', 'Main Course', 'DEMO-P8-BUTTER-CHICKEN', 320, 'tandoor chicken in a silky tomato and butter gravy', 'non-veg', 5, 'photo-1603894584373-5ac82b2ae398'],
  ['Palak Paneer', 'Main Course', 'DEMO-P8-PALAK-PANEER', 240, 'soft cottage cheese in a gently spiced spinach gravy', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Chole Bhature', 'Main Course', 'DEMO-P8-CHOLE-BHATURE', 210, 'Punjabi chickpea curry with a puffed bhatura and onion salad', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Kadai Paneer', 'Main Course', 'DEMO-P8-KADAI-PANEER', 260, 'cottage cheese, peppers, and onions tossed in fresh kadai masala', 'veg', 5, 'photo-1547592180-85f173990554'],
  ['Egg Curry', 'Main Course', 'DEMO-P8-EGG-CURRY', 220, 'boiled eggs in a homestyle tomato, onion, and spice gravy', 'egg', 5, 'photo-1547592180-85f173990554'],
  ['Veg Biryani', 'Rice & Biryani', 'DEMO-VEG-BIRYANI', 180, 'fragrant basmati rice layered with vegetables, mint, and fried onions', 'veg', 5, 'photo-1516684732162-798a0062be99'],
  ['Chicken Dum Biryani', 'Rice & Biryani', 'DEMO-P8-CHICKEN-DUM-BIRYANI', 290, 'slow-cooked chicken and saffron basmati with raita on the side', 'non-veg', 5, 'photo-1516684732162-798a0062be99'],
  ['Paneer Biryani', 'Rice & Biryani', 'DEMO-P8-PANEER-BIRYANI', 230, 'spiced basmati layered with marinated paneer, herbs, and crisp onions', 'veg', 5, 'photo-1516684732162-798a0062be99'],
  ['Jeera Rice', 'Rice & Biryani', 'DEMO-P8-JEERA-RICE', 120, 'steamed basmati tempered with cumin and fresh coriander', 'veg', 5, 'photo-1516684732162-798a0062be99'],
  ['Steamed Rice', 'Rice & Biryani', 'DEMO-P8-STEAMED-RICE', 90, 'light, fluffy basmati rice steamed to order', 'veg', 5, 'photo-1516684732162-798a0062be99'],
  ['Masala Dosa', 'South Indian', 'DEMO-MASALA-DOSA', 120, 'crisp rice crepe with spiced potato, coconut chutney, and sambar', 'veg', 5, 'photo-1668236543090-82eba5ee5976'],
  ['Idli Sambar', 'South Indian', 'DEMO-P8-IDLI-SAMBAR', 100, 'soft steamed idlis with lentil sambar and coconut chutney', 'veg', 5, 'photo-1589301760014-d929f3979dbc'],
  ['Mysore Masala Dosa', 'South Indian', 'DEMO-P8-MYSORE-DOSA', 150, 'crisp dosa with fiery Mysore chutney and potato masala', 'veg', 5, 'photo-1668236543090-82eba5ee5976'],
  ['Medu Vada', 'South Indian', 'DEMO-P8-MEDU-VADA', 90, 'crunchy lentil doughnuts served hot with sambar and chutney', 'veg', 5, 'photo-1589301760014-d929f3979dbc'],
  ['Butter Naan', 'Breads', 'DEMO-BUTTER-NAAN', 45, 'tandoor-baked leavened bread brushed with house-made butter', 'veg', 5, 'photo-1509440159596-0249088772ff'],
  ['Garlic Naan', 'Breads', 'DEMO-P8-GARLIC-NAAN', 60, 'soft tandoor naan with roasted garlic, coriander, and butter', 'veg', 5, 'photo-1509440159596-0249088772ff'],
  ['Tandoori Roti', 'Breads', 'DEMO-P8-TANDOORI-ROTI', 35, 'whole-wheat roti baked in the clay oven', 'veg', 5, 'photo-1509440159596-0249088772ff'],
  ['Cold Coffee', 'Beverages', 'DEMO-COLD-COFFEE', 90, 'chilled creamy coffee blended fresh and topped with a light foam', 'veg', 5, 'photo-1461023058943-07fcbe16d735'],
  ['Fresh Lime Soda', 'Beverages', 'DEMO-FRESH-LIME-SODA', 70, 'fresh lime, sparkling soda, and your choice of sweet or salted', 'veg', 5, 'photo-1553530666-ba11a7da3888'],
  ['Mango Lassi', 'Beverages', 'DEMO-P8-MANGO-LASSI', 120, 'ripe mango blended with chilled yogurt and a pinch of cardamom', 'veg', 5, 'photo-1553530666-ba11a7da3888'],
  ['Gulab Jamun', 'Desserts', 'DEMO-GULAB-JAMUN', 60, 'warm milk-solid dumplings soaked in rose and cardamom syrup', 'veg', 5, 'photo-1578985545062-69928b1d9587'],
  ['Gajar Halwa', 'Desserts', 'DEMO-P8-GAJAR-HALWA', 110, 'slow-cooked carrot pudding with nuts and a little ghee', 'veg', 5, 'photo-1578985545062-69928b1d9587'],
  ['Rasmalai', 'Desserts', 'DEMO-P8-RASMALAI', 100, 'soft cheese dumplings in saffron and cardamom milk', 'veg', 5, 'photo-1578985545062-69928b1d9587'],
] as const;

async function run() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const tenant = await TenantModel.findOne({ _id: tenantId, slug: 'restovia-demo', name: 'Restovia Demo Restaurant' });
  const branch = await BranchModel.findOne({ _id: branchId, tenantId, name: 'Main branch', status: 'active' });
  if (!tenant || !branch) throw new Error('Expected Restovia Demo Restaurant / Main branch; refusing to modify any other tenant.');
  const categories = new Map<string, Types.ObjectId>();
  for (const name of [...new Set(dishes.map((dish) => dish[1]))]) {
    const category = await CategoryModel.findOneAndUpdate({ tenantId, name }, { $setOnInsert: { tenantId, name, description: `Demo ${name.toLowerCase()} selections`, active: true } }, { upsert: true, new: true });
    categories.set(name, category._id);
  }
  const productIds: Types.ObjectId[] = [];
  for (const [index, [name, category, sku, priceRupees, description, foodType, gst, imageId]] of dishes.entries()) {
    const product = await ProductModel.findOneAndUpdate({ tenantId, sku }, { $set: { categoryId: categories.get(category), name, sku, description, pricePaise: priceRupees * 100, gstRateBps: gst * 100, foodType, available: true, isBestseller: index < 5, imageUrl: photo(imageId), imageStorageProvider: 'url', imageStorageKey: '' }, $setOnInsert: { tenantId } }, { upsert: true, new: true, runValidators: true });
    productIds.push(product._id);
  }
  const menu = await MenuModel.findOne({ tenantId, name: 'Demo All Day Menu' });
  if (menu) { menu.productIds = productIds; menu.branchIds = [branch._id]; menu.active = true; await menu.save(); }
  console.log(JSON.stringify({ message: 'Phase 8 demo menu added. Only DEMO-prefixed catalog records in Restovia Demo Restaurant were changed.', products: productIds.length, categories: categories.size, branch: branch.name, menu: menu?.name ?? 'No demo menu found' }, null, 2));
}
run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await mongoose.disconnect(); });
