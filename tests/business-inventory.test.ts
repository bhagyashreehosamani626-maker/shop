import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { buildSeedMasterItems } from '../src/data/masterDefaults.ts';
import { PACKAGED_CATEGORIES } from '../src/types.ts';
import { calculateDaysRemaining, classifyExpiryBucket } from '../src/utils/expiryCalculator.ts';
import {
  BUSINESS_TYPES,
  getRoleDisplayLabel,
  isBusinessOwner,
  isOwnerOrManager,
  normalizeBusinessRole
} from '../src/utils/roles.ts';
import { toPublicAppUser } from '../server/auth.ts';

const FORBIDDEN_FRESH_PRODUCE_PATTERN =
  /\b(tomato(?:es)?|onion(?:s)?|potatoes|potato(?!\s+chips)|spinach|banana(?:s)?|apple(?:s)?|orange(?:s)?|carrot(?:s)?|cucumber(?:s)?|cabbage|cauliflower|broccoli|vegetables?|fruits?)\b/i;

test('Packaged catalog, categories, shelf-life rules, and kitchen prep contain zero fresh fruits or vegetables', () => {
  for (const cat of PACKAGED_CATEGORIES) {
    assert.doesNotMatch(cat, FORBIDDEN_FRESH_PRODUCE_PATTERN);
  }

  const seedItems = buildSeedMasterItems('test-owner');
  assert.ok(seedItems.length >= 12, 'Expected at least 12 packaged master SKUs');
  for (const item of seedItems) {
    assert.doesNotMatch(item.groceryName, FORBIDDEN_FRESH_PRODUCE_PATTERN);
    assert.doesNotMatch(item.category, FORBIDDEN_FRESH_PRODUCE_PATTERN);
    assert.ok(item.brand, `Expected brand for packaged SKU: ${item.groceryName}`);
  }

  const mockDataSource = readFileSync(path.resolve('src/data/mockData.ts'), 'utf8');
  assert.doesNotMatch(mockDataSource, FORBIDDEN_FRESH_PRODUCE_PATTERN);
});

test('classifyExpiryBucket classifies all 7 packaged expiry tiers accurately', () => {
  const ref = '2026-10-10';
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-08', ref)), 'expired');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-10', ref)), 'today');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-11', ref)), 'tomorrow');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-12', ref)), 'within_7');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-17', ref)), 'within_7');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-18', ref)), 'within_15');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-25', ref)), 'within_15');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-10-26', ref)), 'within_30');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-11-09', ref)), 'within_30');
  assert.equal(classifyExpiryBucket(calculateDaysRemaining('2026-11-10', ref)), 'safe');
});

test('RBAC role helpers normalize legacy and business roles cleanly', () => {
  assert.equal(normalizeBusinessRole('business_owner'), 'business_owner');
  assert.equal(normalizeBusinessRole('household_admin'), 'business_owner');
  assert.equal(normalizeBusinessRole('manager'), 'manager');
  assert.equal(normalizeBusinessRole('staff'), 'staff');
  assert.equal(normalizeBusinessRole('member'), 'staff');
  assert.equal(normalizeBusinessRole(undefined), 'staff');

  assert.equal(getRoleDisplayLabel('business_owner'), 'Business Owner');
  assert.equal(getRoleDisplayLabel('manager'), 'Manager');
  assert.equal(getRoleDisplayLabel('staff'), 'Staff Member');

  assert.equal(isBusinessOwner('business_owner'), true);
  assert.equal(isBusinessOwner('manager'), false);
  assert.equal(isOwnerOrManager('business_owner'), true);
  assert.equal(isOwnerOrManager('manager'), true);
  assert.equal(isOwnerOrManager('staff'), false);
});

test('Supermarket-only mode locks businessType to Supermarket and omits invite codes', () => {
  assert.deepEqual(BUSINESS_TYPES, ['Supermarket']);

  const publicUser = toPublicAppUser(
    {
      userId: 'u-1',
      householdId: 'hh-1',
      name: 'Store Owner',
      email: 'owner@supermarket.test',
      notificationEmail: 'owner@supermarket.test',
      passwordHash: 'hash',
      relation: 'Business Owner',
      memberRole: 'business_owner',
      emailNotificationsEnabled: true,
      smsNotificationsEnabled: false,
      expiryWarningDays: 7,
      lowStockThreshold: 5,
      notifyOnDayOfExpiry: true,
      notifyOnExpired: true,
      browserNotificationsEnabled: false,
      avatar: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z'
    },
    {
      householdId: 'hh-1',
      name: 'Sunrise Supermarket',
      businessType: 'Supermarket',
      adminUserId: 'u-1',
      maxMembers: 6,
      currency: '₹',
      referenceDate: '2026-01-01',
      createdAt: '2026-01-01T00:00:00.000Z'
    }
  );

  assert.equal(publicUser.businessType, 'Supermarket');
  assert.equal(publicUser.role, 'Supermarket');
  assert.equal('inviteCode' in publicUser, false);
});
