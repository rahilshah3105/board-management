import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { User, DollarSign, Edit3, RotateCcw, ArrowLeft, Key } from 'lucide-react';

const UpdateData = () => {
    const { id } = useParams();
    const [data, setData] = useState({ name: '', Rs: '', id: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

    useEffect(() => {
        axios.get(`${API_URL}/players/${id}`)
            .then(res => setData(res.data))
            .catch(err => console.log(err));
    }, [id]);

    function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        axios.post(`${API_URL}/players`, data)
            .then(res => {
                console.log(res.data);
                alert("Data Updated Successfully!");
                navigate('/updateTable');
            })
            .catch(err => {
                console.error(err);
                alert("Failed to update data.");
            })
            .finally(() => setLoading(false));
    }

    return (
        <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '1rem' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '520px', padding: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <Edit3 size={28} color="var(--primary-color)" />
                        <h2>Update Player Record</h2>
                    </div>
                    <Link to="/updateTable" className="btn btn-outline" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
                        <ArrowLeft size={16} /> Back
                    </Link>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="player-id" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                            <Key size={16} color="var(--text-secondary)" /> Record ID
                        </label>
                        <input
                            id="player-id"
                            type="text"
                            name="id"
                            value={data.id || ''}
                            className="form-control"
                            disabled
                            style={{ opacity: 0.7, cursor: 'not-allowed' }}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="player-name" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                            <User size={16} color="var(--primary-color)" /> Player Name
                        </label>
                        <input
                            id="player-name"
                            type="text"
                            name="name"
                            value={data.name || ''}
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
                            value={data.Rs || ''}
                            placeholder="Enter amount in Rs."
                            className="form-control"
                            onChange={(e) => setData({ ...data, Rs: e.target.value })}
                            required
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                            {loading ? 'Updating...' : 'Update Record'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => setData({ ...data, name: '', Rs: '' })}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            <RotateCcw size={16} /> Clear Fields
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UpdateData;
