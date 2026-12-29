import type { FoodCategory, StorageLocation } from '../types.ts';

export const SHELF_LIFE_ESTIMATES: Record<
  string,
  { days: number; storage: StorageLocation; category: FoodCategory }
> = {
  milk: { days: 5, storage: 'Refrigerator', category: 'Dairy & Milk Products' },
  curd: { days: 7, storage: 'Refrigerator', category: 'Dairy & Milk Products' },
  paneer: { days: 14, storage: 'Refrigerator', category: 'Dairy & Milk Products' },
  butter: { days: 90, storage: 'Refrigerator', category: 'Dairy & Milk Products' },
  cheese: { days: 60, storage: 'Refrigerator', category: 'Dairy & Milk Products' },
  biscuit: { days: 180, storage: 'Display Shelf / Counter', category: 'Biscuits & Chocolates' },
  chocolate: { days: 270, storage: 'Display Shelf / Counter', category: 'Biscuits & Chocolates' },
  rice: { days: 365, storage: 'Warehouse / Dry Storage', category: 'Rice, Flour & Pulses' },
  atta: { days: 120, storage: 'Warehouse / Dry Storage', category: 'Rice, Flour & Pulses' },
  flour: { days: 120, storage: 'Warehouse / Dry Storage', category: 'Rice, Flour & Pulses' },
  dal: { days: 240, storage: 'Warehouse / Dry Storage', category: 'Rice, Flour & Pulses' },
  oil: { days: 270, storage: 'Warehouse / Dry Storage', category: 'Edible Oils & Ghee' },
  ghee: { days: 240, storage: 'Cupboard / Pantry', category: 'Edible Oils & Ghee' },
  juice: { days: 180, storage: 'Display Shelf / Counter', category: 'Beverages & Juices' },
  soda: { days: 180, storage: 'Display Shelf / Counter', category: 'Beverages & Juices' },
  tea: { days: 365, storage: 'Cupboard / Pantry', category: 'Beverages & Juices' },
  coffee: { days: 365, storage: 'Cupboard / Pantry', category: 'Beverages & Juices' },
  noodles: { days: 270, storage: 'Display Shelf / Counter', category: 'Noodles & Pasta' },
  pasta: { days: 365, storage: 'Warehouse / Dry Storage', category: 'Noodles & Pasta' },
  masala: { days: 365, storage: 'Cupboard / Pantry', category: 'Spices & Masala' },
  spice: { days: 365, storage: 'Cupboard / Pantry', category: 'Spices & Masala' },
  canned: { days: 540, storage: 'Warehouse / Dry Storage', category: 'Canned & Jarred Foods' },
  sauce: { days: 240, storage: 'Cupboard / Pantry', category: 'Condiments & Sauces' },
  ketchup: { days: 240, storage: 'Cupboard / Pantry', category: 'Condiments & Sauces' },
  chips: { days: 120, storage: 'Display Shelf / Counter', category: 'Packaged Snacks' },
  snacks: { days: 120, storage: 'Display Shelf / Counter', category: 'Packaged Snacks' },
  bread: { days: 6, storage: 'Display Shelf / Counter', category: 'Bakery (Packaged)' },
  frozen: { days: 180, storage: 'Freezer', category: 'Frozen Packaged' }
};
