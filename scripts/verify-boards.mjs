import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_TEMPLATES,
  DEFAULT_BOARD,
  createBoardFromConfig,
  computeBoardMetrics,
  getTemplateById,
} from '../src/data/boardTemplates.js';
import { buildLostBallEmail } from '../src/utils/emailNotifier.js';

test('all 6 organization board templates are defined with categories and items', () => {
  const ids = BOARD_TEMPLATES.map((t) => t.id);
  for (const required of ['cricket', 'trust', 'community', 'party', 'society', 'custom']) {
    assert.ok(ids.includes(required), `Missing template: ${required}`);
    const tpl = getTemplateById(required);
    assert.ok(tpl.categories.length >= 4, `${required} should have >= 4 categories`);
    assert.ok(tpl.itemTypes.length >= 3, `${required} should have >= 3 item types`);
  }
  assert.equal(DEFAULT_BOARD.id, 'cca-default');
});

test('createBoardFromConfig builds custom Trust, Samaj, Party, Society, and Custom boards', () => {
  const trust = createBoardFromConfig({
    name: 'Shri Seva Trust',
    templateId: 'trust',
    categories: ['Donation', 'Medical Aid', 'Food Drive', 'Donation'],
    itemTypes: ['Food Kit', 'Blanket'],
  });
  assert.equal(trust.name, 'Shri Seva Trust');
  assert.equal(trust.memberLabel, 'Trustee / Donor');
  assert.deepEqual(trust.categories, ['Donation', 'Medical Aid', 'Food Drive']);
  assert.deepEqual(trust.itemTypes, ['Food Kit', 'Blanket']);

  const samaj = createBoardFromConfig({
    name: 'Patel Samaj Mandal',
    templateId: 'community',
    memberLabel: 'Family Head',
  });
  assert.equal(samaj.membersLabel, 'Family Heads');
  assert.equal(samaj.fundsLabel, 'Community Funds');

  const party = createBoardFromConfig({
    name: 'Goa Reunion 2026',
    templateId: 'party',
  });
  assert.equal(party.icon, '🎉');
  assert.equal(party.fundsLabel, 'Shared Pool');
});

test('computeBoardMetrics isolates transactions, items, and members per board', () => {
  const trustId = 'b-trust';
  const partyId = 'b-party';

  const transactions = [
    { boardId: trustId, type: 'INCOME', amount: 15000 },
    { boardId: trustId, type: 'EXPENSE', amount: 4500 },
    { boardId: partyId, type: 'INCOME', amount: 8000 },
    { boardId: partyId, type: 'EXPENSE', amount: 9200 },
  ];

  const items = [
    { boardId: trustId, action: 'ADDED', quantity: 50 },
    { boardId: trustId, action: 'ISSUED', quantity: 18 },
    { boardId: trustId, action: 'LOST', quantity: 2 },
    { boardId: trustId, action: 'RETURNED', quantity: 1 },
    { boardId: partyId, action: 'ADDED', quantity: 10 },
  ];

  const members = [
    { boardId: trustId, name: 'Trustee A' },
    { boardId: trustId, name: 'Trustee B' },
    { boardId: partyId, name: 'Friend 1' },
  ];

  const trustMetrics = computeBoardMetrics({ boardId: trustId, transactions, items, members });
  assert.equal(trustMetrics.totalIncome, 15000);
  assert.equal(trustMetrics.totalExpense, 4500);
  assert.equal(trustMetrics.netBalance, 10500);
  assert.equal(trustMetrics.netItemStock, 31);
  assert.equal(trustMetrics.memberCount, 2);

  const partyMetrics = computeBoardMetrics({ boardId: partyId, transactions, items, members });
  assert.equal(partyMetrics.netBalance, -1200);
  assert.equal(partyMetrics.netItemStock, 10);
  assert.equal(partyMetrics.memberCount, 1);
});

test('buildLostBallEmail formats optional price and default quantity cleanly', () => {
  const withPrice = buildLostBallEmail({
    player: { name: 'Devam', email: 'devam@example.com' },
    ball: { quantity: 1, price: 75, reason: 'Lost on road', date: '2026-12-15T00:00:00.000Z' },
  });
  assert.match(withPrice.subject, /1 ball\)/);
  assert.match(withPrice.body, /₹75/);
  assert.match(withPrice.body, /Devam/);

  const withoutPrice = buildLostBallEmail({
    player: { name: 'Hardik', email: 'hardik@example.com' },
    ball: { quantity: 2, price: null, reason: 'Hit in water', date: '2026-12-15T00:00:00.000Z' },
  });
  assert.match(withoutPrice.subject, /2 balls\)/);
  assert.match(withoutPrice.body, /Not specified/);
});
