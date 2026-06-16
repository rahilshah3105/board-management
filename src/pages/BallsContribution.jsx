import { useState, useMemo, useEffect } from 'react';
import { useStore, showPrompt, showAlert, showConfirm } from '../store/useStore';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Edit2, Trash2, ChevronDown, ChevronUp, Search, ArrowUpDown } from 'lucide-react';
import CustomSelect from '../components/CustomSelect';
import DatePicker from '../components/DatePicker';
import { format } from 'date-fns';
import Modal from '../components/Modal';
import SearchInput from '../components/SearchInput';
import { parseImportedFile, validateImportedRecords } from '../utils/importRecords';

const BallsContribution = () => {
    const { funds, players, addFund, isAdmin, addPlayer, updateFund, removeFund } = useStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [importStatus, setImportStatus] = useState('');
    const [showImportMenu, setShowImportMenu] = useState(false);
    const [showPasteModal, setShowPasteModal] = useState(false);
    const [pasteJsonText, setPasteJsonText] = useState('');
    const [dropActive, setDropActive] = useState(false);
    const [editingEntry, setEditingEntry] = useState(null);
    const [collapsedGroups, setCollapsedGroups] = useState({});
    const [sectionSearchOpen, setSectionSearchOpen] = useState({});
    const [sectionSearchQueries, setSectionSearchQueries] = useState({});
    const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
    const [formData, setFormData] = useState({ amount: '', type: 'INCOME', playerId: '', description: '', date: '' });
    const [searchParams] = useSearchParams();
    const focusedDate = searchParams.get('date') || '';

    useEffect(() => {
        if (!focusedDate) return;
        setCollapsedGroups((current) => ({ ...current, [focusedDate]: false }));
        const timer = setTimeout(() => {
            const section = document.getElementById(`group-${focusedDate}`);
            if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
        return () => clearTimeout(timer);
    }, [focusedDate]);

    const handleAddNewPlayer = async (name) => {
        let playerName = name;
        if (!playerName) playerName = await showPrompt('Enter new player name:');
        if (playerName && playerName.trim()) {
            const newId = addPlayer({ name: playerName.trim() });
            setFormData((s) => ({ ...s, playerId: newId }));
        }
    };

    const handleSelectFromLocal = () => {
        setShowImportMenu(false);
        document.getElementById('import-file-input')?.click();
    };

    const handleOpenPasteModal = () => {
        setShowImportMenu(false);
        setPasteJsonText('');
        setShowPasteModal(true);
    };

    const handleDeleteEntry = async (id) => {
        const confirmed = await showConfirm('Delete this contribution?');
        if (!confirmed) return;
        removeFund(id);
    };

    const handleDeleteGroup = async (group) => {
        if (!group?.entries?.length) return;
        const confirmed = await showConfirm(
            `Delete the entire ${format(new Date(group.date), 'dd MMM yyyy')} section with ${group.entries.length} contribution(s)?`
        );
        if (!confirmed) return;
        group.entries.forEach((entry) => removeFund(entry.id));
    };

    const toggleGroup = (date) => setCollapsedGroups((c) => ({ ...c, [date]: !c[date] }));
    const toggleGroupSearch = (date) => setSectionSearchOpen((c) => ({ ...c, [date]: !c[date] }));
    const updateGroupSearch = (date, value) => setSectionSearchQueries((c) => ({ ...c, [date]: value }));

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
        setSortConfig({ key, direction });
    };

    const handleEditOpen = (entry) => setEditingEntry({ ...entry });
    const handleEditSave = () => {
        if (!editingEntry) return;
        const updated = {
            amount: Number(editingEntry.amount),
            playerId: editingEntry.playerId,
            description: editingEntry.description || '',
            date: editingEntry.date ? new Date(editingEntry.date).toISOString() : new Date().toISOString()
        };
        updateFund(editingEntry.id, updated);
        setEditingEntry(null);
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
            const validation = validateImportedRecords(records);
            if (!validation.valid) {
                setImportStatus(validation.message);
                setTimeout(() => setImportStatus(''), 3000);
                e.target.value = '';
                return;
            }
            let importedCount = 0;
            for (const record of validation.records) {
                const playerName = record.player;
                const amount = record.amount;
                const date = record.date;
                const description = record.description || '';
                let playerId = players.find((p) => p.name.toLowerCase() === playerName.toLowerCase())?.id;
                if (!playerId) playerId = addPlayer({ name: playerName });
                addFund({ amount: Number(amount), type: 'INCOME', playerId, category: 'Balls', description, date: new Date(date).toISOString() });
                importedCount++;
            }
            setImportStatus(`Successfully imported ${importedCount} record(s)!`);
            setTimeout(() => setImportStatus(''), 3000);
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
            const validation = validateImportedRecords(records);
            if (!validation.valid) {
                setImportStatus(validation.message);
                setTimeout(() => setImportStatus(''), 3000);
                setShowPasteModal(false);
                return;
            }
            let importedCount = 0;
            for (const record of validation.records) {
                const playerName = record.player;
                const amount = record.amount;
                const date = record.date;
                const description = record.description || '';
                let playerId = players.find((p) => p.name.toLowerCase() === playerName.toLowerCase())?.id;
                if (!playerId) playerId = addPlayer({ name: playerName });
                addFund({ amount: Number(amount), type: 'INCOME', playerId, category: 'Balls', description, date: new Date(date).toISOString() });
                importedCount++;
            }
            setImportStatus(`Successfully imported ${importedCount} record(s)!`);
            setTimeout(() => setImportStatus(''), 3000);
        } catch (err) {
            setImportStatus(`Error: ${err.message}`);
            setTimeout(() => setImportStatus(''), 3000);
        }
        setShowPasteModal(false);
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        if (!formData.amount || !formData.playerId || !formData.date) return;
        if (formData.type === 'INCOME') {
            const playerExpenses = funds.filter((f) => f.playerId === formData.playerId && f.type === 'EXPENSE' && f.category === 'Balls');
            if (playerExpenses.length > 0) {
                const latestExpenseDate = new Date(Math.max(...playerExpenses.map((f) => new Date(f.date).getTime())));
                const incomeDate = new Date(formData.date);
                if (incomeDate < latestExpenseDate) {
                    await showAlert(`Recovery money date cannot be earlier than when the ball was lost (${format(latestExpenseDate, 'dd MMM yyyy')}).`);
                    return;
                }
            }
        }
        addFund({ ...formData, category: 'Balls', amount: Number(formData.amount) });
        setFormData({ amount: '', type: 'INCOME', playerId: '', description: '', date: '' });
        setShowForm(false);
    };

    const playerOptions = players.map((p) => ({ label: p.name, value: p.id }));

    const ballsEntries = useMemo(() => {
        const ballsData = funds.filter((f) => f.category === 'Balls' && f.type === 'INCOME');
        let result = ballsData.map((fund) => ({
            id: fund.id,
            date: fund.date,
            playerId: fund.playerId,
            playerName: players.find((p) => p.id === fund.playerId)?.name || 'Unknown',
            amount: fund.amount,
            description: fund.description || ''
        }));
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase();
            result = result.filter((entry) => entry.playerName.toLowerCase().includes(lowerQuery) || (entry.description || '').toLowerCase().includes(lowerQuery));
        }
        // Sort entries (affects order inside groups and standalone list)
        result.sort((a, b) => {
            if (sortConfig.key === 'date') {
                return sortConfig.direction === 'asc'
                    ? new Date(a.date).getTime() - new Date(b.date).getTime()
                    : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
            if (sortConfig.key === 'player') {
                return sortConfig.direction === 'asc' ? a.playerName.localeCompare(b.playerName) : b.playerName.localeCompare(a.playerName);
            }
            if (sortConfig.key === 'amount') {
                return sortConfig.direction === 'asc' ? a.amount - b.amount : b.amount - a.amount;
            }
            return 0;
        });
        return result;
    }, [funds, players, searchQuery, sortConfig]);

    const groupedByDate = useMemo(() => {
        const groups = {};
        ballsEntries.forEach((entry) => {
            const key = format(new Date(entry.date), 'yyyy-MM-dd');
            if (!groups[key]) groups[key] = { date: key, entries: [], subtotal: 0 };
            groups[key].entries.push(entry);
            groups[key].subtotal += Number(entry.amount) || 0;
        });
        const arr = Object.values(groups);
        // sort groups by date respecting sort direction when sorting by date
        arr.sort((a, b) => {
            if (sortConfig.key === 'date') {
                return sortConfig.direction === 'asc' ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime();
            }
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        });

        // sort entries within each group according to sortConfig
        arr.forEach((group) => {
            group.entries.sort((a, b) => {
                if (sortConfig.key === 'player') return sortConfig.direction === 'asc' ? a.playerName.localeCompare(b.playerName) : b.playerName.localeCompare(a.playerName);
                if (sortConfig.key === 'amount') return sortConfig.direction === 'asc' ? a.amount - b.amount : b.amount - a.amount;
                return 0;
            });
        });
        return arr;
    }, [ballsEntries, sortConfig]);

    return (
        <div className="page-container" style={{ animation: 'fadeIn 0.2s ease' }}>
            <div className="flex justify-between items-center mb-4" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link
                        to="/funds"
                        className="btn"
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '999px',
                            background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.22), rgba(124, 58, 237, 0.24))',
                            color: '#ffffff',
                            border: '1px solid rgba(255,255,255,0.14)',
                            boxShadow: '0 10px 24px rgba(0,0,0,0.22)',
                            textDecoration: 'none',
                            marginBottom: '1.5rem',
                            fontWeight: 600,
                            letterSpacing: '0.01em'
                        }}
                    >
                        ← Back
                    </Link>
                    <h1>Balls Contributions</h1>
                </div>
                {isAdmin && (
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <button className="btn btn-primary mb-6" onClick={() => setShowForm(!showForm)}>
                            <Plus size={18} /> Add Entry
                        </button>
                        <div style={{ position: 'relative' }}>
                            <button
                                className="btn btn-primary mb-6"
                                onClick={() => setShowImportMenu(!showImportMenu)}
                                style={{ background: 'var(--secondary-color)', border: 'none' }}
                            >
                                📥 Import Records
                            </button>
                            {showImportMenu && (
                                <div style={{ position: 'absolute', right: 0, marginTop: '0.5rem', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.5rem', zIndex: 9999, boxShadow: '0 8px 24px rgba(0,0,0,0.6)', minWidth: '200px', color: 'var(--text-color)' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        <button className="btn" onClick={handleSelectFromLocal} style={{ background: 'transparent', border: 'none', textAlign: 'left', color: 'var(--text-color)' }}>
                                            Select from Local
                                        </button>
                                        <button className="btn" onClick={handleOpenPasteModal} style={{ background: 'transparent', border: 'none', textAlign: 'left', color: 'var(--text-color)' }}>
                                            Adding here (Paste JSON)
                                        </button>
                                    </div>
                                </div>
                            )}
                            <input id="import-file-input" type="file" accept=".json,.txt,.xlsx,.xls,.docx" onChange={handleImportRecords} style={{ display: 'none' }} />
                        </div>
                    </div>
                )}
            </div>

            {importStatus && (
                <div style={{ padding: '1rem', background: importStatus.includes('Error') ? 'var(--danger-bg)' : 'var(--success-bg)', border: importStatus.includes('Error') ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 'var(--radius-md)', color: importStatus.includes('Error') ? 'var(--danger-color)' : 'var(--success-color)', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{importStatus}</span>
                </div>
            )}

            {isAdmin && showForm && (
                <div className="glass-card mb-6" style={{ animation: 'fadeInDown 0.2s ease-out', position: 'relative', zIndex: 10 }}>
                    <h2 className="mb-4">New Balls Contribution</h2>
                    <form onSubmit={handleAddSubmit} className="flex" style={{ gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
                            <label>Amount (₹)</label>
                            <input type="number" className="form-control" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                        </div>
                        <div className="form-group" style={{ flex: '1', minWidth: '150px', marginBottom: 0 }}>
                            <label>Player</label>
                            <CustomSelect value={formData.playerId} onChange={(val) => setFormData({ ...formData, playerId: val })} options={playerOptions} placeholder="Search or add player..." onAddNew={handleAddNewPlayer} />
                        </div>
                        <div className="form-group" style={{ flex: '1', minWidth: '160px', marginBottom: 0 }}>
                            <label>Date</label>
                            <DatePicker value={formData.date} onChange={(iso) => setFormData({ ...formData, date: iso })} />
                        </div>
                        <div className="form-group" style={{ flex: '2', minWidth: '200px', marginBottom: 0 }}>
                            <label>Description</label>
                            <input type="text" className="form-control" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="e.g. Ball purchase" />
                        </div>
                        <button type="submit" className="btn btn-success" style={{ background: 'var(--success-color)', color: '#fff', border: 'none' }}>Save</button>
                    </form>
                </div>
            )}

            <div className="glass-card flex items-center justify-between mb-4" style={{ padding: '1rem 1.5rem' }}>
                <SearchInput
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClear={() => setSearchQuery('')}
                    placeholder="Search players..."
                    containerStyle={{ maxWidth: '400px' }}
                />
                <p style={{ color: 'var(--text-secondary)' }}>
                    Total collected: <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--success-color)' }}>
                        ₹{ballsEntries.reduce((sum, entry) => sum + Number(entry.amount), 0)}
                    </span>
                </p>
            </div>

            <div style={{ display: 'grid', gap: '1rem' }}>
                {ballsEntries.length === 0 ? (
                    <div className="glass-card text-center" style={{ padding: '2rem', color: 'var(--text-secondary)' }}>No contributions found.</div>
                ) : (
                    groupedByDate.map((group) => {
                        const groupQuery = (sectionSearchQueries[group.date] || '').toLowerCase().trim();
                        const visibleEntries = groupQuery
                            ? group.entries.filter((entry) => {
                                const player = (entry.playerName || '').toLowerCase();
                                const description = (entry.description || '').toLowerCase();
                                const amount = String(entry.amount ?? '').toLowerCase();
                                return player.includes(groupQuery) || description.includes(groupQuery) || amount.includes(groupQuery);
                            })
                            : group.entries;

                        return (
                            <div
                                key={group.date}
                                id={`group-${group.date}`}
                                className="glass-card"
                                style={{
                                    padding: '1rem 1.25rem',
                                    border: focusedDate === group.date ? '1px solid rgba(16, 185, 129, 0.55)' : undefined,
                                    boxShadow: focusedDate === group.date ? '0 0 0 2px rgba(16, 185, 129, 0.2)' : undefined
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                                    <h3 style={{ margin: 0 }}>{format(new Date(group.date), 'dd MMM yyyy')}</h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                        <div style={{ fontWeight: 700, color: 'var(--success-color)' }}>Subtotal: ₹{group.subtotal}</div>
                                        <button className="btn" onClick={() => handleDeleteGroup(group)} style={{ background: 'transparent', border: '1px solid rgba(239, 68, 68, 0.35)', color: 'var(--danger-color)', padding: '0.35rem 0.75rem', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }} title="Delete entire section" aria-label="Delete entire section">
                                            <Trash2 size={14} />
                                            Delete Section
                                        </button>
                                        <button type="button" onClick={() => toggleGroup(group.date)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-color)', padding: '0.35rem 0.7rem', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} aria-expanded={!collapsedGroups[group.date]} aria-label={collapsedGroups[group.date] ? 'Expand section' : 'Collapse section'} title={collapsedGroups[group.date] ? 'Expand section' : 'Collapse section'}>
                                            {collapsedGroups[group.date] ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                                        </button>
                                        <button type="button" onClick={() => toggleGroupSearch(group.date)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-color)', padding: '0.35rem 0.7rem', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} aria-expanded={!!sectionSearchOpen[group.date]} aria-label={sectionSearchOpen[group.date] ? 'Hide section search' : 'Show section search'} title={sectionSearchOpen[group.date] ? 'Hide section search' : 'Show section search'}>
                                            <Search size={16} />
                                        </button>
                                    </div>
                                </div>

                                {sectionSearchOpen[group.date] && (
                                    <div style={{ marginBottom: '0.75rem' }}>
                                        <SearchInput value={sectionSearchQueries[group.date] || ''} onChange={(e) => updateGroupSearch(group.date, e.target.value)} onClear={() => updateGroupSearch(group.date, '')} placeholder="Search inside this section..." containerStyle={{ maxWidth: '360px' }} />
                                    </div>
                                )}

                                {!collapsedGroups[group.date] && (
                                    <div className="table-container">
                                        <table className="modern-table">
                                            <thead>
                                                <tr>
                                                    <th style={{ width: '80px' }}>ID</th>
                                                    <th style={{ cursor: 'pointer' }} onClick={() => handleSort('player')}>
                                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                                            Player <ArrowUpDown size={14} style={{ opacity: sortConfig.key === 'player' ? 1 : 0.3 }} />
                                                        </div>
                                                    </th>
                                                    {/* <th>Description</th> */}
                                                    <th className="text-right" style={{ cursor: 'pointer' }} onClick={() => handleSort('amount')}>
                                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                            Amount (₹) <ArrowUpDown size={14} style={{ opacity: sortConfig.key === 'amount' ? 1 : 0.3 }} />
                                                        </div>
                                                    </th>
                                                    <th style={{ width: '120px', textAlign: 'center' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {visibleEntries.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={5} className="text-center" style={{ padding: '1.25rem', color: 'var(--text-secondary)' }}>
                                                            No entries match this section search.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    visibleEntries.map((entry, idx) => (
                                                        <tr key={`${group.date}-${entry.id || idx}`}>
                                                            <td style={{ color: 'var(--text-secondary)' }}>#{idx + 1}</td>
                                                            <td style={{ fontWeight: 500 }}>{entry.playerName}</td>
                                                            {/* <td style={{ maxWidth: '180px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.description || '-'}</td> */}
                                                            <td className="text-right" style={{ fontWeight: 600, color: 'var(--success-color)', fontSize: '1.1rem' }}>₹{entry.amount}</td>
                                                            <td style={{ textAlign: 'center' }}>
                                                                {isAdmin && (
                                                                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                                        <button className="btn" onClick={() => handleEditOpen({ ...entry, date: entry.date, amount: entry.amount })} style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)' }} title="Edit">
                                                                            <Edit2 size={16} />
                                                                        </button>
                                                                        <button className="btn" onClick={() => handleDeleteEntry(entry.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)' }} title="Delete">
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {showPasteModal && (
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
                                    const validation = validateImportedRecords(records);
                                    if (!validation.valid) {
                                        setImportStatus(validation.message);
                                        setTimeout(() => setImportStatus(''), 3000);
                                        return;
                                    }
                                    let importedCount = 0;
                                    for (const record of validation.records) {
                                        const playerName = record.player;
                                        const amount = record.amount;
                                        const date = record.date;
                                        const description = record.description || '';
                                        let playerId = players.find((p) => p.name.toLowerCase() === playerName.toLowerCase())?.id;
                                        if (!playerId) playerId = addPlayer({ name: playerName });
                                        addFund({ amount: Number(amount), type: 'INCOME', playerId, category: 'Balls', description, date: new Date(date).toISOString() });
                                        importedCount++;
                                    }
                                    setImportStatus(`Successfully imported ${importedCount} record(s)!`);
                                    setTimeout(() => setImportStatus(''), 3000);
                                    setShowPasteModal(false);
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
                        <textarea value={pasteJsonText} onChange={(e) => setPasteJsonText(e.target.value)} placeholder='[ { "player": "Name", "amount": 100, "date": "2026-05-16" } ]' style={{ minHeight: '180px', width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-color)' }} />
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn" onClick={() => setShowPasteModal(false)} style={{ background: '#ffffff', color: '#000000', border: '1px solid var(--border-color)' }}>Cancel</button>
                            <button className="btn btn-success" onClick={handleSubmitPasteJson} style={{ background: 'linear-gradient(90deg,#7c3aed,#8b5cf6)', color: '#fff' }}>Import</button>
                        </div>
                    </div>
                </Modal>
            )}

            {editingEntry && (
                <Modal isOpen={!!editingEntry} onClose={() => setEditingEntry(null)} title="Edit Contribution">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label>Amount (₹)</label>
                            <input type="number" className="form-control" value={editingEntry.amount} onChange={(e) => setEditingEntry({ ...editingEntry, amount: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Player</label>
                            <CustomSelect value={editingEntry.playerId} onChange={(val) => setEditingEntry({ ...editingEntry, playerId: val })} options={playerOptions} placeholder="Select player" />
                        </div>
                        <div className="form-group">
                            <label>Date</label>
                            <DatePicker value={editingEntry.date} onChange={(iso) => setEditingEntry({ ...editingEntry, date: iso })} />
                        </div>
                        <div className="form-group">
                            <label>Description</label>
                            <input type="text" className="form-control" value={editingEntry.description || ''} onChange={(e) => setEditingEntry({ ...editingEntry, description: e.target.value })} />
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn" onClick={() => setEditingEntry(null)} style={{ background: '#ffffff', color: '#000000', border: '1px solid var(--border-color)' }}>Cancel</button>
                            <button className="btn btn-success" onClick={handleEditSave} style={{ background: 'linear-gradient(90deg,#7c3aed,#8b5cf6)', color: '#fff' }}>Save</button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default BallsContribution;
