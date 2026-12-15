import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Mail,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Users,
  Package,
  IndianRupee,
  Download,
  Settings,
} from 'lucide-react';
import { format } from 'date-fns';
import { useStore, showConfirm } from '../store/useStore';
import {
  BOARD_ICONS,
  BOARD_TEMPLATES,
  DEFAULT_BOARD,
  DEFAULT_BOARD_ID,
  computeBoardMetrics,
  getTemplateById,
} from '../data/boardTemplates';
import CustomSelect from '../components/CustomSelect';
import DatePicker from '../components/DatePicker';
import Modal from '../components/Modal';
import SearchInput from '../components/SearchInput';
import { sendLostBallEmail } from '../utils/emailNotifier';

const ACTION_OPTIONS = [
  { label: 'Stock / Asset Added', value: 'ADDED' },
  { label: 'Issued / Assigned', value: 'ISSUED' },
  { label: 'Lost / Damaged', value: 'LOST' },
  { label: 'Returned', value: 'RETURNED' },
];

export default function BoardsHub() {
  const navigate = useNavigate();
  const {
    boards = [DEFAULT_BOARD],
    activeBoardId = DEFAULT_BOARD_ID,
    boardMembers = [],
    boardTransactions = [],
    boardItems = [],
    players = [],
    funds = [],
    balls = [],
    createBoard,
    switchBoard,
    updateBoard,
    deleteBoard,
    addBoardMember,
    removeBoardMember,
    addBoardTransaction,
    removeBoardTransaction,
    addBoardItem,
    updateBoardItem,
    removeBoardItem,
  } = useStore();

  const activeBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId) || boards[0] || DEFAULT_BOARD,
    [boards, activeBoardId],
  );
  const isDefaultBoard = activeBoard.id === DEFAULT_BOARD_ID;

  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState(
    ['ledger', 'items', 'members', 'settings'].includes(urlTab) ? urlTab : 'ledger',
  );
  const [statusBanner, setStatusBanner] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (urlTab && ['ledger', 'items', 'members', 'settings'].includes(urlTab) && urlTab !== workspaceTab) {
      setWorkspaceTab(urlTab);
    }
  }, [urlTab]);

  // Create Board state (tag arrays instead of raw comma strings)
  const [newBoard, setNewBoard] = useState(() => {
    const tpl = getTemplateById('trust');
    return {
      templateId: tpl.id,
      name: '',
      icon: tpl.icon,
      description: tpl.tagline,
      memberLabel: tpl.memberLabel,
      categories: [...tpl.categories],
      itemTypes: [...tpl.itemTypes],
    };
  });
  const [modalCatDraft, setModalCatDraft] = useState('');
  const [modalItemDraft, setModalItemDraft] = useState('');

  // Dynamic Transaction Form
  const [txForm, setTxForm] = useState({
    type: 'INCOME',
    category: activeBoard.categories?.[0] || 'Other',
    amount: '',
    memberId: '',
    description: '',
    date: '',
  });

  // Dynamic Item Form (quantity defaults to '1', price is optional)
  const [itemForm, setItemForm] = useState({
    itemType: activeBoard.itemTypes?.[0] || 'Standard Item',
    action: 'ADDED',
    quantity: '1',
    price: '',
    memberId: '',
    reason: '',
    description: '',
    date: '',
    notifyEmail: true,
  });

  // Dynamic Member Form
  const [memberForm, setMemberForm] = useState({ name: '', email: '', role: '' });

  // Settings quick-add inputs
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [newItemTypeInput, setNewItemTypeInput] = useState('');

  const showToast = (msg) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 4000);
  };

  const handleTemplateSelect = (templateId) => {
    const tpl = getTemplateById(templateId);
    setNewBoard((prev) => ({
      ...prev,
      templateId: tpl.id,
      icon: tpl.icon,
      description: tpl.tagline,
      memberLabel: tpl.memberLabel,
      categories: [...tpl.categories],
      itemTypes: [...tpl.itemTypes],
    }));
  };

  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoard.name.trim()) return;
    const created = createBoard({
      name: newBoard.name.trim(),
      templateId: newBoard.templateId,
      icon: newBoard.icon,
      description: newBoard.description,
      memberLabel: newBoard.memberLabel,
      categories: newBoard.categories,
      itemTypes: newBoard.itemTypes,
    });
    setShowCreateModal(false);
    setNewBoard((prev) => ({ ...prev, name: '' }));
    setTxForm((prev) => ({ ...prev, category: created.categories[0] || 'Other' }));
    setItemForm((prev) => ({ ...prev, itemType: created.itemTypes[0] || 'Standard Item' }));
    setWorkspaceTab('members');
    setSearchParams({ tab: 'members' }, { replace: true });
    showToast(`Created "${created.name}". Step 1: Add your ${created.membersLabel}, then log ${created.fundsLabel} or ${created.inventoryLabel}.`);
  };

  const activeMembers = useMemo(
    () => (isDefaultBoard ? players : boardMembers.filter((m) => m.boardId === activeBoard.id)),
    [isDefaultBoard, players, boardMembers, activeBoard.id],
  );

  const activeTransactions = useMemo(() => {
    const raw = isDefaultBoard
      ? funds
      : boardTransactions.filter((t) => t.boardId === activeBoard.id);
    if (!searchQuery.trim()) return raw;
    const q = searchQuery.toLowerCase();
    return raw.filter((t) =>
      String(t.category || '').toLowerCase().includes(q) ||
      String(t.memberName || '').toLowerCase().includes(q) ||
      String(t.description || '').toLowerCase().includes(q),
    );
  }, [isDefaultBoard, funds, boardTransactions, activeBoard.id, searchQuery]);

  const activeItems = useMemo(() => {
    const raw = isDefaultBoard
      ? balls
      : boardItems.filter((i) => i.boardId === activeBoard.id);
    if (!searchQuery.trim()) return raw;
    const q = searchQuery.toLowerCase();
    return raw.filter((i) =>
      String(i.itemType || 'Ball').toLowerCase().includes(q) ||
      String(i.reason || '').toLowerCase().includes(q) ||
      String(i.description || '').toLowerCase().includes(q),
    );
  }, [isDefaultBoard, balls, boardItems, activeBoard.id, searchQuery]);

  const activeMetrics = useMemo(() => {
    if (isDefaultBoard) {
      const inc = funds.filter((f) => f.type === 'INCOME').reduce((s, f) => s + (Number(f.amount) || 0), 0);
      const exp = funds.filter((f) => f.type === 'EXPENSE').reduce((s, f) => s + (Number(f.amount) || 0), 0);
      const stock = balls.reduce((s, b) => s + (b.type === 'ADDED' ? Number(b.quantity) || 0 : -(Number(b.quantity) || 0)), 0);
      return {
        totalIncome: inc,
        totalExpense: exp,
        netBalance: inc - exp,
        transactionCount: funds.length,
        itemEntryCount: balls.length,
        netItemStock: Math.max(0, stock),
        memberCount: players.length,
      };
    }
    return computeBoardMetrics({
      boardId: activeBoard.id,
      transactions: boardTransactions,
      items: boardItems,
      members: boardMembers,
    });
  }, [isDefaultBoard, funds, balls, players, activeBoard.id, boardTransactions, boardItems, boardMembers]);

  const handleAddTx = (e) => {
    e.preventDefault();
    const amt = Number(txForm.amount);
    if (!amt || amt <= 0) return;
    const member = activeMembers.find((m) => m.id === txForm.memberId);
    addBoardTransaction({
      boardId: activeBoard.id,
      type: txForm.type,
      category: txForm.category || activeBoard.categories?.[0] || 'Other',
      amount: amt,
      memberId: member?.id || '',
      memberName: member?.name || '',
      description: txForm.description.trim(),
      date: txForm.date || new Date().toISOString(),
    });
    setTxForm((prev) => ({ ...prev, amount: '', description: '', date: '' }));
    showToast(`${txForm.type === 'INCOME' ? 'Income' : 'Expense'} of ₹${amt} recorded.`);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    const qty = Math.max(1, Number(itemForm.quantity || 1));
    const parsedPrice = itemForm.price !== '' ? Number(itemForm.price) : null;
    const member = activeMembers.find((m) => m.id === itemForm.memberId);
    const created = addBoardItem({
      boardId: activeBoard.id,
      itemType: itemForm.itemType || activeBoard.itemTypes?.[0] || 'Item',
      action: itemForm.action,
      quantity: qty,
      price: Number.isFinite(parsedPrice) ? parsedPrice : null,
      memberId: member?.id || '',
      memberName: member?.name || '',
      reason: itemForm.reason.trim(),
      description: itemForm.description.trim(),
      date: itemForm.date || new Date().toISOString(),
      recovered: false,
    });

    if (itemForm.action === 'LOST' && itemForm.notifyEmail && member?.email) {
      const res = await sendLostBallEmail({
        player: member,
        ball: {
          ...created,
          reason: `${created.itemType}${created.reason ? ` — ${created.reason}` : ''}`,
        },
      });
      showToast(res.message);
    } else {
      showToast(`Logged ${qty} × ${created.itemType} (${created.action}).`);
    }

    setItemForm((prev) => ({
      ...prev,
      quantity: '1',
      price: '',
      reason: '',
      description: '',
      date: '',
    }));
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!memberForm.name.trim()) return;
    addBoardMember({
      boardId: activeBoard.id,
      name: memberForm.name.trim(),
      email: memberForm.email.trim(),
      role: memberForm.role.trim(),
    });
    setMemberForm({ name: '', email: '', role: '' });
    showToast(`Added ${activeBoard.memberLabel} "${memberForm.name.trim()}".`);
  };

  const exportBoardJson = () => {
    const payload = {
      board: activeBoard,
      metrics: activeMetrics,
      members: activeMembers,
      transactions: activeTransactions,
      items: activeItems,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBoard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-board.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.2s ease' }}>
      <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Layers size={26} /> Organization Boards
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Create and manage dynamic boards for Trusts, Cricket/Sports Clubs, Samaj Mandals, Party Pools, or Housing Societies.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={exportBoardJson} style={{ border: '1px solid var(--border-color)' }}>
            <Download size={16} /> Export Active Board
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} /> Create New Board
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className="glass-card mb-4"
          style={{
            padding: '0.85rem 1.25rem',
            borderColor: 'rgba(16, 185, 129, 0.35)',
            color: 'var(--success-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Board Switcher Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {boards.map((board) => {
          const isCurrent = board.id === activeBoard.id;
          const m = board.id === DEFAULT_BOARD_ID
            ? {
                netBalance:
                  funds.filter((f) => f.type === 'INCOME').reduce((s, f) => s + (Number(f.amount) || 0), 0) -
                  funds.filter((f) => f.type === 'EXPENSE').reduce((s, f) => s + (Number(f.amount) || 0), 0),
                memberCount: players.length,
                transactionCount: funds.length,
              }
            : computeBoardMetrics({
                boardId: board.id,
                transactions: boardTransactions,
                items: boardItems,
                members: boardMembers,
              });

          return (
            <div
              key={board.id}
              className="glass-card"
              onClick={() => switchBoard(board.id)}
              style={{
                cursor: 'pointer',
                border: isCurrent ? '1.5px solid var(--primary-color)' : '1px solid var(--border-color)',
                boxShadow: isCurrent ? '0 0 0 1px rgba(99, 102, 241, 0.25)' : undefined,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>{board.icon}</span>
                  <div>
                    <strong style={{ fontSize: '1rem' }}>{board.name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {getTemplateById(board.templateId).name}
                    </div>
                  </div>
                </div>
                {isCurrent ? (
                  <span className="badge badge-success">Active</span>
                ) : (
                  !board.isDefault && (
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const ok = await showConfirm(`Delete board "${board.name}" and its local records?`);
                        if (ok) deleteBoard(board.id);
                      }}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                      aria-label={`Delete ${board.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )
                )}
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>{board.description}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-color)' }}>
                <span>Balance: <strong>₹{m.netBalance.toLocaleString('en-IN')}</strong></span>
                <span>{m.memberCount} {board.membersLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Board Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="glass-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Net Balance</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.25rem' }}>
            ₹{activeMetrics.netBalance.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="glass-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Collected</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--success-color)', marginTop: '0.25rem' }}>
            +₹{activeMetrics.totalIncome.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="glass-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Spent</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--danger-color)', marginTop: '0.25rem' }}>
            -₹{activeMetrics.totalExpense.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="glass-card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{activeBoard.membersLabel} & Items</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {activeMetrics.memberCount} {activeBoard.membersLabel} · {activeMetrics.netItemStock} items
          </div>
        </div>
      </div>

      {isDefaultBoard ? (
        <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.25rem' }}>🏏 {activeBoard.name} Workspace</h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              The default CCA Chintamani Cricket board uses the full dedicated Fund, Ball Inventory, Players, Rules, and Live Scoring pages.
              Create a new board above to launch a dynamic Trust, Community/Samaj, Party Pool, Society, or Custom workspace!
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/funds')}>Open Funds</button>
            <button type="button" className="btn" onClick={() => navigate('/balls')} style={{ border: '1px solid var(--border-color)' }}>Open Ball Inventory</button>
          </div>
        </div>
      ) : (
        <div className="glass-card">
          {/* Dynamic Workspace Tabs */}
          {activeMembers.length === 0 && workspaceTab !== 'members' && (
            <div
              style={{
                padding: '0.85rem 1rem',
                marginBottom: '1rem',
                borderRadius: '10px',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                background: 'rgba(99, 102, 241, 0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontSize: '0.88rem' }}>
                <strong>Getting started with {activeBoard.name}:</strong> Add your {activeBoard.membersLabel.toLowerCase()} first so you can link entries & email alerts to them.
              </span>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
                onClick={() => {
                  setWorkspaceTab('members');
                  setSearchParams({ tab: 'members' }, { replace: true });
                }}
              >
                <Plus size={15} /> Add {activeBoard.memberLabel}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { id: 'ledger', label: activeBoard.fundsLabel, icon: <IndianRupee size={15} /> },
                { id: 'items', label: activeBoard.inventoryLabel, icon: <Package size={15} /> },
                { id: 'members', label: activeBoard.membersLabel, icon: <Users size={15} /> },
                { id: 'settings', label: 'Categories & Items Setup', icon: <Settings size={15} /> },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceTab(t.id);
                    setSearchParams({ tab: t.id }, { replace: true });
                  }}
                  className={workspaceTab === t.id ? 'btn btn-primary' : 'btn'}
                  style={{
                    border: workspaceTab === t.id ? 'none' : '1px solid var(--border-color)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder={`Search ${activeBoard.name}...`}
              containerStyle={{ minWidth: '220px' }}
            />
          </div>

          {workspaceTab === 'ledger' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <form onSubmit={handleAddTx} className="flex" style={{ gap: '0.85rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1', minWidth: '140px', marginBottom: 0 }}>
                  <label>Type</label>
                  <CustomSelect
                    value={txForm.type}
                    onChange={(val) => setTxForm({ ...txForm, type: val })}
                    options={[
                      { label: 'Income / Received', value: 'INCOME' },
                      { label: 'Expense / Paid', value: 'EXPENSE' },
                    ]}
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '170px', marginBottom: 0 }}>
                  <label>Category</label>
                  <CustomSelect
                    value={txForm.category}
                    onChange={(val) => setTxForm({ ...txForm, category: val })}
                    options={(activeBoard.categories || ['Other']).map((c) => ({ label: c, value: c }))}
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '120px', marginBottom: 0 }}>
                  <label>Amount (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={txForm.amount}
                    onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                    placeholder="500"
                    min="1"
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                  <label>{activeBoard.memberLabel} (optional)</label>
                  <CustomSelect
                    value={txForm.memberId}
                    onChange={(val) => setTxForm({ ...txForm, memberId: val })}
                    options={[{ label: 'General / Organization', value: '' }, ...activeMembers.map((m) => ({ label: m.name, value: m.id }))]}
                  />
                </div>
                <div className="form-group" style={{ flex: '1.5', minWidth: '180px', marginBottom: 0 }}>
                  <label>Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    value={txForm.description}
                    onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                    placeholder="Details..."
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
                  <label>Date</label>
                  <DatePicker value={txForm.date} onChange={(iso) => setTxForm({ ...txForm, date: iso })} />
                </div>
                <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}>
                  <Plus size={16} /> Add Entry
                </button>
              </form>

              <div className="table-container">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Category</th>
                      <th>{activeBoard.memberLabel}</th>
                      <th>Notes</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
                          No transactions yet for {activeBoard.name}. Add your first income or expense above.
                        </td>
                      </tr>
                    ) : (
                      activeTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td>{format(new Date(tx.date), 'dd MMM yyyy')}</td>
                          <td>
                            <span className={`badge ${tx.type === 'INCOME' ? 'badge-success' : 'badge-danger'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              {tx.type === 'INCOME' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                              {tx.type}
                            </span>
                          </td>
                          <td>{tx.category}</td>
                          <td>{tx.memberName || 'Organization'}</td>
                          <td>{tx.description || '—'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'INCOME' ? 'var(--success-color)' : 'var(--danger-color)' }}>
                            {tx.type === 'INCOME' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                          </td>
                          <td className="text-center">
                            <button
                              type="button"
                              onClick={() => removeBoardTransaction(tx.id)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                              aria-label="Delete transaction"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === 'items' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <form onSubmit={handleAddItem} className="flex" style={{ gap: '0.85rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                  <label>Item</label>
                  <CustomSelect
                    value={itemForm.itemType}
                    onChange={(val) => setItemForm({ ...itemForm, itemType: val })}
                    options={(activeBoard.itemTypes || ['Standard Item']).map((it) => ({ label: it, value: it }))}
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                  <label>Action</label>
                  <CustomSelect
                    value={itemForm.action}
                    onChange={(val) => setItemForm({ ...itemForm, action: val })}
                    options={ACTION_OPTIONS}
                  />
                </div>
                <div className="form-group" style={{ flex: '0.7', minWidth: '90px', marginBottom: 0 }}>
                  <label>Quantity</label>
                  <input
                    type="number"
                    className="form-control"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
                    min="1"
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: '0.9', minWidth: '120px', marginBottom: 0 }}>
                  <label>Price (₹, optional)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={itemForm.price}
                    onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                    placeholder="Optional"
                    min="0"
                    step="any"
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                  <label>{activeBoard.memberLabel}</label>
                  <CustomSelect
                    value={itemForm.memberId}
                    onChange={(val) => setItemForm({ ...itemForm, memberId: val })}
                    options={[{ label: 'Organization Store', value: '' }, ...activeMembers.map((m) => ({ label: m.name, value: m.id }))]}
                  />
                </div>
                <div className="form-group" style={{ flex: '1.3', minWidth: '180px', marginBottom: 0 }}>
                  <label>Reason / Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    value={itemForm.reason}
                    onChange={(e) => setItemForm({ ...itemForm, reason: e.target.value })}
                    placeholder="e.g. Distributed or damaged"
                  />
                </div>
                {itemForm.action === 'LOST' && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--text-secondary)', paddingBottom: '0.45rem' }}>
                    <input
                      type="checkbox"
                      checked={itemForm.notifyEmail}
                      onChange={(e) => setItemForm({ ...itemForm, notifyEmail: e.target.checked })}
                    />
                    <span>Email {activeBoard.memberLabel}</span>
                  </label>
                )}
                <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}>
                  <Plus size={16} /> Log Item
                </button>
              </form>

              <div className="table-container">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Item</th>
                      <th>Action</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>{activeBoard.memberLabel}</th>
                      <th>Notes</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
                          No item records yet. Log added, issued, or lost items above.
                        </td>
                      </tr>
                    ) : (
                      activeItems.map((item) => {
                        const member = activeMembers.find((m) => m.id === item.memberId);
                        return (
                          <tr key={item.id}>
                            <td>{format(new Date(item.date), 'dd MMM yyyy')}</td>
                            <td style={{ fontWeight: 600 }}>{item.itemType}</td>
                            <td>
                              <span className={`badge ${item.action === 'ADDED' || item.action === 'RETURNED' ? 'badge-success' : 'badge-danger'}`}>
                                {item.action}
                              </span>
                            </td>
                            <td>{item.quantity}</td>
                            <td>{item.price !== null && item.price !== undefined && item.price !== '' ? `₹${item.price}` : '—'}</td>
                            <td>{member?.name || item.memberName || 'Store'}</td>
                            <td>{item.reason || item.description || '—'}</td>
                            <td className="text-center">
                              <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                                {item.action === 'LOST' && member?.email && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await sendLostBallEmail({
                                        player: member,
                                        ball: { ...item, reason: `${item.itemType}${item.reason ? ` — ${item.reason}` : ''}` },
                                      });
                                      showToast(res.message);
                                    }}
                                    style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', cursor: 'pointer' }}
                                    title={`Email ${member.email}`}
                                  >
                                    <Mail size={16} />
                                  </button>
                                )}
                                {item.action === 'LOST' && !item.recovered && (
                                  <button
                                    type="button"
                                    onClick={() => updateBoardItem(item.id, { recovered: true })}
                                    className="btn"
                                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', border: '1px solid var(--border-color)' }}
                                  >
                                    Mark Recovered
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeBoardItem(item.id)}
                                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                                  aria-label="Delete item record"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === 'members' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <form onSubmit={handleAddMember} className="flex" style={{ gap: '0.85rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1', minWidth: '180px', marginBottom: 0 }}>
                  <label>{activeBoard.memberLabel} Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={memberForm.name}
                    onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                    placeholder="Full name"
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '200px', marginBottom: 0 }}>
                  <label>Email ID (for alerts)</label>
                  <input
                    type="email"
                    className="form-control"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                    placeholder="member@example.com"
                  />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                  <label>Role / Flat / Group (optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={memberForm.role}
                    onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                    placeholder="e.g. Trustee / Flat A-204"
                  />
                </div>
                <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}>
                  <Plus size={16} /> Add {activeBoard.memberLabel}
                </button>
              </form>

              <div className="table-container">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role / Tag</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeMembers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
                          No {activeBoard.membersLabel.toLowerCase()} added yet.
                        </td>
                      </tr>
                    ) : (
                      activeMembers.map((m) => (
                        <tr key={m.id}>
                          <td style={{ fontWeight: 600 }}>{m.name}</td>
                          <td>{m.email || '—'}</td>
                          <td>{m.role || 'Member'}</td>
                          <td className="text-center">
                            <button
                              type="button"
                              onClick={() => removeBoardMember(m.id)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                              aria-label="Remove member"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {workspaceTab === 'settings' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
              <div>
                <h3 style={{ marginBottom: '0.6rem' }}>Transaction Categories</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
                  {(activeBoard.categories || []).map((cat) => (
                    <span key={cat} className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      {cat}
                      <button
                        type="button"
                        onClick={() => updateBoard(activeBoard.id, {
                          categories: activeBoard.categories.filter((c) => c !== cat),
                        })}
                        style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = newCategoryInput.trim();
                    if (!clean || activeBoard.categories.includes(clean)) return;
                    updateBoard(activeBoard.id, { categories: [...activeBoard.categories, clean] });
                    setNewCategoryInput('');
                  }}
                  style={{ display: 'flex', gap: '0.5rem' }}
                >
                  <input
                    className="form-control"
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="Add category..."
                  />
                  <button type="submit" className="btn btn-primary">Add</button>
                </form>
              </div>

              <div>
                <h3 style={{ marginBottom: '0.6rem' }}>Tracked Item Types</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
                  {(activeBoard.itemTypes || []).map((it) => (
                    <span key={it} className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      {it}
                      <button
                        type="button"
                        onClick={() => updateBoard(activeBoard.id, {
                          itemTypes: activeBoard.itemTypes.filter((i) => i !== it),
                        })}
                        style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = newItemTypeInput.trim();
                    if (!clean || activeBoard.itemTypes.includes(clean)) return;
                    updateBoard(activeBoard.id, { itemTypes: [...activeBoard.itemTypes, clean] });
                    setNewItemTypeInput('');
                  }}
                  style={{ display: 'flex', gap: '0.5rem' }}
                >
                  <input
                    className="form-control"
                    value={newItemTypeInput}
                    onChange={(e) => setNewItemTypeInput(e.target.value)}
                    placeholder="Add item type..."
                  />
                  <button type="submit" className="btn btn-primary">Add</button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Board Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Organization Board">
        <form onSubmit={handleCreateBoard} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.84rem', fontWeight: 600 }}>Organization Type</label>
              <CustomSelect
                value={newBoard.templateId}
                onChange={handleTemplateSelect}
                options={BOARD_TEMPLATES.map((t) => ({ label: `${t.icon} ${t.name}`, value: t.id }))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.84rem', fontWeight: 600 }}>Icon</label>
              <CustomSelect
                value={newBoard.icon}
                onChange={(val) => setNewBoard({ ...newBoard, icon: val })}
                options={BOARD_ICONS.map((ic) => ({ label: `${ic} Icon`, value: ic }))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.84rem', fontWeight: 600 }}>Board Name</label>
              <input
                type="text"
                className="form-control"
                value={newBoard.name}
                onChange={(e) => setNewBoard({ ...newBoard, name: e.target.value })}
                placeholder="e.g. Shri Seva Trust / Goa Trip Pool"
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.84rem', fontWeight: 600 }}>Member Title</label>
              <input
                type="text"
                className="form-control"
                value={newBoard.memberLabel}
                onChange={(e) => setNewBoard({ ...newBoard, memberLabel: e.target.value })}
                placeholder="Trustee, Resident, Participant..."
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Transaction Categories</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
              {newBoard.categories.map((cat) => (
                <span
                  key={cat}
                  className="badge badge-success"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.25rem 0.55rem', fontSize: '0.78rem' }}
                >
                  {cat}
                  <button
                    type="button"
                    onClick={() => setNewBoard({ ...newBoard, categories: newBoard.categories.filter((c) => c !== cat) })}
                    style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                    aria-label={`Remove ${cat}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-control"
                value={modalCatDraft}
                onChange={(e) => setModalCatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const v = modalCatDraft.trim();
                    if (v && !newBoard.categories.includes(v)) {
                      setNewBoard({ ...newBoard, categories: [...newBoard.categories, v] });
                    }
                    setModalCatDraft('');
                  }
                }}
                placeholder="Add category (e.g. Festival Fund)..."
              />
              <button
                type="button"
                className="btn"
                style={{ border: '1px solid var(--border-color)', whiteSpace: 'nowrap' }}
                onClick={() => {
                  const v = modalCatDraft.trim();
                  if (v && !newBoard.categories.includes(v)) {
                    setNewBoard({ ...newBoard, categories: [...newBoard.categories, v] });
                  }
                  setModalCatDraft('');
                }}
              >
                + Add
              </button>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Tracked Items / Assets</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
              {newBoard.itemTypes.map((it) => (
                <span
                  key={it}
                  className="badge badge-success"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.25rem 0.55rem', fontSize: '0.78rem' }}
                >
                  {it}
                  <button
                    type="button"
                    onClick={() => setNewBoard({ ...newBoard, itemTypes: newBoard.itemTypes.filter((i) => i !== it) })}
                    style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                    aria-label={`Remove ${it}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-control"
                value={modalItemDraft}
                onChange={(e) => setModalItemDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const v = modalItemDraft.trim();
                    if (v && !newBoard.itemTypes.includes(v)) {
                      setNewBoard({ ...newBoard, itemTypes: [...newBoard.itemTypes, v] });
                    }
                    setModalItemDraft('');
                  }
                }}
                placeholder="Add tracked item (e.g. Chairs, Kits)..."
              />
              <button
                type="button"
                className="btn"
                style={{ border: '1px solid var(--border-color)', whiteSpace: 'nowrap' }}
                onClick={() => {
                  const v = modalItemDraft.trim();
                  if (v && !newBoard.itemTypes.includes(v)) {
                    setNewBoard({ ...newBoard, itemTypes: [...newBoard.itemTypes, v] });
                  }
                  setModalItemDraft('');
                }}
              >
                + Add
              </button>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.84rem', fontWeight: 600 }}>Description</label>
            <input
              type="text"
              className="form-control"
              value={newBoard.description}
              onChange={(e) => setNewBoard({ ...newBoard, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={() => setShowCreateModal(false)} style={{ border: '1px solid var(--border-color)' }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create & Open Board
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
