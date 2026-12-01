import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper to push a new or updated item to PostgreSQL via Express API
export const saveItemToDB = async (collectionName, item) => {
  try {
    const res = await axios.post(`${API_URL}/${collectionName}`, item);
    return res.data;
  } catch (error) {
    console.error(`Error saving to ${collectionName}:`, error.message);
    throw error;
  }
};

// Helper to delete an item from PostgreSQL via Express API
export const deleteItemFromDB = async (collectionName, id) => {
  try {
    const res = await axios.delete(`${API_URL}/${collectionName}/${id}`);
    return res.data;
  } catch (error) {
    console.error(`Error deleting from ${collectionName}:`, error.message);
    throw error;
  }
};

// Helper to fetch collection data from PostgreSQL
export const fetchCollection = async (collectionName) => {
  try {
    const res = await axios.get(`${API_URL}/${collectionName}`);
    return res.data;
  } catch (error) {
    console.error(`Error fetching collection ${collectionName}:`, error.message);
    return [];
  }
};

// Fetch collection data once on initialization (no repeated setInterval polling loops)
export const subscribeToCollection = (collectionName, callback) => {
  let isMounted = true;

  const loadData = async () => {
    try {
      const data = await fetchCollection(collectionName);
      if (isMounted && callback) {
        callback(data);
      }
    } catch (e) {
      console.warn(`Error fetching initial collection ${collectionName}:`, e.message);
    }
  };

  loadData();

  return () => {
    isMounted = false;
  };
};
