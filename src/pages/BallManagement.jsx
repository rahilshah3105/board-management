import { useState, useMemo, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { Plus, Trash2, ArrowUpDown, Edit2, RotateCcw, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { useSearchParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import DatePicker from '../components/DatePicker';
import Modal from '../components/Modal';
import SearchInput from '../components/SearchInput';
import { parseImportedFile, validateImportedRecords } from '../utils/importRecords';
import { sendLostBallEmail } from '../utils/emailNotifier';

const BallManagement = () => {
  const { balls, addBallRecord, updateBallRecord, removeBallRecord, players, isAdmin, addPlayer } = useStore();
  
  // Modals state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBall, setEditingBall] = useState(null);
  const [viewingBall, setViewingBall] = useState(null);
  
  const [formData, setFormData] = useState({
    quantity: '1',
    price: '',
    type: 'LOST',
    playerId: '',
    reason: 'Lost on road',
    description: '',
    date: ''
  });
  const [notifyByEmail, setNotifyByEmail] = useState(true);

  // Filter and Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterRecovery, setFilterRecovery] = useState('ALL');
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [importStatus, setImportStatus] = useState('');
  const [showImportMenu, setShowImportMenu] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [dropActive, setDropActive] = useState(false);
  const [searchParams] = useSearchParams();
  const focusedDate = searchParams.get('date') || '';

  const reasons = [
    { label: 'Lost on road', value: 'Lost on road' },
    { label: 'Lost at House', value: 'Lost at House' },
    { label: 'Lost on Metro', value: 'Lost on Metro' },
    { label: 'Taken by someone', value: 'Taken by someone' },
    { label: 'Torn / Damaged', value: 'Torn / Damaged' },
    { label: 'Hit in water', value: 'Hit in water' },
    { label: 'Other', value: 'Other' }
  ];

  const handleSelectFromLocal = () => {
    setShowImportMenu(false);
    document.getElementById('import-file-input-balls')?.click();
  };

  const handleOpenPasteModal = () => {
    setShowImportMenu(false);
    setPasteJsonText('');
    setShowPasteModal(true);
  };

  const normalizeBallRecord = (record) => {
    const type = String(record.type || record.transactionType || record.kind || 'ADDED').trim().toUpperCase();
    const rawQty = String(record.quantity ?? record.qty ?? record.amount ?? '').replace(/[^0-9.-]/g, '');
    const qty = Number(rawQty);
    const dateValue = record.date || record.transactionDate || record.createdOn;
    const parsedDate = new Date(dateValue);

    const rawPrice = String(record.price ?? record.amount ?? '').replace(/[^0-9.-]/g, '');
    const parsedPrice = rawPrice !== '' && !Number.isNaN(Number(rawPrice)) ? Number(rawPrice) : null;

    return {
      type: type === 'LOST' ? 'LOST' : 'ADDED',
      quantity: Number.isNaN(qty) ? null : qty,
      price: parsedPrice,
      player: String(record.player || record.playerName || record.name || '').trim(),
      reason: String(record.reason || record.reasons || record.note || '').trim(),
      description: String(record.description || record.details || '').trim(),
      date: Number.isNaN(parsedDate.getTime()) ? null : parsedDate.toISOString(),
    };
  };

  const validateBallRecords = (records) => {
    if (!Array.isArray(records) || records.length === 0) {
      return { valid: false, message: 'Error: Invalid file structure. Please include at least one record with Date and Quantity columns.' };
    }

    const normalized = records.map(normalizeBallRecord);
    const invalidIndex = normalized.findIndex((r) => {
      if (!r.quantity || !r.date) return true;
      if (r.type === 'LOST' && !r.player) return true;
      return false;
    });

    if (invalidIndex !== -1) {
      return { valid: false, message: `Error: Invalid file structure in row ${invalidIndex + 2}. Expected Date and Quantity values.` };
    }

    return { valid: true, records: normalized };
  };

  const importBallRecords = async (records) => {
    const validation = validateBallRecords(records);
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
        if (!playerId) playerId = addPlayer({ name: record.player });
      }

      addBallRecord({
        type: record.type,
        quantity: Number(record.quantity),
        price: record.price ?? null,
        playerId: playerId || '',
        reason: record.reason || '',
        description: record.description || '',
        date: record.date
      });
      importedCount++;
    }

    setImportStatus(`Successfully imported ${importedCount} record(s)!`);
    setTimeout(() => setImportStatus(''), 3000);
  };

  const handleImportRecords = async (e) => {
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
      await importBallRecords(records);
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
      await importBallRecords(records);
    } catch (err) {
      setImportStatus(`Error: ${err.message}`);
      setTimeout(() => setImportStatus(''), 3000);
    }

    setShowPasteModal(false);
  };

  const triggerBallEmail = async (ball) => {
    const player = players.find((p) => p.id === ball.playerId);
    const result = await sendLostBallEmail({ player, ball });
    setImportStatus(result.ok ? result.message : `Error: ${result.message}`);
    setTimeout(() => setImportStatus(''), 4500);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const qty = Number(formData.quantity || 1);
    if (!qty || qty < 1) {
      alert('Please enter a valid quantity.');
      return;
    }
    if (formData.type === 'LOST' && !formData.playerId) {
      alert('Please select the player who lost the ball.');
      return;
    }
    
    const finalDate = formData.date ? new Date(formData.date).toISOString() : new Date().toISOString();
    const parsedPrice = formData.price !== '' && formData.price !== null ? Number(formData.price) : null;
    const payload = {
      ...formData,
      quantity: qty,
      price: Number.isFinite(parsedPrice) ? parsedPrice : null,
      date: finalDate
    };

    addBallRecord(payload);

    if (formData.type === 'LOST' && notifyByEmail) {
      const selectedPlayer = players.find((p) => p.id === formData.playerId);
      if (selectedPlayer?.email) {
        await triggerBallEmail(payload);
      } else {
        setImportStatus(`Record saved. ${selectedPlayer?.name || 'Player'} has no linked email ID yet.`);
        setTimeout(() => setImportStatus(''), 4000);
      }
    }
    
    setFormData({ quantity: '1', price: '', type: 'LOST', playerId: '', reason: 'Lost on road', description: '', date: '' });
    setShowAddForm(false);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingBall.quantity) {
      alert('Please enter a valid quantity.');
      return;
    }
    if (editingBall.type === 'LOST' && !editingBall.playerId) {
      alert('Please select the player.');
      return;
    }

    const isRecovered = editingBall.type === 'LOST' ? !!editingBall.recovered : false;
    const parsedPrice = editingBall.price !== '' && editingBall.price !== null && editingBall.price !== undefined
      ? Number(editingBall.price)
      : null;

    updateBallRecord(editingBall.id, {
      ...editingBall,
      quantity: Number(editingBall.quantity),
      price: Number.isFinite(parsedPrice) ? parsedPrice : null,
      date: editingBall.date ? new Date(editingBall.date).toISOString() : new Date().toISOString(),
      recovered: isRecovered,
      recoveredAt: isRecovered ? (editingBall.recoveredAt || new Date().toISOString()) : null
    });
    
    setEditingBall(null);
  };

  const handleAcknowledgeRecovery = (ball) => {
    if (!ball) return;
    const updatedBall = {
      ...ball,
      recovered: true,
      recoveredAt: new Date().toISOString()
    };
    updateBallRecord(ball.id, updatedBall);
    if (viewingBall?.id === ball.id) {
      setViewingBall(updatedBall);
    }
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Processed Data
  const processedBalls = useMemo(() => {
    let result = [...balls];

    if (filterType !== 'ALL') {
      result = result.filter(b => b.type === filterType);
    }

    if (filterRecovery !== 'ALL') {
      result = result.filter((b) => {
        const isRecovered = !!b.recovered;
        return filterRecovery === 'RECOVERED' ? isRecovered : !isRecovered;
      });
    }

    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(b => {
        const player = players.find(p => p.id === b.playerId);
        const playerName = player ? player.name.toLowerCase() : '';
        const desc = (b.description || '').toLowerCase();
        const reason = (b.reason || '').toLowerCase();
        return playerName.includes(lowerQuery) || desc.includes(lowerQuery) || reason.includes(lowerQuery);
      });
    }

    result.sort((a, b) => {
      if (sortConfig.key === 'date') {
        return sortConfig.direction === 'asc' 
          ? new Date(a.date).getTime() - new Date(b.date).getTime()
          : new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortConfig.key === 'quantity') {
        return sortConfig.direction === 'asc' ? a.quantity - b.quantity : b.quantity - a.quantity;
      }
      if (sortConfig.key === 'type') {
        return sortConfig.direction === 'asc' ? a.type.localeCompare(b.type) : b.type.localeCompare(a.type);
      }
      return 0;
    });

    return result;
  }, [balls, players, filterType, filterRecovery, searchQuery, sortConfig]);

  const playerOptions = players.map(p => ({ label: p.name, value: p.id }));

  useEffect(() => {
    if (!focusedDate) return;
    const timer = setTimeout(() => {
      const firstMatch = document.querySelector(`[data-ball-date='${focusedDate}']`);
      if (firstMatch && typeof firstMatch.scrollIntoView === 'function') {
        firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [focusedDate, processedBalls]);

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.2s ease' }}>
      <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <h1>Ball Inventory</h1>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
              <Plus size={18} /> Add Record
            </button>
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-primary"
                onClick={() => setShowImportMenu(!showImportMenu)}
                style={{ background: 'var(--secondary-color)', border: 'none' }}
              >
                📥 Import Records
              </button>
              {showImportMenu && (
                <div className="import-dropdown">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <button className="import-option" onClick={handleSelectFromLocal}>📁 Select from Local</button>
                    <button className="import-option" onClick={handleOpenPasteModal}>📋 Adding here (Paste JSON)</button>
                  </div>
                </div>
              )}
              <input
                id="import-file-input-balls"
                type="file"
                accept=".json,.txt,.xlsx,.xls,.docx"
                onChange={handleImportRecords}
                style={{ display: 'none' }}
              />
            </div>
          </div>
        )}
      </div>

      {importStatus && (
        <div
          style={{
            padding: '1rem',
            background: importStatus.includes('Error') ? 'var(--danger-bg)' : 'var(--success-bg)',
            border: importStatus.includes('Error') ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: 'var(--radius-md)',
            color: importStatus.includes('Error') ? 'var(--danger-color)' : 'var(--success-color)',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span>{importStatus}</span>
        </div>
      )}

      {isAdmin && showAddForm && (
        <div className="glass-card mb-6" style={{ animation: 'fadeInDown 0.2s ease-out', position: 'relative', zIndex: 20, marginBottom: '1.5rem', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>New Ball Record</h2>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Quantity defaults to 1 · Price is optional</span>
          </div>
          <form
            onSubmit={handleAddSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '1rem',
              alignItems: 'end',
            }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Record Type</label>
              <CustomSelect 
                value={formData.type}
                onChange={(val) => setFormData({...formData, type: val})}
                options={[
                  { label: 'New Stock Added', value: 'ADDED' },
                  { label: 'Ball Lost / Damaged', value: 'LOST' }
                ]}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Quantity</label>
              <input 
                type="number" 
                className="form-control" 
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                placeholder="1"
                min="1"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Price (₹, optional)</label>
              <input 
                type="number" 
                className="form-control" 
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                placeholder="e.g. 60"
                min="0"
                step="any"
              />
            </div>

            {formData.type === 'LOST' && (
              <>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Who lost it?</label>
                  <CustomSelect 
                    value={formData.playerId}
                    onChange={(val) => setFormData({...formData, playerId: val})}
                    options={playerOptions}
                    placeholder="Select Player"
                  />
                </div>
                
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Reason</label>
                  <CustomSelect 
                    value={formData.reason}
                    onChange={(val) => setFormData({...formData, reason: val})}
                    options={reasons}
                  />
                </div>
              </>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Date</label>
              <DatePicker
                value={formData.date}
                onChange={(iso) => setFormData({ ...formData, date: iso })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600 }}>Notes / Description</label>
              <input 
                type="text" 
                className="form-control" 
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="e.g. Bought 1 box or lost near main road"
              />
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
              <div>
                {formData.type === 'LOST' && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.86rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={notifyByEmail}
                      onChange={(e) => setNotifyByEmail(e.target.checked)}
                    />
                    <span>
                      Send email alert to player
                      {(() => {
                        const sel = players.find((p) => p.id === formData.playerId);
                        if (!sel) return '';
                        return sel.email ? ` (${sel.email})` : ' (no email linked — add in Players)';
                      })()}
                    </span>
                  </label>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button type="button" className="btn" onClick={() => setShowAddForm(false)} style={{ border: '1px solid var(--border-color)' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none', padding: '0.55rem 1.35rem' }}>
                  Save Record
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Filters Section */}
      <div className="glass-card mb-4 flex justify-between items-center" style={{ padding: '1rem 1.5rem', flexWrap: 'wrap', gap: '1rem', position: 'relative', zIndex: 10 }}>
        <div className="flex items-center" style={{ gap: '1rem', flex: 1, minWidth: '250px' }}>
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Search player, reason, or description..."
            containerStyle={{ flex: 1 }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ width: '200px' }}>
            <CustomSelect 
              value={filterType}
              onChange={setFilterType}
              options={[
                { label: 'All Records', value: 'ALL' },
                { label: 'Added Stock', value: 'ADDED' },
                { label: 'Lost Balls', value: 'LOST' }
              ]}
            />
          </div>
          <div style={{ width: '220px' }}>
            <CustomSelect 
              value={filterRecovery}
              onChange={setFilterRecovery}
              options={[
                { label: 'All Recovery Status', value: 'ALL' },
                { label: 'Recovery Pending', value: 'PENDING' },
                { label: 'Recovered', value: 'RECOVERED' }
              ]}
            />
          </div>
        </div>
      </div>

      <div className="glass-card">
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('date')} style={{ cursor: 'pointer' }}>
                  Date <ArrowUpDown size={14} style={{ marginLeft: '4px', opacity: sortConfig.key === 'date' ? 1 : 0.3 }} />
                </th>
                <th onClick={() => handleSort('type')} style={{ cursor: 'pointer' }}>
                  Type <ArrowUpDown size={14} style={{ marginLeft: '4px', opacity: sortConfig.key === 'type' ? 1 : 0.3 }} />
                </th>
                <th>Player</th>
                <th onClick={() => handleSort('quantity')} style={{ cursor: 'pointer' }}>
                  Quantity <ArrowUpDown size={14} style={{ marginLeft: '4px', opacity: sortConfig.key === 'quantity' ? 1 : 0.3 }} />
                </th>
                <th>Price</th>
                <th>Reason</th>
                <th>Description</th>
                <th className="text-center">Recovery</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {processedBalls.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>
                    No ball records found.
                  </td>
                </tr>
              ) : (
                processedBalls.map((ball) => {
                  const player = players.find(p => p.id === ball.playerId);
                  const isRecovered = !!ball.recovered;
                  const rowDateKey = format(new Date(ball.date), 'yyyy-MM-dd');
                  const isFocusedDate = focusedDate === rowDateKey;
                  return (
                    <tr
                      key={ball.id}
                      data-ball-date={rowDateKey}
                      onClick={() => setViewingBall(ball)}
                      style={{
                        cursor: 'pointer',
                        background: isFocusedDate ? 'rgba(16, 185, 129, 0.12)' : undefined,
                        boxShadow: isFocusedDate ? 'inset 0 0 0 1px rgba(16, 185, 129, 0.45)' : undefined
                      }}
                    >
                      <td>{format(new Date(ball.date), 'dd MMM yyyy')}</td>
                      <td>
                        <span className={`badge ${ball.type === 'ADDED' ? 'badge-success' : 'badge-danger'}`}>
                          {ball.type}
                        </span>
                      </td>
                      <td>{ball.type === 'LOST' ? (player ? player.name : 'Unknown') : '-'}</td>
                      <td style={{ fontWeight: 600 }}>{ball.quantity}</td>
                      <td>{ball.price !== null && ball.price !== undefined && ball.price !== '' ? `₹${ball.price}` : '—'}</td>
                      <td>{ball.type === 'LOST' ? ball.reason : '-'}</td>
                      <td style={{ maxWidth: '150px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {ball.description || '-'}
                      </td>
                      <td className="text-center">
                        {ball.type === 'LOST' ? (
                          <span className={`badge ${isRecovered ? 'badge-success' : 'badge-danger'}`}>
                            {isRecovered ? 'Recovered' : 'Recovery Pending'}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="text-center" onClick={(e) => e.stopPropagation()}>
                        {isAdmin && (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
                            {ball.type === 'LOST' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerBallEmail(ball);
                                }}
                                style={{ background: 'transparent', border: 'none', color: player?.email ? 'var(--primary-color, #60a5fa)' : 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                title={player?.email ? `Email ${player.email}` : 'No email linked — add in Players'}
                                aria-label="Send email notification"
                              >
                                <Mail size={17} />
                              </button>
                            )}
                            {ball.type === 'LOST' && !isRecovered && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAcknowledgeRecovery(ball);
                                }}
                                style={{ background: 'transparent', border: 'none', color: 'var(--success-color)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Acknowledge recovered"
                                aria-label="Acknowledge recovered"
                              >
                                <RotateCcw size={18} />
                              </button>
                            )}
                            <button 
                              onClick={() => setEditingBall(ball)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Edit"
                              aria-label="Edit"
                            >
                              <Edit2 size={18} className="hover:text-primary" />
                            </button>
                            <button 
                              onClick={() => removeBallRecord(ball.id)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Delete"
                              aria-label="Delete"
                            >
                              <Trash2 size={18} className="hover:text-danger" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showPasteModal && (
        <Modal isOpen={showPasteModal} onClose={() => setShowPasteModal(false)} title="Paste JSON to import">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDropActive(true);
              }}
              onDragLeave={() => setDropActive(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setDropActive(false);
                const file = e.dataTransfer.files?.[0];
                if (!file) return;
                const allowedExtensions = ['.json', '.txt', '.xlsx', '.xls', '.docx'];
                const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
                if (!allowedExtensions.includes(fileExtension)) {
                  setImportStatus('Only .json, .txt, .xlsx, .xls, and .docx files are allowed');
                  setTimeout(() => setImportStatus(''), 3000);
                  return;
                }
                if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.docx')) {
                  setImportStatus('Error: Excel and Word files require conversion. Please export as CSV or JSON first.');
                  setTimeout(() => setImportStatus(''), 3000);
                  return;
                }
                try {
                  const records = await parseImportedFile(file);
                  const validation = validateBallRecords(records);
                  if (!validation.valid) {
                    setImportStatus(validation.message);
                    setTimeout(() => setImportStatus(''), 3000);
                    return;
                  }
                  await importBallRecords(records);
                } catch (err) {
                  setImportStatus(`Error: ${err.message}`);
                  setTimeout(() => setImportStatus(''), 3000);
                }
              }}
              style={{ border: dropActive ? '2px dashed var(--success-color)' : '2px dashed rgba(255,255,255,0.06)', borderRadius: '8px', padding: '1rem', textAlign: 'center', background: dropActive ? 'rgba(124,58,237,0.06)' : 'transparent', color: 'var(--text-secondary)' }}
            >
              <div style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>Drag & drop records file here</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>or paste JSON below</div>
            </div>
            <textarea
              value={pasteJsonText}
              onChange={(e) => setPasteJsonText(e.target.value)}
              placeholder='[ { "player": "Name", "quantity": 2, "date": "2026-05-16", "type": "ADDED" } ]'
              style={{ minHeight: '180px', width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-color)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowPasteModal(false)} style={{ background: '#ffffff', color: '#000000', border: '1px solid var(--border-color)' }}>
                Cancel
              </button>
              <button className="btn btn-success" onClick={handleSubmitPasteJson} style={{ background: 'linear-gradient(90deg,#7c3aed,#8b5cf6)', color: '#fff' }}>
                Import
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {isAdmin && (
        <Modal isOpen={!!editingBall} onClose={() => setEditingBall(null)} title="Edit Ball Record">
          {editingBall && (
            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Type</label>
                <CustomSelect 
                  value={editingBall.type}
                  onChange={(val) => setEditingBall({...editingBall, type: val})}
                  options={[
                    { label: 'New Stock Added', value: 'ADDED' },
                    { label: 'Ball Lost/Damaged', value: 'LOST' }
                  ]}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Quantity</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={editingBall.quantity}
                  onChange={(e) => setEditingBall({...editingBall, quantity: e.target.value})}
                  min="1"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Price (₹, optional)</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={editingBall.price ?? ''}
                  onChange={(e) => setEditingBall({...editingBall, price: e.target.value})}
                  placeholder="Optional"
                  min="0"
                  step="any"
                />
              </div>

              {editingBall.type === 'LOST' && (
                <>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Player</label>
                    <CustomSelect 
                      value={editingBall.playerId}
                      onChange={(val) => setEditingBall({...editingBall, playerId: val})}
                      options={playerOptions}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Reason</label>
                    <CustomSelect 
                      value={editingBall.reason}
                      onChange={(val) => setEditingBall({...editingBall, reason: val})}
                      options={reasons}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Recovery Status</label>
                    <CustomSelect
                      value={editingBall.recovered ? 'RECOVERED' : 'PENDING'}
                      onChange={(val) => setEditingBall({
                        ...editingBall,
                        recovered: val === 'RECOVERED',
                        recoveredAt: val === 'RECOVERED' ? (editingBall.recoveredAt || new Date().toISOString()) : null
                      })}
                      options={[
                        { label: 'Recovery Pending', value: 'PENDING' },
                        { label: 'Recovered', value: 'RECOVERED' }
                      ]}
                    />
                  </div>
                </>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Description</label>
                <textarea 
                  className="form-control" 
                  value={editingBall.description}
                  onChange={(e) => setEditingBall({...editingBall, description: e.target.value})}
                  rows={3}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Date</label>
                <DatePicker
                  value={editingBall.date}
                  onChange={(iso) => setEditingBall({ ...editingBall, date: iso })}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Save Changes
              </button>
            </form>
          )}
        </Modal>
      )}

      {/* View Details Modal */}
      <Modal isOpen={!!viewingBall} onClose={() => setViewingBall(null)} title="Ball Record Details">
        {viewingBall && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Date</p>
                <p style={{ fontWeight: 500 }}>{format(new Date(viewingBall.date), 'dd MMMM yyyy')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Type</p>
                <span className={`badge ${viewingBall.type === 'ADDED' ? 'badge-success' : 'badge-danger'}`}>
                  {viewingBall.type}
                </span>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Quantity</p>
                <p style={{ fontWeight: 700, fontSize: '1.25rem' }}>{viewingBall.quantity}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Price</p>
                <p style={{ fontWeight: 600, fontSize: '1.1rem' }}>
                  {viewingBall.price !== null && viewingBall.price !== undefined && viewingBall.price !== '' ? `₹${viewingBall.price}` : 'Not specified'}
                </p>
              </div>
              {viewingBall.type === 'LOST' && (
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Recovery Status</p>
                  <span className={`badge ${viewingBall.recovered ? 'badge-success' : 'badge-danger'}`}>
                    {viewingBall.recovered ? 'Recovered' : 'Recovery Pending'}
                  </span>
                </div>
              )}
              {viewingBall.type === 'LOST' && (
                <>
                  <div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Player</p>
                    <p style={{ fontWeight: 500 }}>{players.find(p => p.id === viewingBall.playerId)?.name || 'Unknown'}</p>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Reason</p>
                    <p style={{ fontWeight: 500 }}>{viewingBall.reason}</p>
                  </div>
                </>
              )}
            </div>
            
            <div style={{ marginTop: '1rem', background: 'rgba(0,0,0,0.1)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Description / Notes</p>
              <p style={{ lineHeight: 1.5 }}>{viewingBall.description || 'No description provided.'}</p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {viewingBall.type === 'LOST' && !viewingBall.recovered && (
                <button
                  className="btn btn-success"
                  onClick={() => handleAcknowledgeRecovery(viewingBall)}
                  style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}
                >
                  Acknowledge Money Recovered
                </button>
              )}
              {viewingBall.type === 'LOST' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => triggerBallEmail(viewingBall)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Mail size={16} /> Send Email Notification
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default BallManagement;
