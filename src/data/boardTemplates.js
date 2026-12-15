export const BOARD_TEMPLATES = [
  {
    id: 'cricket',
    name: 'Cricket / Sports Club',
    icon: '🏏',
    tagline: 'Track match fees, equipment inventory, player dues, rules & matches.',
    memberLabel: 'Player',
    membersLabel: 'Players',
    fundsLabel: 'Fund Management',
    inventoryLabel: 'Ball & Gear Inventory',
    rulesLabel: 'Club Rules',
    eventsLabel: 'Matches',
    categories: ['Match Fee', 'Balls', 'Bats', 'Stumps', 'Turf / Ground', 'Refreshments', 'Tournament', 'Other'],
    itemTypes: ['Tennis Ball', 'Leather Ball', 'Cricket Bat', 'Stumps Set', 'Jersey'],
  },
  {
    id: 'trust',
    name: 'Charitable Trust / NGO',
    icon: '🏛️',
    tagline: 'Manage donations, relief drives, trustee approvals, grants & aid assets.',
    memberLabel: 'Trustee / Donor',
    membersLabel: 'Trustees & Donors',
    fundsLabel: 'Trust Ledger',
    inventoryLabel: 'Relief & Assets',
    rulesLabel: 'Trust Deed & Bylaws',
    eventsLabel: 'Drives & Events',
    categories: ['General Donation', 'Medical Aid', 'Education Grant', 'Food Drive', 'Scholarship', 'Admin Expense', 'Other'],
    itemTypes: ['Food Kit', 'Medicine Box', 'School Bag', 'Blanket', 'Medical Equipment'],
  },
  {
    id: 'community',
    name: 'Community / Samaj Mandal',
    icon: '🤝',
    tagline: 'Organize mandal memberships, festival funds, bhojan, hall assets & welfare.',
    memberLabel: 'Member / Family',
    membersLabel: 'Members & Families',
    fundsLabel: 'Community Funds',
    inventoryLabel: 'Hall & Utensils',
    rulesLabel: 'Mandal Guidelines',
    eventsLabel: 'Samaj Gatherings',
    categories: ['Annual Membership', 'Festival Fund', 'Prasad / Bhojan', 'Hall Maintenance', 'Education Aid', 'Welfare Support', 'Other'],
    itemTypes: ['Chairs & Tables', 'Utensil Set', 'Sound System', 'Tent / Mandap', 'Puja Kit'],
  },
  {
    id: 'party',
    name: 'Party / Trip / Group Pool',
    icon: '🎉',
    tagline: 'Split group pool contributions, food, travel, stay & party supplies.',
    memberLabel: 'Participant',
    membersLabel: 'Participants',
    fundsLabel: 'Shared Pool',
    inventoryLabel: 'Supplies & Gear',
    rulesLabel: 'Group Rules',
    eventsLabel: 'Meetups & Trips',
    categories: ['Pool Contribution', 'Food & Drinks', 'Venue / Stay', 'Travel / Fuel', 'Decor & Music', 'Games & Prizes', 'Other'],
    itemTypes: ['Beverages Pack', 'Snack Box', 'Decor Kit', 'Portable Speaker', 'Board Game'],
  },
  {
    id: 'society',
    name: 'Housing Society / RWA',
    icon: '🏢',
    tagline: 'Track flat maintenance, security, repairs, water/power bills & society assets.',
    memberLabel: 'Resident / Flat',
    membersLabel: 'Residents & Flats',
    fundsLabel: 'Maintenance Ledger',
    inventoryLabel: 'Society Assets',
    rulesLabel: 'Society Bylaws',
    eventsLabel: 'AGM & Notices',
    categories: ['Monthly Maintenance', 'Water & Electricity', 'Security Staff', 'Lift & Repairs', 'Gardening', 'Festival Fund', 'Other'],
    itemTypes: ['Water Pump', 'CCTV Camera', 'Fire Extinguisher', 'Master Keys', 'Tool Kit'],
  },
  {
    id: 'custom',
    name: 'Custom Organization Board',
    icon: '⚡',
    tagline: 'Define your own organization name, member title, categories & tracked items.',
    memberLabel: 'Member',
    membersLabel: 'Members',
    fundsLabel: 'Funds & Ledger',
    inventoryLabel: 'Items & Assets',
    rulesLabel: 'Guidelines',
    eventsLabel: 'Events',
    categories: ['Contribution', 'Operating Expense', 'Equipment', 'Event', 'Other'],
    itemTypes: ['Standard Item', 'Asset', 'Supply Kit'],
  },
];

export const BOARD_ICONS = ['🏏', '🏛️', '🤝', '🎉', '🏢', '⚡', '⚽', '🏸', '📚', '💼', '🌿', '🎵'];

export const DEFAULT_BOARD_ID = 'cca-default';

export const DEFAULT_BOARD = {
  id: DEFAULT_BOARD_ID,
  name: 'CCA Chintamani',
  templateId: 'cricket',
  icon: '🏏',
  description: 'Chintamani Cricket Association — funds, ball inventory, players, rules & live matches.',
  memberLabel: 'Player',
  membersLabel: 'Players',
  fundsLabel: 'Fund Management',
  inventoryLabel: 'Ball Inventory',
  rulesLabel: 'Rules',
  eventsLabel: 'Matches',
  categories: ['Match Fee', 'Balls', 'Bats', 'Stumps', 'Turf / Ground', 'Refreshments', 'Tournament', 'Other'],
  itemTypes: ['Tennis Ball', 'Leather Ball', 'Cricket Bat', 'Stumps Set'],
  isDefault: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export function getTemplateById(templateId) {
  return BOARD_TEMPLATES.find((t) => t.id === templateId) || BOARD_TEMPLATES[BOARD_TEMPLATES.length - 1];
}

export function createBoardFromConfig({
  id,
  name,
  templateId = 'custom',
  icon,
  description = '',
  memberLabel,
  membersLabel,
  categories,
  itemTypes,
}) {
  const tpl = getTemplateById(templateId);
  const cleanName = String(name || '').trim() || tpl.name;
  const cleanMember = String(memberLabel || tpl.memberLabel).trim() || 'Member';
  const cleanMembers = String(membersLabel || (cleanMember.endsWith('s') ? cleanMember : `${cleanMember}s`)).trim();
  const cleanCategories = Array.isArray(categories) && categories.length
    ? [...new Set(categories.map((c) => String(c).trim()).filter(Boolean))]
    : [...tpl.categories];
  const cleanItems = Array.isArray(itemTypes) && itemTypes.length
    ? [...new Set(itemTypes.map((i) => String(i).trim()).filter(Boolean))]
    : [...tpl.itemTypes];

  return {
    id: id || `board-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    templateId: tpl.id,
    icon: icon || tpl.icon,
    description: String(description || tpl.tagline).trim(),
    memberLabel: cleanMember,
    membersLabel: cleanMembers,
    fundsLabel: tpl.fundsLabel,
    inventoryLabel: tpl.inventoryLabel,
    rulesLabel: tpl.rulesLabel,
    eventsLabel: tpl.eventsLabel,
    categories: cleanCategories,
    itemTypes: cleanItems,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };
}

export function computeBoardMetrics({ boardId, transactions = [], items = [], members = [] }) {
  const boardTx = transactions.filter((t) => t.boardId === boardId);
  const boardItems = items.filter((i) => i.boardId === boardId);
  const boardMembers = members.filter((m) => m.boardId === boardId);

  const totalIncome = boardTx
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalExpense = boardTx
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const stockDelta = boardItems.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0;
    if (item.action === 'ADDED' || item.action === 'RETURNED') return sum + qty;
    if (item.action === 'ISSUED' || item.action === 'LOST') return sum - qty;
    return sum;
  }, 0);

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    transactionCount: boardTx.length,
    itemEntryCount: boardItems.length,
    netItemStock: Math.max(0, stockDelta),
    memberCount: boardMembers.length,
  };
}
