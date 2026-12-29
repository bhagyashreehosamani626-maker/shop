import managerAvatar from '../assets/images/business_manager_avatar_1797605563828.jpg';
import type { FoodCategory, Recipe, StorageLocation } from '../types.ts';

export const SIMULATED_TODAY = new Date().toISOString().split('T')[0];

export const INITIAL_USER = {
  id: 'user_default',
  name: 'Primary Supermarket Owner',
  email: 'owner@freshkeep.business',
  notificationEmail: 'owner@freshkeep.business',
  role: 'Supermarket' as const,
  businessType: 'Supermarket' as const,
  householdSize: 6,
  currency: '₹',
  emailNotificationsEnabled: true,
  expiryWarningDays: 7,
  lowStockThreshold: 5,
  notifyOnDayOfExpiry: true,
  notifyOnExpired: true,
  browserNotificationsEnabled: false,
  avatar: managerAvatar,
  householdId: 'hh_default',
  householdName: 'My Supermarket'
};

export const INITIAL_FOOD_ITEMS: any[] = [];
export const INITIAL_WASTE_RECORDS: any[] = [];
export const INITIAL_SHOPPING_ITEMS: any[] = [];
export const SAMPLE_PRESET_FOOD_ITEMS: any[] = [];
export const DEMO_PROFILES: any[] = [];

export { SHELF_LIFE_ESTIMATES } from './shelfLifeEstimates';

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'rec_1',
    householdId: 'default',
    name: 'Creamy Packaged Alfredo Penne',
    category: 'Supermarket Deli Counter',
    prepTime: '10 mins',
    cookTime: '15 mins',
    servings: 6,
    difficulty: 'Easy',
    description:
      'Supermarket fresh-deli prep using UHT Milk Cartons, Packaged Penne Pasta, Packaged Butter, and Mixed Herb Seasoning approaching expiry.',
    ingredients: [
      { name: 'Amul Taaza Toned Milk Packet (1L)', quantity: '500ml', category: 'Dairy & Milk Products' },
      { name: 'Packaged Penne Pasta', quantity: '500g', category: 'Noodles & Pasta' },
      { name: 'Packaged Salted Butter', quantity: '50g', category: 'Dairy & Milk Products' },
      { name: 'Canned Sweet Corn Kernels (400g)', quantity: '1 can', category: 'Canned & Jarred Foods' }
    ],
    instructions: [
      'Boil packaged penne pasta in salted water until al dente, then drain.',
      'Melt packaged butter in a skillet and stir in canned sweet corn.',
      'Add UHT milk and dried herb seasoning, simmering until thickened.',
      'Toss pasta into the creamy sauce and pack for supermarket counter display.'
    ],
    tips: 'Prioritizes milk packets and canned corn closest to expiry.',
    targetExpiringItems: ['Amul Taaza Toned Milk Packet (1L)', 'Canned Sweet Corn Kernels (400g)'],
    imageEmoji: '🍝',
    isAiGenerated: false
  },
  {
    id: 'rec_2',
    householdId: 'default',
    name: 'Bulk Dal Tadka & Jeera Rice Tray',
    category: 'Supermarket Ready Meals',
    prepTime: '10 mins',
    cookTime: '25 mins',
    servings: 10,
    difficulty: 'Easy',
    description:
      'High-margin supermarket deli batch combining Unpolished Toor Dal Packets, Basmati Rice Bags, Cooking Oil Bottles, and Garam Masala Spice Boxes.',
    ingredients: [
      { name: 'Unpolished Toor Dal Packet (1kg)', quantity: '1 packet', category: 'Rice, Flour & Pulses' },
      { name: 'Royal Basmati Rice Bag (5kg)', quantity: '1 kg', category: 'Rice, Flour & Pulses' },
      { name: 'Refined Sunflower Cooking Oil Bottle (1L)', quantity: '60ml', category: 'Edible Oils & Ghee' },
      { name: 'Garam Masala Spice Box (100g)', quantity: '2 tbsp', category: 'Spices & Masala' }
    ],
    instructions: [
      'Pressure cook rinsed packaged toor dal with turmeric and salt packet.',
      'Steam basmati rice with whole cumin from spice packets.',
      'Temper cooked dal with heated sunflower oil and garam masala before packing.'
    ],
    tips: 'Helps rotate dry-storage rice and dal lots using FEFO (First Expired, First Out).',
    targetExpiringItems: ['Unpolished Toor Dal Packet (1kg)', 'Royal Basmati Rice Bag (5kg)'],
    imageEmoji: '🍛',
    isAiGenerated: false
  },
  {
    id: 'rec_3',
    householdId: 'default',
    name: 'Chilled Alphonso Mango Curd Shake',
    category: 'Supermarket Beverage Counter',
    prepTime: '5 mins',
    cookTime: '0 mins',
    servings: 8,
    difficulty: 'Easy',
    description:
      'Zero-cook supermarket beverage counter prep using Fresh Curd Pouches and Alphonso Mango Juice Tetra Paks.',
    ingredients: [
      { name: 'Fresh Curd Pouch (400g)', quantity: '2 packets', category: 'Dairy & Milk Products' },
      { name: 'Alphonso Mango Juice Tetra Pak (1L)', quantity: '1 carton', category: 'Beverages & Juices' }
    ],
    instructions: [
      'Blend chilled packaged curd pouches with Alphonso mango tetra pak juice.',
      'Serve immediately in chilled glasses for breakfast or room service.'
    ],
    tips: 'Rapidly moves short-shelf-life curd pouches before their expiry date.',
    targetExpiringItems: ['Fresh Curd Pouch (400g)', 'Alphonso Mango Juice Tetra Pak (1L)'],
    imageEmoji: '🥤',
    isAiGenerated: false
  }
];
