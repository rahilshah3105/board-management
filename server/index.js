import express from 'express';
import cors from 'cors';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

const pool = new pg.Pool({
  user: process.env.PGUSER || 'postgres',
  host: process.env.PGHOST || 'localhost',
  database: process.env.PGDATABASE || 'chintamani_db',
  password: process.env.PGPASSWORD || 'postgres',
  port: parseInt(process.env.PGPORT || '5432'),
});

// Auto-create tables & auto-alter missing columns if tables pre-existed
const initDb = async () => {
  try {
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
        type VARCHAR(50),
        quantity NUMERIC,
        player_id VARCHAR(100),
        reason TEXT,
        description TEXT,
        date TIMESTAMP,
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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

      -- Migration Column Safety ALTERs
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS type VARCHAR(50);
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS quantity NUMERIC;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS player_id VARCHAR(100);
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS reason TEXT;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE players ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS date TIMESTAMP;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS data JSONB;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE rules ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS data JSONB;
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE gallery ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    `);
    console.log('PostgreSQL Database tables & columns verified/migrated successfully.');
  } catch (err) {
    console.error('PostgreSQL DB initialization error:', err.message);
  }
};

initDb();

// Generic helper for collections table mapping
const tableMap = {
  players: 'players',
  admins: 'admins',
  rules: 'rules',
  funds: 'funds',
  fundTransactions: 'fund_transactions',
  fund_transactions: 'fund_transactions',
  balls: 'balls',
  matches: 'matches',
  gallery: 'gallery',
};

// GET collection
app.get('/api/:collection', async (req, res) => {
  const table = tableMap[req.params.collection];
  if (!table) return res.status(400).json({ error: 'Invalid collection' });

  try {
    let result;
    try {
      let orderClause = '';
      if (table === 'gallery') orderClause = 'ORDER BY uploaded_at DESC';
      else if (table === 'matches' || table === 'rules' || table === 'balls') orderClause = 'ORDER BY created_at DESC';
      
      result = await pool.query(`SELECT * FROM ${table} ${orderClause}`);
    } catch (orderErr) {
      // Fallback if ORDER BY column fails
      console.warn(`ORDER BY failed for ${table}, falling back to default SELECT *:`, orderErr.message);
      result = await pool.query(`SELECT * FROM ${table}`);
    }
    
    // Normalize field names
    const rows = result.rows.map(row => {
      if (row.data) {
        return { id: row.id, ...row.data };
      }
      if (row.password_hash !== undefined) {
        return {
          id: row.id,
          name: row.name,
          passwordHash: row.password_hash,
          validFrom: row.valid_from,
          validTo: row.valid_to
        };
      }
      if (table === 'gallery') {
        return {
          id: row.id,
          name: row.name,
          dataUrl: row.data_url,
          fileSize: row.file_size,
          fileType: row.file_type,
          uploadedAt: row.uploaded_at
        };
      }
      if (table === 'fund_transactions') {
        return {
          id: row.id,
          fundId: row.fund_id,
          playerId: row.player_id,
          playerName: row.player_name,
          amount: row.amount,
          type: row.type,
          notes: row.notes,
          date: row.date
        };
      }
      if (table === 'balls') {
        return {
          id: row.id,
          type: row.type,
          quantity: Number(row.quantity || 1),
          price: row.data?.price ?? null,
          playerId: row.player_id,
          reason: row.reason,
          description: row.description,
          date: row.date,
          recovered: !!row.data?.recovered,
          recoveredAt: row.data?.recoveredAt || null,
        };
      }
      return row;
    });

    res.json(rows);
  } catch (err) {
    console.error(`Error fetching ${table}:`, err);
    res.status(500).json({ error: err.message });
  }
});

// GET single item
app.get('/api/:collection/:id', async (req, res) => {
  const table = tableMap[req.params.collection];
  if (!table) return res.status(400).json({ error: 'Invalid collection' });

  try {
    const result = await pool.query(`SELECT * FROM ${table} WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    
    const row = result.rows[0];
    if (row.data) res.json({ id: row.id, ...row.data });
    else res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Shared upsert handler for POST and PUT
const handleSaveOrUpdate = async (collectionParam, item, res) => {
  const table = tableMap[collectionParam];
  if (!table) return res.status(400).json({ error: 'Invalid collection' });

  const id = String(item.id || Date.now());
  const finalItem = { ...item, id };

  try {
    if (table === 'players') {
      await pool.query(
        `INSERT INTO players (id, name, "Rs", email) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, "Rs" = EXCLUDED."Rs", email = EXCLUDED.email`,
        [id, finalItem.name, finalItem.Rs || 200, finalItem.email || '']
      );
    } else if (table === 'admins') {
      await pool.query(
        `INSERT INTO admins (id, name, password_hash, valid_from, valid_to) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, valid_from = EXCLUDED.valid_from, valid_to = EXCLUDED.valid_to`,
        [id, finalItem.name, finalItem.passwordHash, finalItem.validFrom || null, finalItem.validTo || null]
      );
    } else if (table === 'rules') {
      await pool.query(
        `INSERT INTO rules (id, title, description) VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`,
        [id, finalItem.title || '', finalItem.description || finalItem.text || '']
      );
    } else if (table === 'funds') {
      await pool.query(
        `INSERT INTO funds (id, title, amount, date) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, amount = EXCLUDED.amount, date = EXCLUDED.date`,
        [id, finalItem.title || '', finalItem.amount || 0, finalItem.date || new Date()]
      );
    } else if (table === 'fund_transactions') {
      await pool.query(
        `INSERT INTO fund_transactions (id, fund_id, player_id, player_name, amount, type, notes, date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET fund_id = EXCLUDED.fund_id, player_id = EXCLUDED.player_id, player_name = EXCLUDED.player_name, amount = EXCLUDED.amount, type = EXCLUDED.type, notes = EXCLUDED.notes, date = EXCLUDED.date`,
        [id, finalItem.fundId || null, finalItem.playerId || null, finalItem.playerName || '', finalItem.amount || 0, finalItem.type || '', finalItem.notes || '', finalItem.date || new Date()]
      );
    } else if (table === 'balls') {
      await pool.query(
        `INSERT INTO balls (id, type, quantity, player_id, reason, description, date, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET type = EXCLUDED.type, quantity = EXCLUDED.quantity, player_id = EXCLUDED.player_id, reason = EXCLUDED.reason, description = EXCLUDED.description, date = EXCLUDED.date, data = EXCLUDED.data`,
        [id, finalItem.type || '', finalItem.quantity || 1, finalItem.playerId || '', finalItem.reason || '', finalItem.description || '', finalItem.date || new Date(), JSON.stringify(finalItem)]
      );
    } else if (table === 'gallery') {
      await pool.query(
        `INSERT INTO gallery (id, name, data_url, file_size, file_type, uploaded_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, data_url = EXCLUDED.data_url`,
        [id, finalItem.name, finalItem.dataUrl, finalItem.fileSize || 0, finalItem.fileType || 'image/jpeg', finalItem.uploadedAt || new Date()]
      );
    } else {
      // Matches or generic JSON storage
      await pool.query(
        `INSERT INTO matches (id, title, data) VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data`,
        [id, finalItem.title || finalItem.name || 'Match', JSON.stringify(finalItem)]
      );
    }

    res.status(200).json({ success: true, id, item: finalItem });
  } catch (err) {
    console.error(`Error saving item to ${table}:`, err);
    res.status(500).json({ error: err.message });
  }
};

// POST Save item
app.post('/api/notify-lost-ball', async (req, res) => {
  const { to, playerName, quantity = 1, price, reason, description, date } = req.body || {};
  const email = String(to || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ sent: false, error: 'Invalid or missing recipient email' });
  }

  const qty = Number(quantity) || 1;
  const priceLine = price !== null && price !== undefined && price !== '' ? `Ball Price: ₹${price}` : 'Ball Price: Not specified';
  const formattedDate = date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Today';
  const subject = `CCA Chintamani — Lost Ball Notice (${qty} ball${qty > 1 ? 's' : ''})`;
  const text = [
    `Hi ${playerName || 'Player'},`,
    '',
    'A lost/damaged ball record has been logged under your name in CCA Chintamani:',
    `- Quantity: ${qty}`,
    `- ${priceLine}`,
    `- Reason: ${reason || 'Not specified'}`,
    `- Date: ${formattedDate}`,
    description ? `- Notes: ${description}` : '',
    '',
    'Please coordinate with the club admin for ball recovery/replacement.',
    '— CCA Chintamani Management',
  ].filter(Boolean).join('\n');

  try {
    if (process.env.RESEND_API_KEY) {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'CCA Chintamani <onboarding@resend.dev>',
          to: [email],
          subject,
          text,
        }),
      });
      if (resp.ok) {
        return res.json({ sent: true, provider: 'resend' });
      }
    }

    if (process.env.WEBHOOK_EMAIL_URL) {
      const resp = await fetch(process.env.WEBHOOK_EMAIL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: email, subject, text, playerName, quantity: qty, price, reason, description, date }),
      });
      if (resp.ok) {
        return res.json({ sent: true, provider: 'webhook' });
      }
    }

    return res.json({ sent: false, reason: 'no_email_provider', subject, text });
  } catch (err) {
    return res.status(500).json({ sent: false, error: err.message });
  }
});

app.post('/api/:collection', async (req, res) => {
  await handleSaveOrUpdate(req.params.collection, req.body, res);
});

// PUT update item
app.put('/api/:collection/:id', async (req, res) => {
  const item = { ...req.body, id: req.params.id };
  await handleSaveOrUpdate(req.params.collection, item, res);
});

// DELETE item
app.delete('/api/:collection/:id', async (req, res) => {
  const table = tableMap[req.params.collection];
  if (!table) return res.status(400).json({ error: 'Invalid collection' });

  try {
    await pool.query(`DELETE FROM ${table} WHERE id = $1`, [req.params.id]);
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    console.error(`Error deleting from ${table}:`, err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Chintamani PostgreSQL Express API server running on port http://localhost:${PORT}`);
});
