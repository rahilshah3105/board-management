import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { User, DollarSign, PlusCircle, RotateCcw, ArrowLeft } from 'lucide-react';

const Add = () => {
    const [data, setData] = useState({ name: '', Rs: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        axios.post(`${API_URL}/players`, { ...data, id: crypto.randomUUID() })
            .then(res => {
                console.log(res.data);
                alert("Data Added Successfully!");
                navigate('/updateTable');
            })
            .catch(err => {
                console.error(err);
                alert("Failed to add data. Please try again.");
            })
            .finally(() => setLoading(false));
    }

    return (
        <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '1rem' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '520px', padding: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <PlusCircle size={28} color="var(--primary-color)" />
                        <h2>Add New Player Record</h2>
                    </div>
                    <Link to="/updateTable" className="btn btn-outline" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
                        <ArrowLeft size={16} /> Back
                    </Link>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="player-name" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                            <User size={16} color="var(--primary-color)" /> Player Name
                        </label>
                        <input
                            id="player-name"
                            type="text"
                            name="name"
                            value={data.name}
                            placeholder="Enter player name"
                            className="form-control"
                            onChange={(e) => setData({ ...data, name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="player-rs" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                            <DollarSign size={16} color="var(--primary-color)" /> Amount (Rs.)
                        </label>
                        <input
                            id="player-rs"
                            type="number"
                            name="rs"
                            value={data.Rs}
                            placeholder="Enter amount in Rs."
                            className="form-control"
                            onChange={(e) => setData({ ...data, Rs: e.target.value })}
                            required
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                            {loading ? 'Submitting...' : 'Submit Record'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => setData({ name: '', Rs: '' })}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            <RotateCcw size={16} /> Reset
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Add;
