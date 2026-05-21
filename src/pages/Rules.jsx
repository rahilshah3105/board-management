import { useState } from 'react';
import { useStore, showConfirm } from '../store/useStore';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import Modal from '../components/Modal';
import { parseJsonImportedFile, validateRuleImportRecords } from '../utils/importRecords';

const Rules = () => {
  const { rules, addRule, updateRule, removeRule, isAdmin } = useStore();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingRule, setEditingRule] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [importStatus, setImportStatus] = useState('');
  const [showImportMenu, setShowImportMenu] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [dropActive, setDropActive] = useState(false);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addRule({ title: title.trim(), content: content.trim() });
    setTitle('');
    setContent('');
  };

  const handleImportRules = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      setImportStatus('Error: Only .json files are allowed for rules import');
      setTimeout(() => setImportStatus(''), 3000);
      e.target.value = '';
      return;
    }

    try {
      const records = await parseJsonImportedFile(file);
      const validation = validateRuleImportRecords(records);

      if (!validation.valid) {
        setImportStatus(validation.message);
        setTimeout(() => setImportStatus(''), 3000);
        e.target.value = '';
        return;
      }

      let importedCount = 0;
      validation.records.forEach((record) => {
        addRule({ title: record.title, content: record.content });
        importedCount++;
      });

      setImportStatus(`Successfully imported ${importedCount} rule(s)!`);
      setTimeout(() => setImportStatus(''), 3000);
    } catch (error) {
      setImportStatus(`Error: ${error.message}`);
      setTimeout(() => setImportStatus(''), 3000);
    }

    e.target.value = '';
  };

  const handleSubmitPasteJson = async () => {
    try {
      const parsed = JSON.parse(pasteJsonText);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      const validation = validateRuleImportRecords(records);

      if (!validation.valid) {
        setImportStatus(validation.message);
        setTimeout(() => setImportStatus(''), 3000);
        setShowPasteModal(false);
        return;
      }

      let importedCount = 0;
      validation.records.forEach((record) => {
        addRule({ title: record.title, content: record.content });
        importedCount++;
      });

      setImportStatus(`Successfully imported ${importedCount} rule(s)!`);
      setTimeout(() => setImportStatus(''), 3000);
    } catch (error) {
      setImportStatus(`Error: ${error.message}`);
      setTimeout(() => setImportStatus(''), 3000);
    }
    setShowPasteModal(false);
  };

  const handleEditOpen = (rule) => {
    setEditingRule(rule);
    setEditTitle(rule.title);
    setEditContent(rule.content || '');
  };

  const handleEditSave = () => {
    if (!editTitle.trim()) return;
    updateRule(editingRule.id, { title: editTitle.trim(), content: editContent.trim() });
    setEditingRule(null);
    setEditTitle('');
    setEditContent('');
  };

  const handleDelete = async (id) => {
    const ok = await showConfirm('Delete this rule?');
    if (ok) removeRule(id);
  };

  return (
    <div className="page-container">
      <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <h1>Rules</h1>
        {isAdmin && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <button className="btn btn-primary" onClick={() => setShowImportMenu(!showImportMenu)} style={{ background: 'var(--secondary-color)', border: 'none' }}>
                  📥 Import JSON
                </button>
                {showImportMenu && (
                  <div className='custom-select-menu' style={{ position: 'absolute', right: 0, marginTop: '0.5rem', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.5rem', zIndex: 9999, boxShadow: '0 8px 24px rgba(0,0,0,0.6)', minWidth: '200px', color: 'var(--text-color)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <button className="btn" onClick={() => { setShowImportMenu(false); document.getElementById('import-rules-input')?.click(); }} style={{ background: 'transparent', border: 'none', textAlign: 'left', color: 'var(--text-color)' }}>Select from Local</button>
                      <button className="btn" onClick={() => { setShowImportMenu(false); setPasteJsonText(''); setShowPasteModal(true); }} style={{ background: 'transparent', border: 'none', textAlign: 'left', color: 'var(--text-color)' }}>Adding here (Paste JSON)</button>
                    </div>
                  </div>
                )}
                <input
                  id="import-rules-input"
                  type="file"
                  accept=".json"
                  onChange={handleImportRules}
                  style={{ display: 'none' }}
                />
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const template = [{ title: 'Rule title', content: 'Short description' }];
                  const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'rules-template.json';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                style={{ background: 'transparent', border: '1px solid var(--border-color)' }}
              >
                ⤓ Download Template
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
                setImportStatus('Error: Only .json files are allowed for rules import');
                setTimeout(() => setImportStatus(''), 3000);
                return;
              }
              try {
                const records = await parseJsonImportedFile(file);
                const validation = validateRuleImportRecords(records);
                if (!validation.valid) {
                  setImportStatus(validation.message);
                  setTimeout(() => setImportStatus(''), 3000);
                  return;
                }
                let importedCount = 0;
                validation.records.forEach((record) => { addRule({ title: record.title, content: record.content }); importedCount++; });
                setImportStatus(`Successfully imported ${importedCount} rule(s)!`);
                setTimeout(() => setImportStatus(''), 3000);
                setShowPasteModal(false);
              } catch (err) {
                setImportStatus(`Error: ${err.message}`);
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
            placeholder='Paste JSON array of rules here e.g. [{"title":"Rule 1","content":"desc"}]'
            style={{ width: '100%', minHeight: '180px', fontFamily: 'monospace', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-color)' }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setShowPasteModal(false)} style={{ background: '#ffffff', color: '#000000', border: '1px solid var(--border-color)' }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmitPasteJson}>Import</button>
          </div>
        </div>
      </Modal>

      {isAdmin && (
        <div className="glass-card mb-6">
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <input type="text" className="form-control" placeholder="Rule title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <input type="text" className="form-control" placeholder="Short description" value={content} onChange={(e) => setContent(e.target.value)} />
            <button type="submit" className="btn btn-success"><Plus size={14} /> Add</button>
          </form>
        </div>
      )}

      <div className="glass-card">
        {rules.length === 0 ? (
          <div style={{ padding: '2rem', color: 'var(--text-secondary)' }}>No rules defined.</div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rules.map((r) => (
              <div key={r.id} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  {r.content && <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{r.content}</div>}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {isAdmin && (
                    <>
                      <button onClick={() => handleEditOpen(r)} className="btn" style={{ background: 'transparent', border: 'none', color: 'var(--primary-color)', cursor: 'pointer' }} title="Edit"><Edit2 size={16} /></button>
                      <button onClick={() => handleDelete(r.id)} className="btn" style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)', cursor: 'pointer' }} title="Delete"><Trash2 size={16} /></button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal isOpen={!!editingRule} onClose={() => setEditingRule(null)} title="Edit Rule">
        {editingRule && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="form-group">
              <label>Rule Title</label>
              <input
                type="text"
                className="form-control"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Enter rule title"
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                className="form-control"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Enter rule description"
                rows={4}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button
                className="btn btn-success"
                onClick={handleEditSave}
                style={{ background: 'var(--success-color)', color: '#fff', border: 'none', flex: 1 }}
              >
                Save Changes
              </button>
              <button
                className="btn"
                onClick={() => setEditingRule(null)}
                style={{ flex: 1, color: 'var(--text-color)', background: 'transparent', border: '1px solid var(--border-color)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Rules;
