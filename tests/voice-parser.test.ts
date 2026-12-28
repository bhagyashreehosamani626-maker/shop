import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseVoiceCommand } from '../src/utils/voiceAssistantParser.ts';
import type { FoodItem } from '../src/types.ts';

const SAMPLE_DATE = '2026-10-10';

const SAMPLE_ITEMS: FoodItem[] = [
  {
    id: 'item-milk-1',
    userId: 'u1',
    name: 'Nandini Milk Packet',
    category: 'Dairy & Milk Products',
    quantity: 18,
    unit: 'Packets',
    purchaseDate: '2026-10-09',
    expiryDate: '2026-10-12',
    price: 450,
    storageLocation: 'Refrigerator',
    status: 'active'
  },
  {
    id: 'item-biscuit-1',
    userId: 'u1',
    name: 'Marie Biscuit Packet',
    category: 'Biscuits & Chocolates',
    quantity: 12,
    unit: 'Packets',
    purchaseDate: '2026-10-01',
    expiryDate: '2026-12-31',
    price: 240,
    storageLocation: 'Display Shelf / Counter',
    status: 'active'
  }
];

test('Voice-based product entry parses product name, quantity, unit, and explicit calendar expiry date across EN/KN/HI', () => {
  const en = parseVoiceCommand(
    'Add 20 biscuit packets with expiry date 15 January 2027.',
    SAMPLE_DATE,
    SAMPLE_ITEMS,
    'en-IN'
  );
  assert.equal(en.type, 'ADD_ITEM');
  assert.equal(en.itemData?.name, 'Biscuit Packet');
  assert.equal(en.itemData?.quantity, 20);
  assert.equal(en.itemData?.unit, 'Packets');
  assert.equal(en.itemData?.expiryDate, '2027-01-15');

  const kn = parseVoiceCommand(
    '20 ಬಿಸ್ಕತ್ ಪ್ಯಾಕೆಟ್ ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕ 15 ಜನವರಿ 2027 ಸೇರಿಸಿ.',
    SAMPLE_DATE,
    SAMPLE_ITEMS,
    'kn-IN'
  );
  assert.equal(kn.type, 'ADD_ITEM');
  assert.equal(kn.itemData?.name, 'Biscuit Packet');
  assert.equal(kn.itemData?.quantity, 20);
  assert.equal(kn.itemData?.unit, 'Packets');
  assert.equal(kn.itemData?.expiryDate, '2027-01-15');

  const hi = parseVoiceCommand(
    '20 बिस्कुट पैकेट एक्सपायरी डेट 15 जनवरी 2027 जोड़ें।',
    SAMPLE_DATE,
    SAMPLE_ITEMS,
    'hi-IN'
  );
  assert.equal(hi.type, 'ADD_ITEM');
  assert.equal(hi.itemData?.name, 'Biscuit Packet');
  assert.equal(hi.itemData?.quantity, 20);
  assert.equal(hi.itemData?.unit, 'Packets');
  assert.equal(hi.itemData?.expiryDate, '2027-01-15');
});

test('Multilingual navigation commands route to existing pages in English, Kannada, and Hindi', () => {
  const addEn = parseVoiceCommand('Add a new product.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const addKn = parseVoiceCommand('ಹೊಸ ಉತ್ಪನ್ನವನ್ನು ಸೇರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const addHi = parseVoiceCommand('नया उत्पाद जोड़ें।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(addEn.type, 'NAVIGATE');
  assert.equal(addEn.navigateTarget, 'add_grocery');
  assert.equal(addKn.navigateTarget, 'add_grocery');
  assert.equal(addHi.navigateTarget, 'add_grocery');

  const expEn = parseVoiceCommand('Show expired products.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const expKn = parseVoiceCommand('ಅವಧಿ ಮುಗಿದ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const expHi = parseVoiceCommand('एक्सपायर हो चुके उत्पाद दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(expEn.navigateTarget, 'expiry');
  assert.equal(expEn.expiryBucket, 'expired');
  assert.equal(expKn.expiryBucket, 'expired');
  assert.equal(expHi.expiryBucket, 'expired');

  const sevenEn = parseVoiceCommand('Show products expiring in seven days.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const sevenKn = parseVoiceCommand('ಏಳು ದಿನಗಳಲ್ಲಿ ಅವಧಿ ಮುಗಿಯುವ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const sevenHi = parseVoiceCommand('सात दिनों में एक्सपायर होने वाले उत्पाद दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(sevenEn.navigateTarget, 'expiry');
  assert.equal(sevenEn.expiryBucket, 'within_7');
  assert.equal(sevenKn.expiryBucket, 'within_7');
  assert.equal(sevenHi.expiryBucket, 'within_7');

  const lowEn = parseVoiceCommand('Show low stock products.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const lowKn = parseVoiceCommand('ಕಡಿಮೆ ಸ್ಟಾಕ್ ಇರುವ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const lowHi = parseVoiceCommand('कम स्टॉक वाले उत्पाद दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(lowEn.navigateTarget, 'inventory');
  assert.equal(lowEn.inventoryStatus, 'low_stock');
  assert.equal(lowKn.inventoryStatus, 'low_stock');
  assert.equal(lowHi.inventoryStatus, 'low_stock');

  const availEn = parseVoiceCommand('Show available stock.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const availKn = parseVoiceCommand('ಲಭ್ಯವಿರುವ ಸ್ಟಾಕ್ ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const availHi = parseVoiceCommand('उपलब्ध स्टॉक दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(availEn.navigateTarget, 'inventory');
  assert.equal(availEn.inventoryStatus, 'all');
  assert.equal(availKn.inventoryStatus, 'all');
  assert.equal(availHi.inventoryStatus, 'all');

  const phEn = parseVoiceCommand('Show purchase history.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const phKn = parseVoiceCommand('ಖರೀದಿ ಇತಿಹಾಸ ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const phHi = parseVoiceCommand('खरीद इतिहास दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(phEn.navigateTarget, 'purchase_history');
  assert.equal(phKn.navigateTarget, 'purchase_history');
  assert.equal(phHi.navigateTarget, 'purchase_history');

  const repEn = parseVoiceCommand('Open reports.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const repKn = parseVoiceCommand('ವರದಿ ತೋರಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const repHi = parseVoiceCommand('रिपोर्ट दिखाएं।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(repEn.navigateTarget, 'waste');
  assert.equal(repKn.navigateTarget, 'waste');
  assert.equal(repHi.navigateTarget, 'waste');
});

test('Multilingual search and quantity update commands resolve inventory items in EN/KN/HI', () => {
  const sEn = parseVoiceCommand('Search for milk packets.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const sKn = parseVoiceCommand('ಹಾಲಿನ ಪ್ಯಾಕೆಟ್‌ಗಳನ್ನು ಹುಡುಕಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const sHi = parseVoiceCommand('दूध के पैकेट खोजें।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(sEn.type, 'SEARCH_ITEM');
  assert.equal(sEn.targetItemName, 'Milk');
  assert.equal(sEn.matchedItemId, 'item-milk-1');
  assert.equal(sKn.matchedItemId, 'item-milk-1');
  assert.equal(sHi.matchedItemId, 'item-milk-1');

  const uEn = parseVoiceCommand('Update biscuit quantity to 50.', SAMPLE_DATE, SAMPLE_ITEMS, 'en-IN');
  const uKn = parseVoiceCommand('ಬಿಸ್ಕತ್ ಪ್ರಮಾಣವನ್ನು 50ಕ್ಕೆ ಬದಲಾಯಿಸಿ.', SAMPLE_DATE, SAMPLE_ITEMS, 'kn-IN');
  const uHi = parseVoiceCommand('बिस्कुट की मात्रा 50 करें।', SAMPLE_DATE, SAMPLE_ITEMS, 'hi-IN');
  assert.equal(uEn.type, 'UPDATE_QUANTITY');
  assert.equal(uEn.targetQuantity, 50);
  assert.equal(uEn.quantityMode, 'set');
  assert.equal(uEn.matchedItemId, 'item-biscuit-1');
  assert.equal(uKn.targetQuantity, 50);
  assert.equal(uKn.matchedItemId, 'item-biscuit-1');
  assert.equal(uHi.targetQuantity, 50);
  assert.equal(uHi.matchedItemId, 'item-biscuit-1');
});
