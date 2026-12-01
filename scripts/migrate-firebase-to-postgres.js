import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import pg from 'pg';
import fs from 'fs';
import path from 'path';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "",
  authDomain: "firstapp-ddf7f.firebaseapp.com",
  projectId: "firstapp-ddf7f",
  storageBucket: "firstapp-ddf7f.firebasestorage.app",
  messagingSenderId: "564181104094",
  appId: "1:564181104094:web:e0f52ed6a1d2ece5cb994f",
  measurementId: "G-6JL91E02FJ"
};

let pgPassword = process.env.PGPASSWORD || '';
try {
  const envPath = path.resolve('./server/.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const match = envContent.match(/PGPASSWORD=(.*)/);
    if (match && match[1]) {
      pgPassword = match[1].trim();
    }
  }
} catch (e) {}

const pool = new pg.Pool({
  user: process.env.PGUSER || 'postgres',
  host: process.env.PGHOST || 'localhost',
  database: process.env.PGDATABASE || 'chintamani_db',
  password: pgPassword,
  port: parseInt(process.env.PGPORT || '5432'),
});

const runMigration = async () => {
  console.log(' Starting Firebase to PostgreSQL Migration...');

  // Ensure tables exist in PostgreSQL
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      "Rs" NUMERIC DEFAULT 200
    );

    CREATE TABLE IF NOT EXISTS admins (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      password_hash TEXT NOT NULL,
      valid_from TIMESTAMP,
      valid_to TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rules (
      id VARCHAR(100) PRIMARY KEY,
      title TEXT,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS funds (
      id VARCHAR(100) PRIMARY KEY,
      title VARCHAR(255),
      amount NUMERIC,
      date TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fund_transactions (
      id VARCHAR(100) PRIMARY KEY,
      fund_id VARCHAR(100),
      player_id VARCHAR(100),
      player_name VARCHAR(100),
      amount NUMERIC,
      type VARCHAR(50),
      notes TEXT,
      date TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS balls (
      id VARCHAR(100) PRIMARY KEY,
      match_id VARCHAR(100),
      over_number INT,
      ball_number INT,
      runs INT,
      is_wicket BOOLEAN DEFAULT FALSE,
      date TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS matches (
      id VARCHAR(100) PRIMARY KEY,
      title VARCHAR(255),
      data JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      data_url TEXT NOT NULL,
      file_size BIGINT,
      file_type VARCHAR(50),
      uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const firestore = getFirestore(app);

  const collectionsToMigrate = [
    'players',
    'admins',
    'rules',
    'funds',
    'fundTransactions',
    'balls',
    'matches',
    'gallery'
  ];

  let totalMigrated = 0;

  for (const colName of collectionsToMigrate) {
    console.log(`\n Migrating collection: "${colName}"...`);
    try {
      const colRef = collection(firestore, colName);
      const snapshot = await getDocs(colRef);
      
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Fallback for players from db.json & data.json if Firebase players empty
      if (colName === 'players' && docs.length === 0) {
        console.log('ℹ️ Firebase players empty. Loading default players from data.json & db.json...');
        try {
          const dbJsonPath = path.resolve('./db.json');
          const dataJsonPath = path.resolve('./data.json');
          if (fs.existsSync(dbJsonPath)) {
            const raw = fs.readFileSync(dbJsonPath, 'utf-8');
            const parsed = JSON.parse(raw);
            if (parsed.players && Array.isArray(parsed.players)) {
              docs.push(...parsed.players);
            }
          }
          if (fs.existsSync(dataJsonPath)) {
            const raw = fs.readFileSync(dataJsonPath, 'utf-8');
            const parsed = JSON.parse(raw);
            if (parsed.players && Array.isArray(parsed.players)) {
              docs.push(...parsed.players);
            }
          }
        } catch (e) {
          console.warn('Could not read JSON files:', e.message);
        }
      }

      console.log(`Found ${docs.length} record(s) for "${colName}".`);

      for (const item of docs) {
        const id = String(item.id || Date.now() + '-' + Math.random().toString(36).substring(2, 7));

        if (colName === 'players') {
          await pool.query(
            `INSERT INTO players (id, name, "Rs") VALUES ($1, $2, $3)
             ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, "Rs" = EXCLUDED."Rs"`,
            [id, item.name || 'Unnamed Player', item.Rs || 200]
          );
        } else if (colName === 'admins') {
          await pool.query(
            `INSERT INTO admins (id, name, password_hash, valid_from, valid_to) VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
            [id, item.name, item.passwordHash || '', item.validFrom || null, item.validTo || null]
          );
        } else if (colName === 'rules') {
          await pool.query(
            `INSERT INTO rules (id, title, description) VALUES ($1, $2, $3)
             ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`,
            [id, item.title || '', item.description || item.text || '']
          );
        } else if (colName === 'funds') {
          await pool.query(
            `INSERT INTO funds (id, title, amount, date) VALUES ($1, $2, $3, $4)
             ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, amount = EXCLUDED.amount, date = EXCLUDED.date`,
            [id, item.title || '', item.amount || 0, item.date || new Date()]
          );
        } else if (colName === 'fundTransactions') {
          await pool.query(
            `INSERT INTO fund_transactions (id, fund_id, player_id, player_name, amount, type, notes, date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO UPDATE SET amount = EXCLUDED.amount, notes = EXCLUDED.notes`,
            [id, item.fundId || null, item.playerId || null, item.playerName || '', item.amount || 0, item.type || '', item.notes || '', item.date || new Date()]
          );
        } else if (colName === 'gallery') {
          await pool.query(
            `INSERT INTO gallery (id, name, data_url, file_size, file_type, uploaded_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, data_url = EXCLUDED.data_url`,
            [id, item.name || 'image', item.dataUrl || '', item.fileSize || 0, item.fileType || 'image/jpeg', item.uploadedAt || new Date()]
          );
        } else {
          await pool.query(
            `INSERT INTO matches (id, title, data) VALUES ($1, $2, $3)
             ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data`,
            [id, item.title || item.name || 'Match', JSON.stringify(item)]
          );
        }
        totalMigrated++;
      }
    } catch (err) {
      console.error(` Error migrating ${colName}:`, err.message);
    }
  }

  console.log(`\n Migration successful! Total ${totalMigrated} record(s) inserted/updated in PostgreSQL database "chintamani_db".`);
  process.exit(0);
};

runMigration().catch(err => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
