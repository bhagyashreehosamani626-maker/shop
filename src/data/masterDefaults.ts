import type { FreshnessRule, GroceryMasterItem } from '../types.ts';

export function addDaysToDate(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    now.setDate(now.getDate() + days);
    return now.toISOString().split('T')[0];
  }
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function getSuggestedShelfLifeDays(
  groceryName: string,
  _category?: string,
  storageType?: string,
  freshnessRules: FreshnessRule[] = [],
  masterItems: GroceryMasterItem[] = []
): number {
  const norm = groceryName.trim().toLowerCase();
  const foundRule = freshnessRules.find(
    r =>
      r.groceryName?.toLowerCase() === norm &&
      (!storageType || r.storageType === storageType)
  );
  if (foundRule && foundRule.estimatedShelfLife) {
    let days = Number(foundRule.estimatedShelfLife) || 30;
    if (foundRule.unit === 'weeks') days *= 7;
    if (foundRule.unit === 'months') days *= 30;
    return days;
  }
  const foundMaster = masterItems.find(m => m.groceryName?.toLowerCase() === norm);
  if (foundMaster && foundMaster.defaultShelfLifeDays) {
    return Number(foundMaster.defaultShelfLifeDays) || 30;
  }
  return 30;
}

export function buildSeedMasterItems(userId: string): GroceryMasterItem[] {
  const now = new Date().toISOString();
  return [
    {
      groceryId: 'gm_milk_pkt',
      userId,
      groceryName: 'Amul Taaza Toned Milk Packet (1L)',
      normalizedName: 'amul taaza toned milk packet (1l)',
      category: 'Dairy & Milk Products',
      brand: 'Amul',
      barcode: '8901262010016',
      defaultSupplier: 'Anand Dairy Supply Co.',
      unit: 'Packets',
      defaultStorageType: 'Refrigerator',
      defaultShelfLifeDays: 5,
      lowStockThreshold: 8,
      excessStockThreshold: 40,
      defaultPrice: 54,
      sellingPrice: 58,
      createdAt: now
    },
    {
      groceryId: 'gm_curd_pkt',
      userId,
      groceryName: 'Fresh Curd Pouch (400g)',
      normalizedName: 'fresh curd pouch (400g)',
      category: 'Dairy & Milk Products',
      brand: 'Mother Dairy',
      barcode: '8901648002145',
      defaultSupplier: 'Metro Cold Chain Distributors',
      unit: 'Packets',
      defaultStorageType: 'Refrigerator',
      defaultShelfLifeDays: 7,
      lowStockThreshold: 6,
      excessStockThreshold: 30,
      defaultPrice: 35,
      sellingPrice: 40,
      createdAt: now
    },
    {
      groceryId: 'gm_butter_pkt',
      userId,
      groceryName: 'Packaged Salted Butter (500g)',
      normalizedName: 'packaged salted butter (500g)',
      category: 'Dairy & Milk Products',
      brand: 'Amul',
      barcode: '8901262010122',
      defaultSupplier: 'Anand Dairy Supply Co.',
      unit: 'Packets',
      defaultStorageType: 'Refrigerator',
      defaultShelfLifeDays: 90,
      lowStockThreshold: 5,
      excessStockThreshold: 25,
      defaultPrice: 255,
      sellingPrice: 280,
      createdAt: now
    },
    {
      groceryId: 'gm_biscuit_pkt',
      userId,
      groceryName: 'Marie Gold Biscuit Family Pack',
      normalizedName: 'marie gold biscuit family pack',
      category: 'Biscuits & Chocolates',
      brand: 'Britannia',
      barcode: '8901063010215',
      defaultSupplier: 'Britannia Institutional Supply',
      unit: 'Packets',
      defaultStorageType: 'Display Shelf / Counter',
      defaultShelfLifeDays: 180,
      lowStockThreshold: 10,
      excessStockThreshold: 60,
      defaultPrice: 30,
      sellingPrice: 35,
      createdAt: now
    },
    {
      groceryId: 'gm_choc_bar',
      userId,
      groceryName: 'Dairy Milk Silk Chocolate Bar',
      normalizedName: 'dairy milk silk chocolate bar',
      category: 'Biscuits & Chocolates',
      brand: 'Cadbury',
      barcode: '7622201440892',
      defaultSupplier: 'Mondelez Trade Partners',
      unit: 'Pieces',
      defaultStorageType: 'Refrigerator',
      defaultShelfLifeDays: 240,
      lowStockThreshold: 10,
      excessStockThreshold: 50,
      defaultPrice: 80,
      sellingPrice: 95,
      createdAt: now
    },
    {
      groceryId: 'gm_rice_bag',
      userId,
      groceryName: 'Royal Basmati Rice Bag (5kg)',
      normalizedName: 'royal basmati rice bag (5kg)',
      category: 'Rice, Flour & Pulses',
      brand: 'India Gate',
      barcode: '8906002480112',
      defaultSupplier: 'KRBL Bulk Grains Agency',
      unit: 'Bags',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 365,
      lowStockThreshold: 8,
      excessStockThreshold: 35,
      defaultPrice: 540,
      sellingPrice: 610,
      createdAt: now
    },
    {
      groceryId: 'gm_atta_pkt',
      userId,
      groceryName: 'Chakki Fresh Atta Flour Packet (5kg)',
      normalizedName: 'chakki fresh atta flour packet (5kg)',
      category: 'Rice, Flour & Pulses',
      brand: 'Aashirvaad',
      barcode: '8901725123401',
      defaultSupplier: 'ITC Wholesale Foods',
      unit: 'Packets',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 120,
      lowStockThreshold: 8,
      excessStockThreshold: 40,
      defaultPrice: 265,
      sellingPrice: 295,
      createdAt: now
    },
    {
      groceryId: 'gm_dal_pkt',
      userId,
      groceryName: 'Unpolished Toor Dal Packet (1kg)',
      normalizedName: 'unpolished toor dal packet (1kg)',
      category: 'Rice, Flour & Pulses',
      brand: 'Tata Sampann',
      barcode: '8904043901124',
      defaultSupplier: 'Tata Consumer Wholesale',
      unit: 'Packets',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 240,
      lowStockThreshold: 10,
      excessStockThreshold: 50,
      defaultPrice: 158,
      sellingPrice: 180,
      createdAt: now
    },
    {
      groceryId: 'gm_oil_btl',
      userId,
      groceryName: 'Refined Sunflower Cooking Oil Bottle (1L)',
      normalizedName: 'refined sunflower cooking oil bottle (1l)',
      category: 'Edible Oils & Ghee',
      brand: 'Fortune',
      barcode: '8906007281140',
      defaultSupplier: 'Adani Wilmar Depot',
      unit: 'Bottles',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 270,
      lowStockThreshold: 8,
      excessStockThreshold: 40,
      defaultPrice: 145,
      sellingPrice: 165,
      createdAt: now
    },
    {
      groceryId: 'gm_juice_tet',
      userId,
      groceryName: 'Alphonso Mango Juice Tetra Pak (1L)',
      normalizedName: 'alphonso mango juice tetra pak (1l)',
      category: 'Beverages & Juices',
      brand: 'Tropicana',
      barcode: '8901491103418',
      defaultSupplier: 'PepsiCo Beverage Wholesale',
      unit: 'Packets',
      defaultStorageType: 'Display Shelf / Counter',
      defaultShelfLifeDays: 180,
      lowStockThreshold: 8,
      excessStockThreshold: 45,
      defaultPrice: 110,
      sellingPrice: 125,
      createdAt: now
    },
    {
      groceryId: 'gm_soda_btl',
      userId,
      groceryName: 'Sparkling Soda Bottle (750ml)',
      normalizedName: 'sparkling soda bottle (750ml)',
      category: 'Beverages & Juices',
      brand: 'Kinley',
      barcode: '8901764042201',
      defaultSupplier: 'Hindustan Beverages Depot',
      unit: 'Bottles',
      defaultStorageType: 'Display Shelf / Counter',
      defaultShelfLifeDays: 180,
      lowStockThreshold: 12,
      excessStockThreshold: 72,
      defaultPrice: 32,
      sellingPrice: 40,
      createdAt: now
    },
    {
      groceryId: 'gm_noodles_pkt',
      userId,
      groceryName: '2-Minute Masala Instant Noodles',
      normalizedName: '2-minute masala instant noodles',
      category: 'Noodles & Pasta',
      brand: 'Maggi',
      barcode: '8901058851298',
      defaultSupplier: 'Nestle Foodservice Logistics',
      unit: 'Packets',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 270,
      lowStockThreshold: 12,
      excessStockThreshold: 60,
      defaultPrice: 48,
      sellingPrice: 56,
      createdAt: now
    },
    {
      groceryId: 'gm_pasta_pkt',
      userId,
      groceryName: 'Packaged Penne Pasta (500g)',
      normalizedName: 'packaged penne pasta (500g)',
      category: 'Noodles & Pasta',
      brand: 'Disano',
      barcode: '8906064650012',
      defaultSupplier: 'Metro Cash & Carry',
      unit: 'Packets',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 365,
      lowStockThreshold: 6,
      excessStockThreshold: 36,
      defaultPrice: 95,
      sellingPrice: 120,
      createdAt: now
    },
    {
      groceryId: 'gm_masala_box',
      userId,
      groceryName: 'Garam Masala Spice Box (100g)',
      normalizedName: 'garam masala spice box (100g)',
      category: 'Spices & Masala',
      brand: 'Everest',
      barcode: '8901786101009',
      defaultSupplier: 'Everest Spices Distributors',
      unit: 'Boxes',
      defaultStorageType: 'Cupboard / Pantry',
      defaultShelfLifeDays: 365,
      lowStockThreshold: 6,
      excessStockThreshold: 35,
      defaultPrice: 78,
      sellingPrice: 92,
      createdAt: now
    },
    {
      groceryId: 'gm_corn_can',
      userId,
      groceryName: 'Canned Sweet Corn Kernels (400g)',
      normalizedName: 'canned sweet corn kernels (400g)',
      category: 'Canned & Jarred Foods',
      brand: 'Del Monte',
      barcode: '8904004400185',
      defaultSupplier: 'FieldFresh HoReCa Supply',
      unit: 'Cans',
      defaultStorageType: 'Warehouse / Dry Storage',
      defaultShelfLifeDays: 540,
      lowStockThreshold: 6,
      excessStockThreshold: 36,
      defaultPrice: 105,
      sellingPrice: 130,
      createdAt: now
    },
    {
      groceryId: 'gm_chips_pkt',
      userId,
      groceryName: 'Classic Salted Potato Chips Packet (90g)',
      normalizedName: 'classic salted potato chips packet (90g)',
      category: 'Packaged Snacks',
      brand: 'Lays',
      barcode: '8901491101810',
      defaultSupplier: 'PepsiCo Snack Agency',
      unit: 'Packets',
      defaultStorageType: 'Display Shelf / Counter',
      defaultShelfLifeDays: 120,
      lowStockThreshold: 12,
      excessStockThreshold: 60,
      defaultPrice: 42,
      sellingPrice: 50,
      createdAt: now
    }
  ];
}

export function buildSeedFreshnessRules(userId: string): FreshnessRule[] {
  return buildSeedMasterItems(userId).map((item, idx) => ({
    ruleId: `fr_seed_${idx + 1}`,
    userId,
    groceryId: item.groceryId,
    groceryName: item.groceryName,
    storageType: item.defaultStorageType,
    estimatedShelfLife: item.defaultShelfLifeDays,
    unit: 'days' as const
  }));
}
