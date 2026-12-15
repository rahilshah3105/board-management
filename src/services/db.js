import axios from 'axios';

const env = import.meta.env || {};
const API_URL = env.VITE_API_URL || 'http://localhost:5000/api';

// Push a new or updated item to PostgreSQL via Express API (safe offline fallback)
export const saveItemToDB = async (collectionName, item) => {
  try {
    const res = await axios.post(`${API_URL}/${collectionName}`, item, { timeout: 4000 });
    return { ok: true, data: res.data };
  } catch (error) {
    return { ok: false, offline: true, error: error.message };
  }
};

// Delete an item from PostgreSQL via Express API (safe offline fallback)
export const deleteItemFromDB = async (collectionName, id) => {
  try {
    const res = await axios.delete(`${API_URL}/${collectionName}/${encodeURIComponent(id)}`, { timeout: 4000 });
    return { ok: true, data: res.data };
  } catch (error) {
    return { ok: false, offline: true, error: error.message };
  }
};

// Fetch collection data from PostgreSQL; returns { ok, data } so callers NEVER wipe local state on failure
export const fetchCollection = async (collectionName) => {
  try {
    const res = await axios.get(`${API_URL}/${collectionName}`, { timeout: 3500 });
    if (Array.isArray(res.data)) {
      return { ok: true, data: res.data };
    }
    return { ok: false, data: null, error: 'Invalid response shape' };
  } catch (error) {
    return { ok: false, data: null, error: error.message };
  }
};

export const checkDbHealth = async () => {
  try {
    const res = await axios.get(`${API_URL}/health`, { timeout: 2500 });
    return { ok: true, ...(res.data || {}) };
  } catch (error) {
    return { ok: false, db: 'offline', error: error.message };
  }
};

// Fetch collection data once on initialization; only invoke callback when backend responded cleanly
export const subscribeToCollection = (collectionName, callback) => {
  let isMounted = true;

  const loadData = async () => {
    const result = await fetchCollection(collectionName);
    if (isMounted && callback && result.ok && Array.isArray(result.data)) {
      callback(result.data);
    }
  };

  loadData();

  return () => {
    isMounted = false;
  };
};
