import { useState, useMemo } from 'react';
import { useStore, showPrompt, showAlert, showConfirm } from '../store/useStore';
import { Plus, Trash2, Edit2, ArrowUpDown } from 'lucide-react';
import { format } from 'date-fns';
import CustomSelect from '../components/CustomSelect';
import Modal from '../components/Modal';
import DatePicker from '../components/DatePicker';
import { Link, useNavigate } from 'react-router-dom';
import SearchInput from '../components/SearchInput';
import { parseImportedFile, parseJsonImportedFile } from '../utils/importRecords';

const transactionTypeOptions = [
  { label: 'Purchase', value: 'PURCHASE' },
  { label: 'Collect Fund', value: 'RECOVERY' },
];

const categoryOptions = [
  { label: 'Stumps', value: 'Stumps' },
  { label: 'Bat', value: 'Bat' },
  { label: 'Balls', value: 'Balls' },
  { label: 'Other', value: 'Other' },
];

const getTransactionLabel = (type) => (type === 'RECOVERY' ? 'Collect Fund' : 'Purchase');

const getTransactionStyle = (type) => ({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '0.2rem 0.6rem',
  borderRadius: '999px',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: type === 'RECOVERY' ? 'var(--success-color)' : 'var(--warning-color)',
  background: type === 'RECOVERY' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
});

const getCategoryLabel = (category) => {
  switch (category) {
    case 'Balls':
      return 'Ball';
    case 'Bat':
      return 'Bat';
    case 'Stumps':
      return 'Stump';
    default:
      return category || 'Other';
  }
};

const getReasonLabel = (entry) => {
  const categoryLabel = getCategoryLabel(entry.category);
  return entry.transactionType === 'RECOVERY'
    ? `${categoryLabel} Contribution`
    : `${categoryLabel} Purchase`;
};

const getContributionRoute = (category) => {
  if (category === 'Balls') return '/balls-contribution';
  if (category === 'Bat') return '/bats-contribution';
  if (category === 'Stumps') return '/stumps-contribution';
  return null;
};

const getPurchaseRoute = (category) => {
  if (category === 'Balls') return '/balls';
  if (category === 'Bat') return '/bats-contribution';
  if (category === 'Stumps') return '/stumps-contribution';
  return null;
};

const getSourceLabel = (source) => {
  if (source === 'fundTransactions') return 'Fund Ledger';
  if (source === 'funds') return 'Contributions';
  return source || 'Unknown';
};

const getOriginLabel = (record) => {
  if (record.source === 'fundTransactions') {
    return 'Fund Management (manual/import)';
  }

  if (record.source === 'funds') {
    if (record.category === 'Balls') return 'Balls Contribution page';
    if (record.category === 'Bat') return 'Bats Contribution page';
    if (record.category === 'Stumps') return 'Stumps Contribution page';
    return 'Contributions (Other/legacy)';
  }

  return 'Unknown origin';
};

const FundManagement = () => {
  const navigate = useNavigate();
  const {
    funds,
    fundTransactions,
    addFundTransaction,
    updateFundTransaction,
    updateFund,
    removeFundTransaction,
    removeFund,
    players,
    isAdmin,
    addPlayer,
  } = useStore();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingFund, setEditingFund] = useState(null);
  const [viewingFund, setViewingFund] = useState(null);
  const [importStatus, setImportStatus] = useState('');
  const [showImportMenu, setShowImportMenu] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [dropActive, setDropActive] = useState(false);
  const [summaryTrace, setSummaryTrace] = useState(null);

  const [formData, setFormData] = useState({
    amount: '',
    transactionType: 'PURCHASE',
    playerId: '',
    category: 'Balls',
    description: '',
    date: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [filterYear, setFilterYear] = useState('ALL');
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [summarySortConfig, setSummarySortConfig] = useState({ key: 'date', direction: 'desc' });

  const handleAddNewPlayer = async (name) => {
    let playerName = name;
    if (!playerName) playerName = await showPrompt('Enter new player name:');
    if (playerName && playerName.trim()) {
      const newId = addPlayer({ name: playerName.trim() });
      setFormData((current) => ({ ...current, playerId: newId }));
    }
  };

  const normalizeFundRecord = (record) => {
    const rawType = String(record.transactionType || record.type || record.kind || 'PURCHASE').trim().toUpperCase();
    const transactionType = rawType === 'RECOVERY' || rawType === 'INCOME' ? 'RECOVERY' : 'PURCHASE';
    const amount = Number(String(record.amount ?? record.amt ?? record.value ?? '').replace(/[^0-9.-]/g, ''));
    const dateValue = record.date || record.transactionDate || record.createdOn;
    const parsedDate = new Date(dateValue);

    return {
      player: String(record.player || record.playerName || record.name || '').trim(),
      category: String(record.category || record.item || 'Other').trim() || 'Other',
      transactionType,
      amount: Number.isNaN(amount) ? null : amount,
      date: Number.isNaN(parsedDate.getTime()) ? null : parsedDate.toISOString(),
      description: String(record.description || record.details || record.note || '').trim(),
    };
  };

  const validateFundRecords = (records) => {
    if (!Array.isArray(records) || records.length === 0) {
      return {
        valid: false,
        message: 'Error: Invalid file structure. Please include at least one record with Date and Amount columns.'
      };
    }

    const normalizedRecords = records.map(normalizeFundRecord);
    const invalidIndex = normalizedRecords.findIndex((record) => {
      if (!record.amount || !record.date) return true;
      if (record.transactionType === 'RECOVERY' && !record.player) return true;
      return false;
    });

    if (invalidIndex !== -1) {
      return {
        valid: false,
        message: `Error: Invalid file structure in row ${invalidIndex + 2}. Expected Date, Amount, and optional Player/Category values.`
      };
    }

    return {
      valid: true,
      records: normalizedRecords,
    };
  };

  const handleSelectFromLocal = () => {
    setShowImportMenu(false);
    document.getElementById('import-file-input-fund')?.click();
  };

  const handleOpenPasteModal = () => {
    setShowImportMenu(false);
    setPasteJsonText('');
    setShowPasteModal(true);
  };

  const importFundRecords = async (records) => {
    const validation = validateFundRecords(records);
    if (!validation.valid) {
      setImportStatus(validation.message);
      setTimeout(() => setImportStatus(''), 3000);
      return;
    }

    let importedCount = 0;
    for (const record of validation.records) {
      let playerId = '';
      if (record.player) {
        playerId = players.find((p) => p.name.toLowerCase() === record.player.toLowerCase())?.id;
        if (!playerId) {
          playerId = addPlayer({ name: record.player });
        }
      }

      addFundTransaction({
        amount: Number(record.amount),
        transactionType: record.transactionType,
        playerId,
        category: record.category || 'Other',
        description: record.description || '',
        date: record.date,
      });
      importedCount++;
    }

    setImportStatus(`Successfully imported ${importedCount} record(s)!`);
    setTimeout(() => setImportStatus(''), 3000);
  };

  const handleImportFunds = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['.json', '.txt', '.xlsx', '.xls', '.docx'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!allowedExtensions.includes(fileExtension)) {
      setImportStatus('Only .json, .txt, .xlsx, .xls, and .docx files are allowed');
      setTimeout(() => setImportStatus(''), 3000);
      e.target.value = '';
      return;
    }

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.docx')) {
        setImportStatus('Error: Excel and Word files require conversion. Please export as CSV or JSON first.');
        setTimeout(() => setImportStatus(''), 3000);
        e.target.value = '';
        return;
      }

      const records = await parseImportedFile(file);
      await importFundRecords(records);
    } catch (error) {
      setImportStatus(`Error importing file: ${error.message}`);
      setTimeout(() => setImportStatus(''), 3000);
    }

    e.target.value = '';
  };

  const handleSubmitPasteJson = async () => {
    try {
      const parsed = JSON.parse(pasteJsonText);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      await importFundRecords(records);
    } catch (error) {
      setImportStatus(`Error: ${error.message}`);
      setTimeout(() => setImportStatus(''), 3000);
    }
    setShowPasteModal(false);
  };

  const mergedLedgerEntries = useMemo(() => {
    const normalizedTransactions = fundTransactions.map((entry) => ({
      ...entry,
      transactionType: entry.transactionType || 'PURCHASE',
      amount: Number(entry.amount) || 0,
      source: 'fundTransactions',
    }));

    const normalizedFunds = funds
      .filter((entry) => entry?.date && Number(entry.amount))
      .map((entry) => ({
        ...entry,
        transactionType: entry.type === 'INCOME' ? 'RECOVERY' : 'PURCHASE',
        amount: Number(entry.amount) || 0,
        source: 'funds',
      }));

    return [...normalizedTransactions, ...normalizedFunds];
  }, [fundTransactions, funds]);

  const availableYears = useMemo(() => {
    const years = mergedLedgerEntries.map((entry) => new Date(entry.date).getFullYear());
    return [...new Set(years)].sort((a, b) => b - a);
  }, [mergedLedgerEntries]);

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.category || !formData.date) return;
    if (formData.transactionType === 'RECOVERY' && !formData.playerId) return;

    addFundTransaction({
      ...formData,
      amount: Number(formData.amount),
    });

    setFormData({
      amount: '',
      transactionType: 'PURCHASE',
      playerId: '',
      category: 'Balls',
      description: '',
      date: '',
    });
    setShowAddForm(false);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingFund.amount || !editingFund.category || !editingFund.date) return;
    if (editingFund.transactionType === 'RECOVERY' && !editingFund.playerId) return;

    if (editingFund._isFund) {
      updateFund(editingFund.id, {
        ...editingFund,
        amount: Number(editingFund.amount),
      });
    } else {
      updateFundTransaction(editingFund.id, {
        ...editingFund,
        amount: Number(editingFund.amount),
      });
    }

    setEditingFund(null);
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleSummarySort = (key) => {
    let direction = 'asc';
    if (summarySortConfig.key === key && summarySortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSummarySortConfig({ key, direction });
  };

  const processedTransactions = useMemo(() => {
    let result = [...mergedLedgerEntries];

    if (filterYear !== 'ALL') {
      result = result.filter((entry) => new Date(entry.date).getFullYear() === parseInt(filterYear));
    }

    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((entry) => {
        const player = players.find((p) => p.id === entry.playerId);
        const playerName = player ? player.name.toLowerCase() : '';
        const desc = (entry.description || '').toLowerCase();
        const category = (entry.category || '').toLowerCase();
        const type = getTransactionLabel(entry.transactionType).toLowerCase();
        return playerName.includes(lowerQuery) || desc.includes(lowerQuery) || category.includes(lowerQuery) || type.includes(lowerQuery);
      });
    }

    result.sort((a, b) => {
      if (sortConfig.key === 'date') {
        return sortConfig.direction === 'asc'
          ? new Date(a.date).getTime() - new Date(b.date).getTime()
          : new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortConfig.key === 'amount') {
        return sortConfig.direction === 'asc' ? a.amount - b.amount : b.amount - a.amount;
      }
      if (sortConfig.key === 'player') {
        const nameA = players.find((p) => p.id === a.playerId)?.name || '';
        const nameB = players.find((p) => p.id === b.playerId)?.name || '';
        return sortConfig.direction === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      }
      if (sortConfig.key === 'category') {
        return sortConfig.direction === 'asc'
          ? (a.category || '').localeCompare(b.category || '')
          : (b.category || '').localeCompare(a.category || '');
      }
      return 0;
    });

    return result;
  }, [mergedLedgerEntries, players, filterYear, searchQuery, sortConfig]);

  const dateSubtotals = useMemo(() => {
    const grouped = new Map();

    processedTransactions.forEach((entry) => {
      const dateKey = format(new Date(entry.date), 'yyyy-MM-dd');
      const reason = getReasonLabel(entry);
      const groupKey = `${dateKey}::${reason}`;
      const amount = Number(entry.amount) || 0;

      const current = grouped.get(groupKey);
      if (current) {
        current.amount += amount;
        current.entries += 1;
        current.records.push({
          id: entry.id,
          source: entry.source,
          date: entry.date,
          amount,
          playerId: entry.playerId,
          playerName: players.find((p) => p.id === entry.playerId)?.name || 'Unknown',
          description: entry.description || '',
          category: entry.category,
          transactionType: entry.transactionType,
        });
        return;
      }

      grouped.set(groupKey, {
        dateKey,
        reason,
        category: entry.category,
        transactionType: entry.transactionType,
        entries: 1,
        amount,
        sortTime: new Date(entry.date).getTime(),
        records: [
          {
            id: entry.id,
            source: entry.source,
            date: entry.date,
            amount,
            playerId: entry.playerId,
            playerName: players.find((p) => p.id === entry.playerId)?.name || 'Unknown',
            description: entry.description || '',
            category: entry.category,
            transactionType: entry.transactionType,
          }
        ],
      });
    });

    return [...grouped.values()]
      .sort((a, b) => {
        if (summarySortConfig.key === 'date') {
          return summarySortConfig.direction === 'asc'
            ? new Date(a.dateKey).getTime() - new Date(b.dateKey).getTime()
            : new Date(b.dateKey).getTime() - new Date(a.dateKey).getTime();
        }

        if (summarySortConfig.key === 'reason') {
          return summarySortConfig.direction === 'asc'
            ? a.reason.localeCompare(b.reason)
            : b.reason.localeCompare(a.reason);
        }

        if (summarySortConfig.key === 'amount') {
          return summarySortConfig.direction === 'asc'
            ? a.amount - b.amount
            : b.amount - a.amount;
        }

        if (summarySortConfig.key === 'category') {
          const aCategory = getCategoryLabel(a.category);
          const bCategory = getCategoryLabel(b.category);
          return summarySortConfig.direction === 'asc'
            ? aCategory.localeCompare(bCategory)
            : bCategory.localeCompare(aCategory);
        }

        if (summarySortConfig.key === 'type') {
          const aType = getTransactionLabel(a.transactionType);
          const bType = getTransactionLabel(b.transactionType);
          return summarySortConfig.direction === 'asc'
            ? aType.localeCompare(bType)
            : bType.localeCompare(aType);
        }

        if (summarySortConfig.key === 'entries') {
          return summarySortConfig.direction === 'asc'
            ? a.entries - b.entries
            : b.entries - a.entries;
        }

        return b.sortTime - a.sortTime;
      })
      .map((row, index) => ({
        ...row,
        id: index + 1,
      }));
  }, [processedTransactions, summarySortConfig, players]);

  const playerOptions = players.map((p) => ({ label: p.name, value: p.id }));

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.2s ease' }}>
      <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <h1>Fund Management</h1>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-primary mb-6"
                onClick={() => setShowImportMenu(!showImportMenu)}
                style={{ background: 'var(--secondary-color)', border: 'none' }}
              >
                📥 Import Records
              </button>
              {showImportMenu && (
                <div className="import-dropdown" style={{ position: 'absolute', right: 0, marginTop: '0.5rem', zIndex: 9999 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <button className="btn import-option" onClick={handleSelectFromLocal}>Select from Local</button>
                    <button className="btn import-option" onClick={handleOpenPasteModal}>Adding here (Paste JSON)</button>
                  </div>
                </div>
              )}
              <input
                id="import-file-input-fund"
                type="file"
                accept=".json,.txt,.xlsx,.xls,.docx"
                onChange={handleImportFunds}
                style={{ display: 'none' }}
              />
            </div>
            <button
              className="btn btn-primary mb-6"
              onClick={() => {
                const template = [
                  { date: '2026-05-16', category: 'Balls', player: 'Rahil', transactionType: 'PURCHASE', amount: 70, description: 'Ball purchase' },
                  { date: '2026-05-16', category: 'Balls', player: 'Rahil', transactionType: 'RECOVERY', amount: 20, description: 'Recovery from player' },
                ];
                const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'fund-transactions-template.json';
                a.click();
                URL.revokeObjectURL(url);
              }}
              style={{ background: 'var(--secondary-color)', border: 'none' }}
            >
              ⤓ Download Template
            </button>
            <button className="btn btn-primary mb-6" onClick={() => setShowAddForm(!showAddForm)}>
              <Plus size={18} /> Add Record
            </button>
          </div>
        )}
      </div>

      {importStatus && (
        <div style={{
          padding: '1rem',
          background: importStatus.includes('Error') ? 'var(--danger-bg)' : 'var(--success-bg)',
          border: importStatus.includes('Error') ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)',
          borderRadius: 'var(--radius-md)',
          color: importStatus.includes('Error') ? 'var(--danger-color)' : 'var(--success-color)',
          marginBottom: '1rem'
        }}>
          {importStatus}
        </div>
      )}

      <div className="glass-card mb-6" style={{ padding: '1rem 1.5rem' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', fontWeight: 500 }}>
          Use this page for purchases and recovery entries only.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/stumps-contribution" className="btn" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', background: 'rgba(74, 144, 226, 0.2)', color: 'var(--primary-color)', border: '1px solid var(--primary-color)', textDecoration: 'none', borderRadius: 'var(--radius-md)' }}>
            Stumps Contributions
          </Link>
          <Link to="/balls-contribution" className="btn" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', background: 'rgba(74, 144, 226, 0.2)', color: 'var(--primary-color)', border: '1px solid var(--primary-color)', textDecoration: 'none', borderRadius: 'var(--radius-md)' }}>
            Balls Contributions
          </Link>
          <Link to="/bats-contribution" className="btn" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', background: 'rgba(74, 144, 226, 0.2)', color: 'var(--primary-color)', border: '1px solid var(--primary-color)', textDecoration: 'none', borderRadius: 'var(--radius-md)' }}>
            Bats Contributions
          </Link>
        </div>
      </div>

      {isAdmin && showAddForm && (
        <div className="glass-card mb-6" style={{ animation: 'fadeInDown 0.2s ease-out', position: 'relative', zIndex: 20 }}>
          <h2 className="mb-4">New Record</h2>
          <form onSubmit={handleAddSubmit} className="flex" style={{ gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
              <label>Record Type</label>
              <CustomSelect
                value={formData.transactionType}
                onChange={(val) => setFormData({ ...formData, transactionType: val })}
                options={transactionTypeOptions}
              />
            </div>

            <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
              <label>Amount (₹)</label>
              <input
                type="number"
                className="form-control"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0"
                required
              />
            </div>

            <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
              <label>Player {formData.transactionType === 'RECOVERY' ? '(required)' : '(optional)'}</label>
              <CustomSelect
                value={formData.playerId}
                onChange={(val) => setFormData({ ...formData, playerId: val })}
                options={playerOptions}
                placeholder="Search or add player..."
                onAddNew={handleAddNewPlayer}
              />
            </div>

            <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
              <label>Category</label>
              <CustomSelect
                value={formData.category}
                onChange={(val) => setFormData({ ...formData, category: val })}
                options={categoryOptions}
              />
            </div>

            <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
              <label>Date</label>
              <DatePicker
                value={formData.date}
                onChange={(iso) => setFormData({ ...formData, date: iso })}
                placeholder="YYYY-MM-DD"
              />
            </div>

            <div className="form-group" style={{ flex: '2', minWidth: '200px', marginBottom: 0 }}>
              <label>Description</label>
              <input
                type="text"
                className="form-control"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g. New balls purchase"
              />
            </div>

            <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}>
              Save
            </button>
          </form>
        </div>
      )}

      <Modal isOpen={showPasteModal} onClose={() => setShowPasteModal(false)} title="Paste JSON to import">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            onDragOver={(e) => { e.preventDefault(); setDropActive(true); }}
            onDragLeave={() => setDropActive(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setDropActive(false);
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              if (!file.name.endsWith('.json')) {
                setImportStatus('Error: Only .json files are allowed for fund import');
                setTimeout(() => setImportStatus(''), 3000);
                return;
              }
              try {
                const records = await parseJsonImportedFile(file);
                await importFundRecords(records);
                setShowPasteModal(false);
              } catch (error) {
                setImportStatus(`Error: ${error.message}`);
                setTimeout(() => setImportStatus(''), 3000);
              }
            }}
            style={{ border: dropActive ? '2px dashed var(--success-color)' : '2px dashed rgba(255,255,255,0.06)', borderRadius: '8px', padding: '1rem', textAlign: 'center', background: dropActive ? 'rgba(124,58,237,0.06)' : 'transparent', color: 'var(--text-secondary)' }}
          >
            <div style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>Drag & drop JSON file here</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>or paste JSON below</div>
          </div>
          <textarea
            value={pasteJsonText}
            onChange={(e) => setPasteJsonText(e.target.value)}
            placeholder='Paste JSON array of fund records here e.g. [{"date":"2026-05-16","category":"Balls","player":"Rahil","transactionType":"PURCHASE","amount":70}]'
            style={{ width: '100%', minHeight: '180px', fontFamily: 'monospace', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-color)' }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setShowPasteModal(false)} style={{ background: '#ffffff', color: '#000000', border: '1px solid var(--border-color)' }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmitPasteJson}>Import</button>
          </div>
        </div>
      </Modal>

      <div className="glass-card mb-4 flex justify-between items-center" style={{ padding: '1rem 1.5rem', flexWrap: 'wrap', gap: '1rem', position: 'relative', zIndex: 10 }}>
        <div className="flex items-center" style={{ gap: '1rem', flex: 1, minWidth: '250px' }}>
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Search player, category, or description..."
            containerStyle={{ flex: 1 }}
          />
        </div>
        <div style={{ width: '150px' }}>
          <CustomSelect
            value={filterYear}
            onChange={setFilterYear}
            options={[
              { label: 'All Years', value: 'ALL' },
              ...availableYears.map((year) => ({ label: String(year), value: String(year) })),
            ]}
          />
        </div>
      </div>

      <div className="glass-card">
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Id</th>
                <th onClick={() => handleSummarySort('date')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    Date
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'date' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th onClick={() => handleSummarySort('reason')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    Reason
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'reason' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th onClick={() => handleSummarySort('category')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    Category
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'category' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th onClick={() => handleSummarySort('type')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    Type
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'type' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th className="text-right" onClick={() => handleSummarySort('entries')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', justifyContent: 'flex-end' }}>
                    Contributors
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'entries' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th className="text-right" onClick={() => handleSummarySort('amount')} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', justifyContent: 'flex-end' }}>
                    Amount
                    <ArrowUpDown size={14} style={{ opacity: summarySortConfig.key === 'amount' ? 1 : 0.3 }} />
                  </div>
                </th>
                <th style={{ width: '120px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dateSubtotals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
                    No fund records found.
                  </td>
                </tr>
              ) : (
                dateSubtotals.map((row) => {
                  const contributionRoute = row.transactionType === 'RECOVERY'
                    ? getContributionRoute(row.category)
                    : null;
                  const purchaseRoute = row.transactionType === 'PURCHASE'
                    ? getPurchaseRoute(row.category)
                    : null;
                  const targetRoute = contributionRoute || purchaseRoute;

                  return (
                  <tr
                    key={`${row.dateKey}-${row.reason}`}
                    onClick={() => {
                      if (targetRoute) {
                        navigate(`${targetRoute}?date=${row.dateKey}`);
                        return;
                      }
                      setSummaryTrace(row);
                    }}
                    style={{ cursor: 'pointer' }}
                    title={targetRoute ? 'Open related page for this row' : 'View source details for this row'}
                  >
                    <td style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>#{row.id}</td>
                    <td>{format(new Date(row.dateKey), 'dd MMM yyyy')}</td>
                    <td style={{ fontWeight: 600 }}>{row.reason}</td>
                    <td>{getCategoryLabel(row.category)}</td>
                    <td>
                      <span style={getTransactionStyle(row.transactionType)}>{getTransactionLabel(row.transactionType)}</span>
                    </td>
                    <td className="text-right" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{row.entries}</td>
                    <td className="text-right" style={{ fontWeight: 700, color: 'var(--primary-color)' }}>₹{row.amount}</td>
                    <td style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); setSummaryTrace(row); }}
                        title="View / Edit records"
                        className="btn"
                        style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          const ok = await showConfirm(`Delete all ${row.entries} record(s) for ${row.reason} on ${format(new Date(row.dateKey), 'dd MMM yyyy')}? This cannot be undone.`);
                          if (!ok) return;
                          let deleted = 0;
                          for (const r of row.records || []) {
                            if (r.source === 'fundTransactions') {
                              removeFundTransaction(r.id);
                              deleted++;
                            } else if (r.source === 'funds') {
                              removeFund(r.id);
                              deleted++;
                            }
                          }
                          setSummaryTrace(null);
                          showAlert(`Deleted ${deleted} record(s)`);
                        }}
                        title="Delete all source records"
                        className="btn"
                        style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                )})
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAdmin && (
        <Modal isOpen={!!editingFund} onClose={() => setEditingFund(null)} title="Edit Record">
          {editingFund && (
            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Record Type</label>
                <CustomSelect
                  value={editingFund.transactionType || 'PURCHASE'}
                  onChange={(val) => setEditingFund({ ...editingFund, transactionType: val })}
                  options={transactionTypeOptions}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Amount (₹)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingFund.amount}
                  onChange={(e) => setEditingFund({ ...editingFund, amount: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Player {editingFund.transactionType === 'RECOVERY' ? '(required)' : '(optional)'}</label>
                <CustomSelect
                  value={editingFund.playerId || ''}
                  onChange={(val) => setEditingFund({ ...editingFund, playerId: val })}
                  options={playerOptions}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Category</label>
                <CustomSelect
                  value={editingFund.category || 'Other'}
                  onChange={(val) => setEditingFund({ ...editingFund, category: val })}
                  options={categoryOptions}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Date</label>
                <DatePicker
                  value={editingFund.date}
                  onChange={(iso) => setEditingFund({ ...editingFund, date: iso })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Description</label>
                <textarea
                  className="form-control"
                  value={editingFund.description || ''}
                  onChange={(e) => setEditingFund({ ...editingFund, description: e.target.value })}
                  rows={3}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Save Changes
              </button>
            </form>
          )}
        </Modal>
      )}

      <Modal isOpen={!!viewingFund} onClose={() => setViewingFund(null)} title="Record Details">
        {viewingFund && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Date</p>
                <p style={{ fontWeight: 500 }}>{format(new Date(viewingFund.date), 'dd MMMM yyyy')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Record Type</p>
                <p style={{ fontWeight: 500 }}>{getTransactionLabel(viewingFund.transactionType)}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Category</p>
                <p style={{ fontWeight: 500 }}>{viewingFund.category || 'Other'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Player</p>
                <p style={{ fontWeight: 500 }}>{players.find((p) => p.id === viewingFund.playerId)?.name || 'Unknown'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Amount</p>
                <p className={viewingFund.transactionType === 'RECOVERY' ? 'text-success' : 'text-danger'} style={{ fontWeight: 700, fontSize: '1.25rem' }}>
                  {viewingFund.transactionType === 'RECOVERY' ? '+' : '-'} ₹{viewingFund.amount}
                </p>
              </div>
            </div>

            <div style={{ marginTop: '1rem', background: 'rgba(0,0,0,0.1)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Description / Notes</p>
              <p style={{ lineHeight: 1.5 }}>{viewingFund.description || 'No description provided.'}</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={!!summaryTrace} onClose={() => setSummaryTrace(null)} title="Summary Trace Details">
        {summaryTrace && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.75rem' }}>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Date</p>
                <p style={{ fontWeight: 600 }}>{format(new Date(summaryTrace.dateKey), 'dd MMM yyyy')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Category</p>
                <p style={{ fontWeight: 600 }}>{getCategoryLabel(summaryTrace.category)}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Type</p>
                <p style={{ fontWeight: 600 }}>{getTransactionLabel(summaryTrace.transactionType)}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Subtotal</p>
                <p style={{ fontWeight: 700, color: 'var(--primary-color)' }}>₹{summaryTrace.amount}</p>
              </div>
            </div>

            <div className="table-container" style={{ maxHeight: '320px', overflowY: 'auto' }}>
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Origin</th>
                    <th>Record ID</th>
                    <th>Date</th>
                    <th>Player</th>
                    <th>Description</th>
                    <th className="text-right">Amount</th>
                    <th style={{ width: '160px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryTrace.records?.length ? (
                    summaryTrace.records.map((record, idx) => (
                      <tr key={`${record.id || 'row'}-${idx}`}>
                        <td>{getSourceLabel(record.source)}</td>
                        <td>{getOriginLabel(record)}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{record.id || '-'}</td>
                        <td>{record.date ? format(new Date(record.date), 'dd MMM yyyy') : '-'}</td>
                        <td>{record.playerName || '-'}</td>
                        <td style={{ whiteSpace: 'normal', overflowWrap: 'anywhere', lineHeight: 1.35 }}>{record.description || '-'}</td>
                        <td className="text-right" style={{ fontWeight: 600 }}>₹{record.amount}</td>
                        <td style={{ display: 'flex', gap: '0.45rem', justifyContent: 'flex-end' }}>
                          {(() => {
                            const contributionRoute = record.transactionType === 'RECOVERY' ? getContributionRoute(record.category) : null;
                            const purchaseRoute = record.transactionType === 'PURCHASE' ? getPurchaseRoute(record.category) : null;
                            const route = contributionRoute || purchaseRoute;
                            return (
                              <>
                                {route && (
                                  <button
                                    className="btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigate(`${route}?date=${format(new Date(record.date), 'yyyy-MM-dd')}`);
                                      setSummaryTrace(null);
                                    }}
                                    title="Open related page"
                                    style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', padding: '0.25rem 0.5rem' }}
                                  >
                                    Open
                                  </button>
                                )}
                                <button
                                  className="btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingFund({ ...record, _isFund: record.source === 'funds', playerId: record.playerId || '' });
                                    setSummaryTrace(null);
                                  }}
                                  title="Edit record"
                                  style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', padding: '0.25rem 0.5rem' }}
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  className="btn"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    const ok = await showConfirm(`Delete record ${record.id || ''}? This cannot be undone.`);
                                    if (!ok) return;
                                    if (record.source === 'fundTransactions') removeFundTransaction(record.id);
                                    else if (record.source === 'funds') removeFund(record.id);
                                    setSummaryTrace(null);
                                    showAlert('Record deleted');
                                  }}
                                  title="Delete record"
                                  style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)', padding: '0.25rem 0.5rem' }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            );
                          })()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center" style={{ color: 'var(--text-secondary)' }}>No source records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FundManagement;