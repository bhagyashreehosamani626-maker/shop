import { FoodCategory, StorageLocation, FoodItem } from '../types.ts';
import { SHELF_LIFE_ESTIMATES } from '../data/shelfLifeEstimates.ts';
import { calculateDaysRemaining, type ExpiryBucketId } from './expiryCalculator.ts';

export type VoiceLanguage = 'en-IN' | 'kn-IN' | 'hi-IN';

export type VoiceNavigateTarget =
  | 'inventory'
  | 'expiry'
  | 'add_grocery'
  | 'quantity'
  | 'purchase_history'
  | 'waste';

export interface ParsedVoiceCommand {
  type:
    | 'ADD_ITEM'
    | 'NAVIGATE'
    | 'SEARCH_ITEM'
    | 'UPDATE_QUANTITY'
    | 'UNKNOWN';
  rawTranscript: string;
  responseSpeech: string;
  itemData?: {
    name: string;
    category: FoodCategory;
    quantity: number;
    unit: string;
    storageLocation: StorageLocation;
    expiryDate: string;
    price: number;
    brand?: string;
  };
  navigateTarget?: VoiceNavigateTarget;
  expiryBucket?: 'all' | ExpiryBucketId;
  inventoryStatus?: 'all' | 'expired' | 'expiring_soon' | 'low_stock';
  targetItemName?: string;
  targetQuantity?: number;
  quantityMode?: 'set' | 'deduct';
  matchedItemId?: string;
}

const MULTILINGUAL_FOOD_MAP: Array<{
  terms: string[];
  canonical: string;
  searchTerm: string;
  category: FoodCategory;
  defaultUnit?: string;
  defaultStorage?: StorageLocation;
}> = [
  {
    terms: ['milk packet', 'milk', 'ಹಾಲಿನ ಪ್ಯಾಕೆಟ್', 'ಹಾಲಿನ', 'ಹಾಲು', 'haalu', 'halu', 'दूध के पैकेट', 'दूध', 'doodh', 'dudh'],
    canonical: 'Milk Packet',
    searchTerm: 'Milk',
    category: 'Dairy & Milk Products',
    defaultUnit: 'Packets',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['curd', 'yogurt', 'yoghurt', 'ಮೊಸರು', 'mosaru', 'ದಹಿ', 'दही', 'dahi'],
    canonical: 'Curd Packet',
    searchTerm: 'Curd',
    category: 'Dairy & Milk Products',
    defaultUnit: 'Packets',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['butter', 'ಬೆಣ್ಣೆ', 'benne', 'मक्खन', 'makkhan'],
    canonical: 'Packaged Butter',
    searchTerm: 'Butter',
    category: 'Dairy & Milk Products',
    defaultUnit: 'Boxes',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['ghee', 'ತುಪ್ಪ', 'tuppa', 'घी'],
    canonical: 'Packaged Ghee',
    searchTerm: 'Ghee',
    category: 'Edible Oils & Ghee',
    defaultUnit: 'Jars',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['paneer', 'ಪನೀರ್', 'ಪನ್ನೀರ್', 'पनीर'],
    canonical: 'Packaged Paneer',
    searchTerm: 'Paneer',
    category: 'Dairy & Milk Products',
    defaultUnit: 'Packets',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['cheese', 'ಚೀಸ್', 'चीज', 'चीज़'],
    canonical: 'Cheese Slices',
    searchTerm: 'Cheese',
    category: 'Dairy & Milk Products',
    defaultUnit: 'Packets',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['biscuit', 'biscuits', 'cookies', 'ಬಿಸ್ಕೆಟ್', 'ಬಿಸ್ಕತ್', 'ಬಿಸ್ಕತ್ತು', 'बिस्कुट'],
    canonical: 'Biscuit Packet',
    searchTerm: 'Biscuit',
    category: 'Biscuits & Chocolates',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['chocolate', 'chocolates', 'ಚಾಕೊಲೇಟ್', 'चॉकलेट'],
    canonical: 'Chocolate Bar',
    searchTerm: 'Chocolate',
    category: 'Biscuits & Chocolates',
    defaultUnit: 'Boxes',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['bread', 'loaf', 'ಬ್ರೆಡ್', 'ब्रेड'],
    canonical: 'Packaged Bread',
    searchTerm: 'Bread',
    category: 'Bakery (Packaged)',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['bun', 'buns', 'ಬನ್', 'बन'],
    canonical: 'Packaged Buns',
    searchTerm: 'Buns',
    category: 'Bakery (Packaged)',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['basmati rice', 'rice', 'ಅಕ್ಕಿ', 'akki', 'चावल', 'chawal'],
    canonical: 'Basmati Rice Bag',
    searchTerm: 'Rice',
    category: 'Rice, Flour & Pulses',
    defaultUnit: 'Bags',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['dal', 'daal', 'lentil', 'lentils', 'ಬೇಳೆ', 'ತೊಗರಿ ಬೇಳೆ', 'bele', 'दाल'],
    canonical: 'Dal Packet',
    searchTerm: 'Dal',
    category: 'Rice, Flour & Pulses',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['wheat', 'flour', 'atta', 'ಗೋಧಿ ಹಿಟ್ಟು', 'ಹಿಟ್ಟು', 'आटा', 'गेहूं', 'aata'],
    canonical: 'Atta Flour Packet',
    searchTerm: 'Atta',
    category: 'Rice, Flour & Pulses',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['rava', 'semolina', 'suji', 'ರವೆ', 'सूजी', 'रवा'],
    canonical: 'Rava Packet',
    searchTerm: 'Rava',
    category: 'Rice, Flour & Pulses',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['oats', 'ಓಟ್ಸ್', 'ओट्स'],
    canonical: 'Packaged Oats',
    searchTerm: 'Oats',
    category: 'Rice, Flour & Pulses',
    defaultUnit: 'Boxes',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['pasta', 'ಪಾಸ್ತಾ', 'पास्ता'],
    canonical: 'Packaged Pasta',
    searchTerm: 'Pasta',
    category: 'Noodles & Pasta',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['noodles', 'maggi', 'ನೂಡಲ್ಸ್', 'नूडल्स'],
    canonical: 'Instant Noodles Packet',
    searchTerm: 'Noodles',
    category: 'Noodles & Pasta',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['sunflower oil', 'cooking oil', 'oil', 'ಎಣ್ಣೆ', 'enne', 'तेल', 'tel'],
    canonical: 'Cooking Oil Bottle',
    searchTerm: 'Oil',
    category: 'Edible Oils & Ghee',
    defaultUnit: 'Bottles',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['juice', 'tetrapak', 'ಜ್ಯೂಸ್', 'ರಸ', 'जूस'],
    canonical: 'Packaged Juice Carton',
    searchTerm: 'Juice',
    category: 'Beverages & Juices',
    defaultUnit: 'Cartons',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['soda', 'soft drink', 'cola', 'ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್', 'सोडा'],
    canonical: 'Soft Drink Bottle',
    searchTerm: 'Soft Drink',
    category: 'Beverages & Juices',
    defaultUnit: 'Bottles',
    defaultStorage: 'Refrigerator'
  },
  {
    terms: ['tea', 'ಚಹಾ', 'ಟೀ', 'चाय', 'chai'],
    canonical: 'Packaged Tea Powder',
    searchTerm: 'Tea',
    category: 'Beverages & Juices',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['coffee', 'ಕಾಫಿ', 'कॉफी', 'कॉफ़ी'],
    canonical: 'Packaged Coffee Jar',
    searchTerm: 'Coffee',
    category: 'Beverages & Juices',
    defaultUnit: 'Jars',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['sugar', 'ಸಕ್ಕರೆ', 'sakkare', 'चीनी', 'शक्कर', 'cheeni'],
    canonical: 'Packaged Sugar',
    searchTerm: 'Sugar',
    category: 'Other Packaged',
    defaultUnit: 'kg',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['salt', 'ಉಪ್ಪು', 'uppu', 'नमक', 'namak'],
    canonical: 'Packaged Salt',
    searchTerm: 'Salt',
    category: 'Spices & Masala',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['turmeric', 'ಅರಿಶಿನ', 'हल्दी'],
    canonical: 'Turmeric Powder Packet',
    searchTerm: 'Turmeric',
    category: 'Spices & Masala',
    defaultUnit: 'Packets',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['masala', 'spice', 'ಮಸಾಲೆ', 'मसाला'],
    canonical: 'Masala Spice Packet',
    searchTerm: 'Masala',
    category: 'Spices & Masala',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['sauce', 'ketchup', 'ಸಾಸ್', 'ಕೆಚಪ್', 'सॉस', 'केचप'],
    canonical: 'Ketchup Bottle',
    searchTerm: 'Sauce',
    category: 'Condiments & Sauces',
    defaultUnit: 'Bottles',
    defaultStorage: 'Display Shelf / Counter'
  },
  {
    terms: ['canned', 'can', 'ಕ್ಯಾನ್', 'कैन'],
    canonical: 'Canned Food Tin',
    searchTerm: 'Canned',
    category: 'Canned & Jarred Foods',
    defaultUnit: 'Cans',
    defaultStorage: 'Warehouse / Dry Storage'
  },
  {
    terms: ['frozen', 'ice cream', 'ಐಸ್ ಕ್ರೀಮ್', 'आइसक्रीम'],
    canonical: 'Frozen Packaged Box',
    searchTerm: 'Ice Cream',
    category: 'Frozen Packaged',
    defaultUnit: 'Boxes',
    defaultStorage: 'Freezer'
  },
  {
    terms: ['chips', 'namkeen', 'snack', 'ಚಿಪ್ಸ್', 'चिप्स'],
    canonical: 'Packaged Chips',
    searchTerm: 'Chips',
    category: 'Packaged Snacks',
    defaultUnit: 'Packets',
    defaultStorage: 'Display Shelf / Counter'
  }
];

const CATEGORY_KEYWORDS: Record<FoodCategory, string[]> = {
  'Dairy & Milk Products': ['milk', 'cheese', 'yogurt', 'curd', 'butter', 'paneer', 'cream', 'ಹಾಲು', 'ಮೊಸರು', 'ಬೆಣ್ಣೆ', 'ಪನೀರ್', 'दूध', 'दही', 'मक्खन', 'पनीर'],
  'Biscuits & Chocolates': ['biscuit', 'biscuits', 'chocolate', 'chocolates', 'cookies', 'ಬಿಸ್ಕೆಟ್', 'ಬಿಸ್ಕತ್', 'ಚಾಕೊಲೇಟ್', 'बिस्कुट', 'चॉकलेट'],
  'Rice, Flour & Pulses': ['rice', 'basmati', 'dal', 'daal', 'lentil', 'wheat', 'flour', 'atta', 'oats', 'rava', 'suji', 'ಅಕ್ಕಿ', 'ಬೇಳೆ', 'ಹಿಟ್ಟು', 'ರವೆ', 'चावल', 'दाल', 'आटा', 'सूजी'],
  'Edible Oils & Ghee': ['oil', 'ghee', 'ತುಪ್ಪ', 'ಎಣ್ಣೆ', 'तेल', 'घी'],
  'Beverages & Juices': ['juice', 'tea', 'coffee', 'soda', 'cola', 'drink', 'ಜ್ಯೂಸ್', 'ಚಹಾ', 'ಕಾಫಿ', 'जूस', 'चाय', 'कॉफी'],
  'Noodles & Pasta': ['pasta', 'noodles', 'maggi', 'macaroni', 'ಪಾಸ್ತಾ', 'ನೂಡಲ್ಸ್', 'पास्ता', 'नूडल्स'],
  'Spices & Masala': ['salt', 'pepper', 'turmeric', 'masala', 'spice', 'ಉಪ್ಪು', 'ಮಸಾಲೆ', 'नमक', 'हल्दी', 'मसाला'],
  'Canned & Jarred Foods': ['can', 'canned', 'jar', 'jam', 'pickle', 'ಕ್ಯಾನ್', 'कैन'],
  'Packaged Snacks': ['chips', 'namkeen', 'popcorn', 'snacks', 'ಚಿಪ್ಸ್', 'चिप्स', 'नमकीन'],
  'Bakery (Packaged)': ['bread', 'loaf', 'buns', 'bun', 'cake', 'rusk', 'ಬ್ರೆಡ್', 'ಬನ್', 'ಕೇಕ್', 'ब्रेड', 'बन', 'केक'],
  'Frozen Packaged': ['frozen', 'ice cream', 'nuggets', 'ಐಸ್ ಕ್ರೀಮ್', 'ಫ್ರೀಜರ್', 'आइसक्रीम'],
  'Condiments & Sauces': ['ketchup', 'sauce', 'mayo', 'vinegar', 'ಸಾಸ್', 'ಕೆಚಪ್', 'सॉस', 'केचप'],
  'Other Packaged': ['sugar', 'ಸಕ್ಕರೆ', 'चीनी'],
  Dairy: [],
  Bakery: [],
  'Grains & Pulses': [],
  Frozen: [],
  Canned: [],
  Snacks: [],
  Beverages: [],
  'Spices & Condiments': [],
  Other: []
};

const STORAGE_KEYWORDS: Record<StorageLocation, string[]> = {
  'Warehouse / Dry Storage': ['warehouse', 'storeroom', 'godown', 'dry storage', 'ಗೋದಾಮು', 'गोदाम'],
  'Display Shelf / Counter': ['display', 'shelf', 'counter', 'rack', 'ಕೌಂಟರ್', 'ಶೆಲ್ಫ್', 'काउंटर', 'शेल्फ'],
  Refrigerator: ['fridge', 'refrigerator', 'chiller', 'cold', 'ಫ್ರಿಡ್ಜ್', 'ಫ್ರಿಜ್', 'फ्रिज', 'फ्रीज'],
  Freezer: ['freezer', 'freeze', 'deep freezer', 'ಫ್ರೀಜರ್', 'फ्रीजर', 'डीप फ्रीजर'],
  'Cupboard / Pantry': ['cupboard', 'pantry', 'cabinet', 'closet', 'ಕಪಾಟು', 'ಪ್ಯಾಂಟ್ರಿ', 'अलमारी', 'पैंट्री'],
  Countertop: ['countertop', 'table']
};

const UNIT_PATTERNS: Array<{ pattern: RegExp; unit: string }> = [
  { pattern: /(?:^|[\s\d])(?:packets?|pkts?|packs?|packet|ಪ್ಯಾಕೆಟ್‌?(?:ಗಳು)?|ಪ್ಯಾಕ್|पैकेट|पैक)(?=$|[\s,.!?।])/i, unit: 'Packets' },
  { pattern: /(?:^|[\s\d])(?:boxes?|box|ಬಾಕ್ಸ್|बॉक्स|डिब्बा)(?=$|[\s,.!?।])/i, unit: 'Boxes' },
  { pattern: /(?:^|[\s\d])(?:cartons?|carton|ಕಾರ್ಟನ್|कार्टन)(?=$|[\s,.!?।])/i, unit: 'Cartons' },
  { pattern: /(?:^|[\s\d])(?:bags?|bag|ಚೀಲ|ಬ್ಯಾಗ್|बैग|बोरी)(?=$|[\s,.!?।])/i, unit: 'Bags' },
  { pattern: /(?:^|[\s\d])(?:bottles?|ಬಾಟಲ್|ಬಾಟಲಿ|बोतल)(?=$|[\s,.!?।])/i, unit: 'Bottles' },
  { pattern: /(?:^|[\s\d])(?:cans?|ಕ್ಯಾನ್|कैन)(?=$|[\s,.!?।])/i, unit: 'Cans' },
  { pattern: /(?:^|[\s\d])(?:jars?|jar|ಜಾರ್|जार)(?=$|[\s,.!?।])/i, unit: 'Jars' },
  { pattern: /(?:^|[\s\d])(?:kgs?|kilograms?|kilo|ಕೆಜಿ|ಕಿಲೋ(?:ಗ್ರಾಂ)?|किलो(?:ग्राम)?|केजी)(?=$|[\s,.!?।])/i, unit: 'kg' },
  { pattern: /(?:^|[\s\d])(?:grams?|gms?|g|ಗ್ರಾಂ|ग्राम)(?=$|[\s,.!?।])/i, unit: 'g' },
  { pattern: /(?:^|[\s\d])(?:litres?|liters?|ltrs?|l|ಲೀಟರ್|लीटर)(?=$|[\s,.!?।])/i, unit: 'Litres' },
  { pattern: /(?:^|[\s\d])(?:ml|millilitres?|milliliters?|ಮಿಲಿ|मिली)(?=$|[\s,.!?।])/i, unit: 'ml' },
  { pattern: /(?:^|[\s\d])(?:pieces?|pcs|piece|ತುಂಡು(?:ಗಳು)?|ಪೀಸ್|ನಂ|पीस|नग)(?=$|[\s,.!?।])/i, unit: 'Pieces' }
];

const STORAGE_LABELS: Record<VoiceLanguage, Record<StorageLocation, string>> = {
  'en-IN': {
    'Warehouse / Dry Storage': 'Warehouse / Dry Storage',
    'Display Shelf / Counter': 'Display Shelf / Counter',
    Refrigerator: 'Refrigerator',
    Freezer: 'Freezer',
    'Cupboard / Pantry': 'Cupboard / Pantry',
    Countertop: 'Countertop'
  },
  'kn-IN': {
    'Warehouse / Dry Storage': 'ಗೋದಾಮು',
    'Display Shelf / Counter': 'ಡಿಸ್‌ಪ್ಲೇ ಶೆಲ್ಫ್',
    Refrigerator: 'ಫ್ರಿಡ್ಜ್',
    Freezer: 'ಫ್ರೀಜರ್',
    'Cupboard / Pantry': 'ಕಪಾಟು',
    Countertop: 'ಕೌಂಟರ್'
  },
  'hi-IN': {
    'Warehouse / Dry Storage': 'गोदाम',
    'Display Shelf / Counter': 'डिस्प्ले शेल्फ',
    Refrigerator: 'फ्रिज',
    Freezer: 'फ्रीजर',
    'Cupboard / Pantry': 'अलमारी',
    Countertop: 'काउंटर'
  }
};

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1, january: 1, 'ಜನವರಿ': 1, 'जनवरी': 1,
  feb: 2, february: 2, 'ಫೆಬ್ರವರಿ': 2, 'फरवरी': 2,
  mar: 3, march: 3, 'ಮಾರ್ಚ್': 3, 'मार्च': 3,
  apr: 4, april: 4, 'ಏಪ್ರಿಲ್': 4, 'अप्रैल': 4,
  may: 5, 'ಮೇ': 5, 'मई': 5,
  jun: 6, june: 6, 'ಜೂನ್': 6, 'जून': 6,
  jul: 7, july: 7, 'ಜುಲೈ': 7, 'जुलाई': 7,
  aug: 8, august: 8, 'ಆಗಸ್ಟ್': 8, 'अगस्त': 8,
  sep: 9, sept: 9, september: 9, 'ಸೆಪ್ಟೆಂಬರ್': 9, 'सितंबर': 9,
  oct: 10, october: 10, 'ಅಕ್ಟೋಬರ್': 10, 'अक्टूबर': 10,
  nov: 11, november: 11, 'ನವೆಂಬರ್': 11, 'नवंबर': 11,
  dec: 12, december: 12, 'ಡಿಸೆಂಬರ್': 12, 'दिसंबर': 12
};

function toIsoDateParts(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function normalizeDigitsAndNumbers(input: string): string {
  let out = input
    .replace(/[೦-೯]/g, d => String(d.charCodeAt(0) - 0x0ce6))
    .replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966));

  const numberWords: Array<[RegExp, string]> = [
    [/(?:^|\s)(?:one|ಒಂದು|एक)(?=\s|$|[,.!?।])/gi, ' 1'],
    [/(?:^|\s)(?:two|ಎರಡು|दो)(?=\s|$|[,.!?।])/gi, ' 2'],
    [/(?:^|\s)(?:three|ಮೂರು|तीन)(?=\s|$|[,.!?।])/gi, ' 3'],
    [/(?:^|\s)(?:four|ನಾಲ್ಕು|चार)(?=\s|$|[,.!?।])/gi, ' 4'],
    [/(?:^|\s)(?:five|ಐದು|पांच|पाँच)(?=\s|$|[,.!?।])/gi, ' 5'],
    [/(?:^|\s)(?:six|ಆರು|छह|छः)(?=\s|$|[,.!?।])/gi, ' 6'],
    [/(?:^|\s)(?:seven|ಏಳು|सात)(?=\s|$|[,.!?।])/gi, ' 7'],
    [/(?:^|\s)(?:eight|ಎಂಟು|आठ)(?=\s|$|[,.!?।])/gi, ' 8'],
    [/(?:^|\s)(?:nine|ಒಂಬತ್ತು|नौ)(?=\s|$|[,.!?।])/gi, ' 9'],
    [/(?:^|\s)(?:ten|ಹತ್ತು|दस)(?=\s|$|[,.!?।])/gi, ' 10'],
    [/(?:^|\s)(?:fifteen|ಹದಿನೈದು|पंद्रह)(?=\s|$|[,.!?।])/gi, ' 15'],
    [/(?:^|\s)(?:twenty|ಇಪ್ಪತ್ತು|बीस)(?=\s|$|[,.!?।])/gi, ' 20'],
    [/(?:^|\s)(?:thirty|ಮೂವತ್ತು|तीस)(?=\s|$|[,.!?।])/gi, ' 30'],
    [/(?:^|\s)(?:fifty|ಐವತ್ತು|पचास)(?=\s|$|[,.!?।])/gi, ' 50'],
    [/(?:^|\s)(?:half|ಅರ್ಧ|आधा)(?=\s|$|[,.!?।])/gi, ' 0.5']
  ];

  for (const [regex, replacement] of numberWords) {
    out = out.replace(regex, replacement);
  }

  return out.replace(/\s+/g, ' ').trim();
}

export function parseExpiryDateFromSpeech(text: string, baseDateStr: string): string {
  const lower = normalizeDigitsAndNumbers(text).toLowerCase();

  // 1. ISO format YYYY-MM-DD
  const isoMatch = lower.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const formatted = toIsoDateParts(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10),
      parseInt(isoMatch[3], 10)
    );
    if (formatted) return formatted;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = lower.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (dmyMatch) {
    const formatted = toIsoDateParts(
      parseInt(dmyMatch[3], 10),
      parseInt(dmyMatch[2], 10),
      parseInt(dmyMatch[1], 10)
    );
    if (formatted) return formatted;
  }

  // 3. DD Month YYYY (e.g. "15 January 2027", "15 ಜನವರಿ 2027", "15 जनवरी 2027")
  const monthKeys = Object.keys(MONTH_NAME_MAP).join('|');
  const dMonthYRegex = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthKeys})[,\\s]+(20\\d{2})`, 'i');
  const dMonthY = lower.match(dMonthYRegex);
  if (dMonthY) {
    const monthNum = MONTH_NAME_MAP[dMonthY[2].toLowerCase()];
    const formatted = monthNum
      ? toIsoDateParts(parseInt(dMonthY[3], 10), monthNum, parseInt(dMonthY[1], 10))
      : null;
    if (formatted) return formatted;
  }

  // 4. Month DD YYYY (e.g. "January 15, 2027")
  const monthDYRegex = new RegExp(`(${monthKeys})\\s+(\\d{1,2})(?:st|nd|rd|th)?[,\\s]+(20\\d{2})`, 'i');
  const monthDY = lower.match(monthDYRegex);
  if (monthDY) {
    const monthNum = MONTH_NAME_MAP[monthDY[1].toLowerCase()];
    const formatted = monthNum
      ? toIsoDateParts(parseInt(monthDY[3], 10), monthNum, parseInt(monthDY[2], 10))
      : null;
    if (formatted) return formatted;
  }

  // 5. Fallback to relative date
  return parseRelativeExpiry(lower, baseDateStr);
}

export function parseRelativeExpiry(text: string, baseDateStr: string): string {
  const base = new Date(baseDateStr);
  const lower = normalizeDigitsAndNumbers(text).toLowerCase();

  if (lower.includes('today') || lower.includes('ಇಂದು') || lower.includes('ಈ ದಿನ') || lower.includes('आज')) {
    return baseDateStr;
  }
  if (lower.includes('day after tomorrow') || lower.includes('ನಾಡಿದ್ದು') || lower.includes('परसों')) {
    base.setDate(base.getDate() + 2);
    return base.toISOString().split('T')[0];
  }
  if (lower.includes('tomorrow') || lower.includes('ನಾಳೆ') || lower.includes('कल')) {
    base.setDate(base.getDate() + 1);
    return base.toISOString().split('T')[0];
  }

  const daysMatch = lower.match(/(\d+)\s*(?:days?|ದಿನಗಳು|ದಿನದಲ್ಲಿ|ದಿನ|दिनों|दिन)/i);
  if (daysMatch && daysMatch[1]) {
    base.setDate(base.getDate() + parseInt(daysMatch[1], 10));
    return base.toISOString().split('T')[0];
  }

  if (
    lower.includes('in a week') ||
    lower.includes('in 1 week') ||
    lower.includes('one week') ||
    lower.includes('next week') ||
    lower.includes('ಒಂದು ವಾರ') ||
    lower.includes('एक हफ्ते') ||
    lower.includes('एक सप्ताह')
  ) {
    base.setDate(base.getDate() + 7);
    return base.toISOString().split('T')[0];
  }

  const weeksMatch = lower.match(/(\d+)\s*(?:weeks?|ವಾರ|ಹಫ್ತೆ|हफ्ते|सप्ताह)/i);
  if (weeksMatch && weeksMatch[1]) {
    base.setDate(base.getDate() + parseInt(weeksMatch[1], 10) * 7);
    return base.toISOString().split('T')[0];
  }

  const monthsMatch = lower.match(/(\d+)\s*(?:months?|ತಿಂಗಳು|महीने|माह)/i);
  if (monthsMatch && monthsMatch[1]) {
    base.setDate(base.getDate() + parseInt(monthsMatch[1], 10) * 30);
    return base.toISOString().split('T')[0];
  }

  if (
    lower.includes('in a month') ||
    lower.includes('in 1 month') ||
    lower.includes('ಒಂದು ತಿಂಗಳು') ||
    lower.includes('एक महीने') ||
    lower.includes('एक माह')
  ) {
    base.setDate(base.getDate() + 30);
    return base.toISOString().split('T')[0];
  }

  base.setDate(base.getDate() + 30);
  return base.toISOString().split('T')[0];
}

function findMappedFood(lower: string) {
  for (const entry of MULTILINGUAL_FOOD_MAP) {
    if (entry.terms.some(term => lower.includes(term.toLowerCase()))) {
      return entry;
    }
  }
  return null;
}

function findInventoryItemMatch(query: string, items: FoodItem[]): FoodItem | undefined {
  const clean = query.toLowerCase().trim();
  if (!clean) return undefined;
  const active = items.filter(i => i.status === 'active' && i.quantity > 0);
  return (
    active.find(i => i.name.toLowerCase() === clean) ||
    active.find(i => i.name.toLowerCase().includes(clean) || clean.includes(i.name.toLowerCase())) ||
    active.find(i => {
      const tokens = clean.split(/\s+/).filter(t => t.length >= 3);
      return tokens.some(t => i.name.toLowerCase().includes(t));
    })
  );
}

export function parseVoiceCommand(
  rawTranscript: string,
  currentDate: string,
  existingFoodItems: FoodItem[] = [],
  language: VoiceLanguage = 'en-IN'
): ParsedVoiceCommand {
  const text = rawTranscript.trim();
  if (!text) {
    return {
      type: 'UNKNOWN',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ದಯವಿಟ್ಟು ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗಿನ ಉದಾಹರಣೆ ಆಜ್ಞೆಯನ್ನು ಆರಿಸಿ.'
          : language === 'hi-IN'
          ? 'कृपया बोलें या नीचे दिए गए उदाहरण कमांड में से चुनें।'
          : 'Please speak a command or choose one of the examples below.'
    };
  }

  const normalized = normalizeDigitsAndNumbers(text);
  const lower = normalized.toLowerCase();

  // 1. NAVIGATION: Open Add New Product Page (explicitly without product details)
  const isSimpleAddPageIntent =
    /^(?:add\s+(?:a\s+)?new\s+(?:product|item)|open\s+add\s+product)[.!?]*$/i.test(lower) ||
    /^(?:ಹೊಸ\s+ಉತ್ಪನ್ನ(?:ವನ್ನು)?\s+ಸೇರಿಸಿ|ಹೊಸ\s+ಉತ್ಪನ್ನ)[.!?]*$/i.test(lower) ||
    /^(?:नया\s+(?:उत्पाद|प्रोडक्ट)\s+जोड़ें|नया\s+(?:उत्पाद|प्रोडक्ट))[.!?।]*$/i.test(lower);

  if (isSimpleAddPageIntent) {
    return {
      type: 'NAVIGATE',
      navigateTarget: 'add_grocery',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ಹೊಸ ಪ್ಯಾಕೇಜ್ ಮಾಡಿದ ಉತ್ಪನ್ನವನ್ನು ಸೇರಿಸುವ ಪುಟವನ್ನು ತೆರೆಯಲು ಸಿದ್ಧವಾಗಿದೆ.'
          : language === 'hi-IN'
          ? 'नया पैकेज्ड उत्पाद जोड़ने का पेज खोलने के लिए तैयार है।'
          : 'Ready to open the Add Packaged Product page.'
    };
  }

  // 2. NAVIGATION: Show Purchase History
  if (
    lower.includes('purchase history') ||
    lower.includes('supplier history') ||
    lower.includes('ಖರೀದಿ ಇತಿಹಾಸ') ||
    lower.includes('खरीद इतिहास') ||
    lower.includes('परचेज हिस्ट्री')
  ) {
    return {
      type: 'NAVIGATE',
      navigateTarget: 'purchase_history',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ಖರೀದಿ ಮತ್ತು ಪೂರೈಕೆದಾರರ ಇತಿಹಾಸವನ್ನು ತೆರೆಯಲು ಸಿದ್ಧವಾಗಿದೆ.'
          : language === 'hi-IN'
          ? 'खरीद और सप्लायर इतिहास खोलने के लिए तैयार है।'
          : 'Ready to open Purchase & Suppliers History.'
    };
  }

  // 3. NAVIGATION: Open Reports / Analytics
  if (
    lower.includes('report') ||
    lower.includes('analytics') ||
    lower.includes('ವರದಿ') ||
    lower.includes('ರಿಪೋರ್ಟ್') ||
    lower.includes('रिपोर्ट')
  ) {
    return {
      type: 'NAVIGATE',
      navigateTarget: 'waste',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ವ್ಯಾಪಾರ ಮತ್ತು ಸ್ಟಾಕ್ ವರದಿಗಳನ್ನು ತೆರೆಯಲು ಸಿದ್ಧವಾಗಿದೆ.'
          : language === 'hi-IN'
          ? 'बिज़नेस और इन्वेंटरी रिपोर्ट खोलने के लिए तैयार है।'
          : 'Ready to open Business Inventory Reports.'
    };
  }

  // 4. NAVIGATION: Show Low Stock Products
  if (
    lower.includes('low stock') ||
    lower.includes('low-stock') ||
    lower.includes('ಕಡಿಮೆ ಸ್ಟಾಕ್') ||
    lower.includes('कम स्टॉक')
  ) {
    return {
      type: 'NAVIGATE',
      navigateTarget: 'inventory',
      inventoryStatus: 'low_stock',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ಕಡಿಮೆ ಸ್ಟಾಕ್ ಇರುವ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.'
          : language === 'hi-IN'
          ? 'कम स्टॉक वाले उत्पाद दिखाने के लिए तैयार है।'
          : 'Ready to show low-stock packaged products in Inventory Management.'
    };
  }

  // 5. NAVIGATION: Show Available Stock / Open Inventory Page
  if (
    lower.includes('available stock') ||
    lower.includes('open inventory') ||
    lower.includes('show inventory') ||
    lower.includes('ಲಭ್ಯವಿರುವ ಸ್ಟಾಕ್') ||
    lower.includes('ಇನ್ವೆಂಟರಿ ತೆರೆಯಿರಿ') ||
    lower.includes('उपलब्ध स्टॉक') ||
    lower.includes('इन्वेंटरी पेज') ||
    lower.includes('स्टॉक दिखाएं')
  ) {
    return {
      type: 'NAVIGATE',
      navigateTarget: 'inventory',
      inventoryStatus: 'all',
      rawTranscript: text,
      responseSpeech:
        language === 'kn-IN'
          ? 'ಲಭ್ಯವಿರುವ ಎಲ್ಲಾ ಸ್ಟಾಕ್‌ಗಳನ್ನು ತೋರಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.'
          : language === 'hi-IN'
          ? 'उपलब्ध स्टॉक और इन्वेंटरी पेज खोलने के लिए तैयार है।'
          : 'Ready to open Inventory Management and display all available stock.'
    };
  }

  // 6. NAVIGATION: Show Expired Products / Expiring in N Days / Expiry Tracking
  const isAddEntryWithExpiry =
    /(?:add|put|store|stock|ಸೇರಿಸಿ|ಹಾಕಿ|ಇಡಿ|ಆಡ್|जोड़ें|डालें|रखें)/i.test(lower) &&
    /\d+/.test(lower) &&
    Boolean(findMappedFood(lower));

  if (
    !isAddEntryWithExpiry &&
    (lower.includes('expired') ||
      lower.includes('expiring') ||
      lower.includes('expiry') ||
      lower.includes('ಅವಧಿ ಮುಗಿದ') ||
      lower.includes('ಅವಧಿ ಮುಗಿಯುವ') ||
      lower.includes('ಹಾಳಾಗುವ') ||
      lower.includes('ಎಕ್ಸ್‌ಪೈರ್') ||
      lower.includes('एक्सपायर'))
  ) {
    let bucket: 'all' | ExpiryBucketId = 'all';
    if (
      lower.includes('expired') ||
      lower.includes('ಅವಧಿ ಮುಗಿದ') ||
      lower.includes('एक्सपायर हो चुके')
    ) {
      bucket = 'expired';
    } else if (/\b7\b/.test(lower) || lower.includes('seven') || lower.includes('ಏಳು') || lower.includes('सात')) {
      bucket = 'within_7';
    } else if (/\b15\b/.test(lower)) {
      bucket = 'within_15';
    } else if (/\b30\b/.test(lower)) {
      bucket = 'within_30';
    }

    const active = existingFoodItems.filter(i => i.status === 'active' && i.quantity > 0);
    const matchingCount = active.filter(i => {
      const days = calculateDaysRemaining(i.expiryDate, currentDate);
      if (bucket === 'expired') return days < 0;
      if (bucket === 'within_7') return days >= 0 && days <= 7;
      if (bucket === 'within_15') return days >= 0 && days <= 15;
      return days <= 30;
    }).length;

    const bucketText =
      bucket === 'expired'
        ? language === 'kn-IN'
          ? `ಅವಧಿ ಮುಗಿದ ${matchingCount} ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.`
          : language === 'hi-IN'
          ? `${matchingCount} एक्सपायर हो चुके उत्पाद दिखाने के लिए तैयार है।`
          : `Found ${matchingCount} expired batch(es). Ready to open Expiry Management.`
        : bucket === 'within_7'
        ? language === 'kn-IN'
          ? `7 ದಿನಗಳಲ್ಲಿ ಅವಧಿ ಮುಗಿಯುವ ${matchingCount} ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.`
          : language === 'hi-IN'
          ? `7 दिनों में एक्सपायर होने वाले ${matchingCount} उत्पाद दिखाने के लिए तैयार है।`
          : `Found ${matchingCount} batch(es) expiring within 7 days. Ready to open Expiry Management.`
        : language === 'kn-IN'
        ? `ಅವಧಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಪುಟವನ್ನು ತೆರೆಯಲು ಸಿದ್ಧವಾಗಿದೆ (${matchingCount} ಉತ್ಪನ್ನಗಳು ಗಮನ ಬೇಕು).`
        : language === 'hi-IN'
        ? `एक्सपायरी ट्रैकिंग पेज खोलने के लिए तैयार है (${matchingCount} उत्पादों पर ध्यान आवश्यक है)।`
        : `Found ${matchingCount} batch(es) nearing expiry or expired. Ready to open Expiry Management.`;

    return {
      type: 'NAVIGATE',
      navigateTarget: 'expiry',
      expiryBucket: bucket,
      rawTranscript: text,
      responseSpeech: bucketText
    };
  }

  // 7. SEARCH PRODUCT IN INVENTORY
  const enSearchMatch = lower.match(
    /(?:search\s+(?:for\s+)?|find\s+|do we have\s+|check stock for\s+|check if we have\s+|look up\s+)(.+)/i
  );
  const knSearch =
    lower.includes('ಹುಡುಕಿ') ||
    lower.includes('ಇದೆಯಾ') ||
    lower.includes('ಇದೆಯೇ') ||
    lower.includes('ಇದೆನಾ');
  const hiSearch =
    lower.includes('खोजें') ||
    lower.includes('खोजो') ||
    lower.includes('ढूंढो') ||
    lower.includes('ढूंढें') ||
    lower.includes('क्या हमारे पास') ||
    lower.includes('है क्या');

  if ((enSearchMatch && enSearchMatch[1]) || knSearch || hiSearch) {
    let query = enSearchMatch?.[1]
      ? enSearchMatch[1].replace(/[?.!।]/g, '').trim()
      : lower
          .replace(/(?:ಹುಡುಕಿ|ಇದೆಯಾ|ಇದೆಯೇ|ಇದೆನಾ|ತೋರಿಸಿ|ನಮ್ಮಲ್ಲಿ|ಅಂಗಡಿಯಲ್ಲಿ|ಪ್ಯಾಕೆಟ್\u200c?(?:ಗಳನ್ನು|ಗಳು|ಗಳ)?|खोजें|खोजो|ढूंढो|ढूंढें|क्या हमारे पास|हमारे पास|है क्या|के पैकेट|के|पैकेट|है|क्या)/gi, ' ')
          .replace(/[?.!।]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

    const mapped = findMappedFood(query) || findMappedFood(lower);
    const searchQuery = mapped ? mapped.searchTerm : query || text;
    const matchedItem = findInventoryItemMatch(searchQuery, existingFoodItems);

    const responseSpeech = matchedItem
      ? language === 'kn-IN'
        ? `ಹೌದು, ${matchedItem.name} (${matchedItem.quantity} ${matchedItem.unit}) ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಲಭ್ಯವಿದೆ.`
        : language === 'hi-IN'
        ? `हाँ, ${matchedItem.name} (${matchedItem.quantity} ${matchedItem.unit}) स्टॉक में उपलब्ध है।`
        : `Found ${matchedItem.name} (${matchedItem.quantity} ${matchedItem.unit}) in inventory. Ready to display results.`
      : language === 'kn-IN'
      ? `ಸ್ಟಾಕ್‌ನಲ್ಲಿ "${searchQuery}" ಹುಡುಕಲು ಸಿದ್ಧವಾಗಿದೆ.`
      : language === 'hi-IN'
      ? `इन्वेंटरी में "${searchQuery}" खोजने के लिए तैयार है।`
      : `Ready to search inventory for "${searchQuery}".`;

    return {
      type: 'SEARCH_ITEM',
      rawTranscript: text,
      targetItemName: searchQuery,
      matchedItemId: matchedItem?.id,
      responseSpeech
    };
  }

  // 8. UPDATE QUANTITY / DEDUCT USAGE
  const isSetQuantityIntent =
    lower.includes('update') ||
    lower.includes('set') ||
    lower.includes('change quantity') ||
    lower.includes('quantity to') ||
    lower.includes('ಬದಲಾಯಿಸಿ') ||
    lower.includes('ಪ್ರಮಾಣ') ||
    lower.includes('मात्रा') ||
    lower.includes('करें');

  const isDeductIntent =
    /(?:use|used|sold|sale|deduct|finish|consume)\s+/i.test(lower) ||
    lower.includes('ಬಳಸಿದ್ದೇನೆ') ||
    lower.includes('ಮಾರಾಟ') ||
    lower.includes('ಬಳಸಿ') ||
    lower.includes('बेचा') ||
    lower.includes('इस्तेमाल किया') ||
    lower.includes('खत्म');

  if ((isSetQuantityIntent && /\d+/.test(lower)) || isDeductIntent) {
    const qtyMatch = lower.match(/(\d+(?:\.\d+)?)/);
    const qty = qtyMatch?.[1] ? parseFloat(qtyMatch[1]) : 1;
    const mode: 'set' | 'deduct' = isDeductIntent && !isSetQuantityIntent ? 'deduct' : 'set';

    let targetText = lower
      .replace(/(?:update|set|change|quantity|to|use|used|sold|sale|deduct|finish|consume|of|the|ಪ್ರಮಾಣವನ್ನು|ಪ್ರಮಾಣ|ಬದಲಾಯಿಸಿ|ಕ್ಕೆ|ಬಳಸಿದ್ದೇನೆ|ಮಾರಾಟ|ಬಳಸಿ|की मात्रा|मात्रा|करें|बेचा|इस्तेमाल किया|खत्म)/gi, ' ')
      .replace(/\d+(?:\.\d+)?/g, ' ')
      .replace(/[?.!।,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const mapped = findMappedFood(targetText) || findMappedFood(lower);
    const searchKey = mapped ? mapped.searchTerm : targetText;
    const matchedItem = findInventoryItemMatch(searchKey, existingFoodItems);
    const displayName = matchedItem?.name || mapped?.canonical || searchKey || 'Product';

    const responseSpeech =
      mode === 'set'
        ? language === 'kn-IN'
          ? `${displayName} ಪ್ರಮಾಣವನ್ನು ${qty}ಕ್ಕೆ ಬದಲಾಯಿಸಲು ದೃಢೀಕರಿಸಿ.`
          : language === 'hi-IN'
          ? `${displayName} की मात्रा ${qty} करने की पुष्टि करें।`
          : `Ready to update ${displayName} quantity to ${qty}. Please confirm before saving.`
        : language === 'kn-IN'
        ? `${displayName} ನಿಂದ ${qty} ಕಡಿತಗೊಳಿಸಲು ದೃಢೀಕರಿಸಿ.`
        : language === 'hi-IN'
        ? `${displayName} से ${qty} घटाने की पुष्टि करें।`
        : `Ready to deduct ${qty} from ${displayName}. Please confirm before saving.`;

    return {
      type: 'UPDATE_QUANTITY',
      rawTranscript: text,
      targetItemName: displayName,
      targetQuantity: qty,
      quantityMode: mode,
      matchedItemId: matchedItem?.id,
      responseSpeech
    };
  }

  // 9. VOICE-BASED PRODUCT ENTRY (Add Item)
  let quantity = 1;
  const qtyMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (qtyMatch && qtyMatch[1]) {
    const parsedQty = parseFloat(qtyMatch[1]);
    if (!isNaN(parsedQty) && parsedQty > 0) {
      quantity = parsedQty;
    }
  }

  let unit = 'Packets';
  let foundUnit = false;
  for (const item of UNIT_PATTERNS) {
    if (item.pattern.test(lower)) {
      unit = item.unit;
      foundUnit = true;
      break;
    }
  }

  const mappedFood = findMappedFood(lower);
  if (!foundUnit && mappedFood?.defaultUnit) {
    unit = mappedFood.defaultUnit;
  }

  let storageLocation: StorageLocation = mappedFood?.defaultStorage || 'Warehouse / Dry Storage';
  for (const [loc, keys] of Object.entries(STORAGE_KEYWORDS)) {
    if (keys.some(k => lower.includes(k.toLowerCase()))) {
      storageLocation = loc as StorageLocation;
      break;
    }
  }

  let price = 100;
  const priceMatch =
    lower.match(/(?:for|price|rs\.?|inr|₹|ರೂಪಾಯಿ|रुपये)\s*(\d+)/i) ||
    lower.match(/(\d+)\s*(?:rupees|rs|ರೂಪಾಯಿ|रुपये)/i);
  if (priceMatch && priceMatch[1]) {
    price = parseInt(priceMatch[1], 10);
  }

  // Clean product name cleanly removing expiry phrases, numbers, units, and action verbs
  const monthKeysRegex = Object.keys(MONTH_NAME_MAP).join('|');
  let name = normalized
    .replace(/^(?:add|put|store|stock)\s+/i, '')
    .replace(new RegExp(`(?:with\\s+)?(?:expiry\\s+date|expires?\\s+on|expiring\\s+on|expiry)\\s*(?:is\\s*)?(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${monthKeysRegex})[,\\s]+20\\d{2}|(?:${monthKeysRegex})\\s+\\d{1,2}(?:st|nd|rd|th)?[,\\s]+20\\d{2}|20\\d{2}-\\d{1,2}-\\d{1,2}|\\d{1,2}[/-]\\d{1,2}[/-]20\\d{2})`, 'gi'), ' ')
    .replace(/(?:ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕದೊಂದಿಗೆ|ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕ|ದಿನಾಂಕದೊಂದಿಗೆ|एक्सपायरी डेट के साथ|एक्सपायरी डेट|की तारीख के साथ)/gi, ' ')
    .replace(new RegExp(`\\d{1,2}\\s+(?:${monthKeysRegex})\\s+20\\d{2}`, 'gi'), ' ')
    .replace(/(?:ನಲ್ಲಿ|ಒಳಗೆ|ದಲ್ಲಿ|ಗಳಲ್ಲಿ|ಮೇಲೆ|ರ)/g, ' ')
    .replace(/(?:ಸೇರಿಸಿ|ಹಾಕಿ|ಇಡಿ|ಆಡ್ ಮಾಡಿ|ಆಡ್)/g, ' ')
    .replace(/(?:जोड़ें|डालें|रखें|ऐड करें|ऐड|करें|में|पर|के अंदर|की|के साथ)/g, ' ')
    .replace(/(?:ಫ್ರಿಡ್ಜ್‌?|ಫ್ರಿಜ್|ಫ್ರೀಜರ್‌?|ಕಪಾಟು|ಗೋದಾಮು|ಶೆಲ್ಫ್|ಕೌಂಟರ್)/g, ' ')
    .replace(/(?:फ्रिज|फ्रीज|फ्रीजर|अलमारी|गोदाम|शेल्फ|काउंटर)/g, ' ')
    .replace(/(?:ಪ್ಯಾಕೆಟ್‌?(?:ಗಳು)?|ಪ್ಯಾಕ್|ಬಾಕ್ಸ್|ಕಾರ್ಟನ್|ಚೀಲ|ಕೆಜಿ|ಗ್ರಾಂ|ಲೀಟರ್|ಬಾಟಲ್|ತುಂಡು(?:ಗಳು)?|ಪೀಸ್)/g, ' ')
    .replace(/(?:पैकेट|पैक|बॉक्स|कार्टन|बैग|किलो(?:ग्राम)?|केजी|ग्राम|लीटर|बोतल|पीस)/g, ' ')
    .replace(/(?:in|into|to|inside|on)\s+(?:the\s+)?(?:fridge|refrigerator|freezer|warehouse|shelf|display|cupboard|pantry|counter)/gi, ' ')
    .replace(/(?:expiring|expires?)\s+(?:in\s+)?(?:\d+\s+(?:days?|months?|weeks?)|tomorrow|today|next week)/gi, ' ')
    .replace(/(?:for\s+\d+\s*(?:rupees|rs)?)/gi, ' ')
    .replace(/\d+(?:\.\d+)?\s*(?:packets?|pkts?|packs?|boxes?|cartons?|bags?|kg|kgs|g|grams?|litres?|liters?|ml|pieces?|pcs|cans?|bottles?|jars?)/gi, ' ')
    .replace(/\b(?:of|the|a|an|with)\b/gi, ' ')
    .replace(/\d+(?:\.\d+)?/g, ' ')
    .replace(/[?.!,।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let category: FoodCategory = 'Other Packaged';
  let detectedCategory = false;

  if (mappedFood) {
    name = mappedFood.canonical;
    category = mappedFood.category;
    detectedCategory = true;
  } else {
    if (!name || name.length < 2) {
      for (const [, words] of Object.entries(CATEGORY_KEYWORDS)) {
        for (const word of words) {
          if (lower.includes(word.toLowerCase())) {
            name = word.charAt(0).toUpperCase() + word.slice(1);
            break;
          }
        }
        if (name && name.length >= 2) break;
      }
      if (!name || name.length < 2) {
        name =
          language === 'kn-IN'
            ? 'ಪ್ಯಾಕೇಜ್ ಉತ್ಪನ್ನ'
            : language === 'hi-IN'
            ? 'पैकेज्ड उत्पाद'
            : 'Packaged Product';
      }
    } else if (/^[a-zA-Z\s]+$/.test(name)) {
      name = name
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }

    for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
      if (words.some(w => lower.includes(w.toLowerCase()))) {
        category = cat as FoodCategory;
        detectedCategory = true;
        break;
      }
    }

    if (!detectedCategory) {
      for (const [key, est] of Object.entries(SHELF_LIFE_ESTIMATES)) {
        if (name.toLowerCase().includes(key.toLowerCase())) {
          category = est.category;
          storageLocation = est.storage;
          break;
        }
      }
    }
  }

  const expiryDate = parseExpiryDateFromSpeech(lower, currentDate);
  const locLabel = STORAGE_LABELS[language][storageLocation] || storageLocation;

  const responseSpeech =
    language === 'kn-IN'
      ? `${quantity} ${unit} ${name} (${locLabel}, ಅವಧಿ: ${expiryDate}) ಗುರುತಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ದೃಢೀಕರಿಸಿ.`
      : language === 'hi-IN'
      ? `${quantity} ${unit} ${name} (${locLabel}, एक्सपायरी: ${expiryDate}) पहचाना गया है। कृपया जाँच करें और पुष्टि करें।`
      : `Recognized ${quantity} ${unit} of ${name} in ${storageLocation} (expires ${expiryDate}). Review or edit fields below, then confirm to save.`;

  return {
    type: 'ADD_ITEM',
    rawTranscript: text,
    responseSpeech,
    itemData: {
      name,
      category,
      quantity,
      unit,
      storageLocation,
      expiryDate,
      price
    }
  };
}
