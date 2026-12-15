import express from 'express';
import cors from 'cors';
import pg from 'pg';
import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';

dotenv.config();

const PORT = process.env.PORT || 5000;
const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;

function createDefaultPool() {
  if (process.env.DATABASE_URL) {
    return new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
    });
  }
  return new pg.Pool({
    user: process.env.PGUSER || 'postgres',
    host: process.env.PGHOST || 'localhost',
    database: process.env.PGDATABASE || 'chintamani_db',
    password: process.env.PGPASSWORD || 'postgres',
    port: parseInt(process.env.PGPORT || '5432', 10),
  });
}

export const tableMap = {
  players: 'players',
  admins: 'admins',
  rules: 'rules',
  funds: 'funds',
  fundTransactions: 'fund_transactions',
  fund_transactions: 'fund_transactions',
  balls: 'balls',
  matches: 'matches',
  gallery: 'gallery',
  boards: 'boards',
  boardMembers: 'board_members',
  board_members: 'board_members',
  boardTransactions: 'board_transactions',
  board_transactions: 'board_transactions',
  boardItems: 'board_items',
  board_items: 'board_items',
};

export async function initDb(pool) {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS players (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        "Rs" NUMERIC DEFAULT 200,
        email VARCHAR(255)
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
        date TIMESTAMP,
        data JSONB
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

      CREATE TABLE IF NOT EXISTS boards (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        template_id VARCHAR(60),
        icon VARCHAR(32),
        description TEXT,
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS board_members (
        id VARCHAR(100) PRIMARY KEY,
        board_id VARCHAR(100) NOT NULL,
        name VARCHAR(160) NOT NULL,
        email VARCHAR(255),
        role VARCHAR(100),
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS board_transactions (
        id VARCHAR(100) PRIMARY KEY,
        board_id VARCHAR(100) NOT NULL,
        type VARCHAR(30),
        category VARCHAR(120),
        amount NUMERIC,
        member_id VARCHAR(100),
        member_name VARCHAR(160),
        description TEXT,
        date TIMESTAMP,
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS board_items (
        id VARCHAR(100) PRIMARY KEY,
        board_id VARCHAR(100) NOT NULL,
        item_type VARCHAR(120),
        action VARCHAR(30),
        quantity NUMERIC DEFAULT 1,
        price NUMERIC,
        member_id VARCHAR(100),
        member_name VARCHAR(160),
        reason TEXT,
        description TEXT,
        date TIMESTAMP,
        recovered BOOLEAN DEFAULT FALSE,
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE players ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE funds ADD COLUMN IF NOT EXISTS data JSONB;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS type VARCHAR(50);
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS quantity NUMERIC;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS player_id VARCHAR(100);
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS reason TEXT;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS date TIMESTAMP;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS data JSONB;
      ALTER TABLE balls ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE rules ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS data JSONB;
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE gallery ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    `);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function createRateLimiter({ windowMs = 60_000, max = 20 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }
    record.count += 1;
    hits.set(key, record);
    if (record.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    return next();
  };
}

export function createApp(pool) {
  const app = express();
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
    : null;

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined));
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  const emailLimiter = createRateLimiter({ windowMs: 60_000, max: 15 });

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', db: 'connected', tables: Object.values(tableMap) });
    } catch (err) {
      res.status(503).json({ status: 'degraded', db: 'disconnected', error: 'Database unreachable' });
    }
  });

  app.get('/api/:collection', async (req, res) => {
    const table = tableMap[req.params.collection];
    if (!table) return res.status(400).json({ error: 'Invalid collection' });

    try {
      let result;
      try {
        let orderClause = '';
        if (table === 'gallery') orderClause = 'ORDER BY uploaded_at DESC';
        else if (['matches', 'rules', 'balls', 'boards', 'board_transactions', 'board_items'].includes(table)) {
          orderClause = 'ORDER BY created_at DESC';
        }
        result = await pool.query(`SELECT * FROM ${table} ${orderClause}`);
      } catch {
        result = await pool.query(`SELECT * FROM ${table}`);
      }

      const rows = result.rows.map((row) => {
        if (row.data && typeof row.data === 'object') {
          return { id: row.id, ...row.data };
        }
        if (row.password_hash !== undefined) {
          return {
            id: row.id,
            name: row.name,
            passwordHash: row.password_hash,
            validFrom: row.valid_from,
            validTo: row.valid_to,
          };
        }
        if (table === 'gallery') {
          return {
            id: row.id,
            name: row.name,
            dataUrl: row.data_url,
            fileSize: row.file_size,
            fileType: row.file_type,
            uploadedAt: row.uploaded_at,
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
            date: row.date,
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
        if (table === 'board_members') {
          return {
            id: row.id,
            boardId: row.board_id,
            name: row.name,
            email: row.email || '',
            role: row.role || '',
            createdAt: row.created_at,
          };
        }
        if (table === 'board_transactions') {
          return {
            id: row.id,
            boardId: row.board_id,
            type: row.type,
            category: row.category,
            amount: Number(row.amount || 0),
            memberId: row.member_id || '',
            memberName: row.member_name || '',
            description: row.description || '',
            date: row.date,
          };
        }
        if (table === 'board_items') {
          return {
            id: row.id,
            boardId: row.board_id,
            itemType: row.item_type,
            action: row.action,
            quantity: Number(row.quantity || 1),
            price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
            memberId: row.member_id || '',
            memberName: row.member_name || '',
            reason: row.reason || '',
            description: row.description || '',
            date: row.date,
            recovered: !!row.recovered,
          };
        }
        return row;
      });

      return res.json(rows);
    } catch (err) {
      return res.status(500).json({ error: 'Database query failed' });
    }
  });

  app.get('/api/:collection/:id', async (req, res) => {
    const table = tableMap[req.params.collection];
    if (!table) return res.status(400).json({ error: 'Invalid collection' });
    if (!SAFE_ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });

    try {
      const result = await pool.query(`SELECT * FROM ${table} WHERE id = $1`, [req.params.id]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });

      const row = result.rows[0];
      if (row.data && typeof row.data === 'object') return res.json({ id: row.id, ...row.data });
      return res.json(row);
    } catch {
      return res.status(500).json({ error: 'Database query failed' });
    }
  });

  const handleSaveOrUpdate = async (collectionParam, item, res) => {
    const table = tableMap[collectionParam];
    if (!table) return res.status(400).json({ error: 'Invalid collection' });
    if (!item || typeof item !== 'object') return res.status(400).json({ error: 'Invalid payload' });

    const id = String(item.id || Date.now());
    if (!SAFE_ID_RE.test(id)) return res.status(400).json({ error: 'Invalid ID format' });
    const finalItem = { ...item, id };

    try {
      if (table === 'players') {
        await pool.query(
          `INSERT INTO players (id, name, "Rs", email) VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, "Rs" = EXCLUDED."Rs", email = EXCLUDED.email`,
          [id, String(finalItem.name || '').slice(0, 100), Number(finalItem.Rs) || 200, String(finalItem.email || '').slice(0, 255)],
        );
      } else if (table === 'admins') {
        await pool.query(
          `INSERT INTO admins (id, name, password_hash, valid_from, valid_to) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, valid_from = EXCLUDED.valid_from, valid_to = EXCLUDED.valid_to`,
          [id, finalItem.name, finalItem.passwordHash, finalItem.validFrom || null, finalItem.validTo || null],
        );
      } else if (table === 'rules') {
        await pool.query(
          `INSERT INTO rules (id, title, description) VALUES ($1, $2, $3)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`,
          [id, finalItem.title || '', finalItem.description || finalItem.text || ''],
        );
      } else if (table === 'funds') {
        await pool.query(
          `INSERT INTO funds (id, title, amount, date, data) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, amount = EXCLUDED.amount, date = EXCLUDED.date, data = EXCLUDED.data`,
          [id, finalItem.title || finalItem.category || '', Number(finalItem.amount) || 0, finalItem.date || new Date(), JSON.stringify(finalItem)],
        );
      } else if (table === 'fund_transactions') {
        await pool.query(
          `INSERT INTO fund_transactions (id, fund_id, player_id, player_name, amount, type, notes, date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET fund_id = EXCLUDED.fund_id, player_id = EXCLUDED.player_id, player_name = EXCLUDED.player_name, amount = EXCLUDED.amount, type = EXCLUDED.type, notes = EXCLUDED.notes, date = EXCLUDED.date`,
          [id, finalItem.fundId || null, finalItem.playerId || null, finalItem.playerName || '', Number(finalItem.amount) || 0, finalItem.type || '', finalItem.notes || '', finalItem.date || new Date()],
        );
      } else if (table === 'balls') {
        await pool.query(
          `INSERT INTO balls (id, type, quantity, player_id, reason, description, date, data)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET type = EXCLUDED.type, quantity = EXCLUDED.quantity, player_id = EXCLUDED.player_id, reason = EXCLUDED.reason, description = EXCLUDED.description, date = EXCLUDED.date, data = EXCLUDED.data`,
          [id, finalItem.type || '', Number(finalItem.quantity) || 1, finalItem.playerId || '', finalItem.reason || '', finalItem.description || '', finalItem.date || new Date(), JSON.stringify(finalItem)],
        );
      } else if (table === 'gallery') {
        await pool.query(
          `INSERT INTO gallery (id, name, data_url, file_size, file_type, uploaded_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, data_url = EXCLUDED.data_url`,
          [id, finalItem.name, finalItem.dataUrl, finalItem.fileSize || 0, finalItem.fileType || 'image/jpeg', finalItem.uploadedAt || new Date()],
        );
      } else if (table === 'boards') {
        await pool.query(
          `INSERT INTO boards (id, name, template_id, icon, description, data)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, template_id = EXCLUDED.template_id, icon = EXCLUDED.icon, description = EXCLUDED.description, data = EXCLUDED.data`,
          [id, finalItem.name || 'Board', finalItem.templateId || 'custom', finalItem.icon || '⚡', finalItem.description || '', JSON.stringify(finalItem)],
        );
      } else if (table === 'board_members') {
        await pool.query(
          `INSERT INTO board_members (id, board_id, name, email, role, data)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET board_id = EXCLUDED.board_id, name = EXCLUDED.name, email = EXCLUDED.email, role = EXCLUDED.role, data = EXCLUDED.data`,
          [id, finalItem.boardId || '', finalItem.name || '', finalItem.email || '', finalItem.role || '', JSON.stringify(finalItem)],
        );
      } else if (table === 'board_transactions') {
        await pool.query(
          `INSERT INTO board_transactions (id, board_id, type, category, amount, member_id, member_name, description, date, data)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET board_id = EXCLUDED.board_id, type = EXCLUDED.type, category = EXCLUDED.category, amount = EXCLUDED.amount, member_id = EXCLUDED.member_id, member_name = EXCLUDED.member_name, description = EXCLUDED.description, date = EXCLUDED.date, data = EXCLUDED.data`,
          [id, finalItem.boardId || '', finalItem.type || 'INCOME', finalItem.category || 'Other', Number(finalItem.amount) || 0, finalItem.memberId || '', finalItem.memberName || '', finalItem.description || '', finalItem.date || new Date(), JSON.stringify(finalItem)],
        );
      } else if (table === 'board_items') {
        await pool.query(
          `INSERT INTO board_items (id, board_id, item_type, action, quantity, price, member_id, member_name, reason, description, date, recovered, data)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO UPDATE SET board_id = EXCLUDED.board_id, item_type = EXCLUDED.item_type, action = EXCLUDED.action, quantity = EXCLUDED.quantity, price = EXCLUDED.price, member_id = EXCLUDED.member_id, member_name = EXCLUDED.member_name, reason = EXCLUDED.reason, description = EXCLUDED.description, date = EXCLUDED.date, recovered = EXCLUDED.recovered, data = EXCLUDED.data`,
          [
            id,
            finalItem.boardId || '',
            finalItem.itemType || 'Item',
            finalItem.action || 'ADDED',
            Number(finalItem.quantity) || 1,
            finalItem.price !== null && finalItem.price !== undefined && finalItem.price !== '' ? Number(finalItem.price) : null,
            finalItem.memberId || '',
            finalItem.memberName || '',
            finalItem.reason || '',
            finalItem.description || '',
            finalItem.date || new Date(),
            !!finalItem.recovered,
            JSON.stringify(finalItem),
          ],
        );
      } else {
        await pool.query(
          `INSERT INTO matches (id, title, data) VALUES ($1, $2, $3)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data`,
          [id, finalItem.title || finalItem.name || 'Match', JSON.stringify(finalItem)],
        );
      }

      return res.status(200).json({ success: true, id, item: finalItem });
    } catch {
      return res.status(500).json({ error: 'Database write failed' });
    }
  };

  app.post('/api/notify-lost-ball', emailLimiter, async (req, res) => {
    const { to, playerName, quantity = 1, price, reason, description, date } = req.body || {};
    const email = String(to || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ sent: false, error: 'Invalid or missing recipient email' });
    }

    const qty = Math.max(1, Number(quantity) || 1);
    const priceLine = price !== null && price !== undefined && price !== '' ? `Ball Price: ₹${price}` : 'Ball Price: Not specified';
    const formattedDate = date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Today';
    const subject = `CCA Chintamani — Lost Ball Notice (${qty} ball${qty > 1 ? 's' : ''})`;
    const text = [
      `Hi ${String(playerName || 'Player').slice(0, 80)},`,
      '',
      'A lost/damaged record has been logged under your name:',
      `- Quantity: ${qty}`,
      `- ${priceLine}`,
      `- Reason: ${String(reason || 'Not specified').slice(0, 200)}`,
      `- Date: ${formattedDate}`,
      description ? `- Notes: ${String(description).slice(0, 400)}` : '',
      '',
      'Please coordinate with the board admin for recovery/replacement.',
      '— Board Management',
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
        if (resp.ok) return res.json({ sent: true, provider: 'resend' });
      }

      if (process.env.WEBHOOK_EMAIL_URL) {
        const resp = await fetch(process.env.WEBHOOK_EMAIL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: email, subject, text, playerName, quantity: qty, price, reason, description, date }),
        });
        if (resp.ok) return res.json({ sent: true, provider: 'webhook' });
      }

      return res.json({ sent: false, reason: 'no_email_provider', subject, text });
    } catch {
      return res.status(500).json({ sent: false, error: 'Email dispatch failed' });
    }
  });

  app.post('/api/:collection', async (req, res) => {
    await handleSaveOrUpdate(req.params.collection, req.body, res);
  });

  app.put('/api/:collection/:id', async (req, res) => {
    const item = { ...req.body, id: req.params.id };
    await handleSaveOrUpdate(req.params.collection, item, res);
  });

  app.delete('/api/:collection/:id', async (req, res) => {
    const table = tableMap[req.params.collection];
    if (!table) return res.status(400).json({ error: 'Invalid collection' });
    if (!SAFE_ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });

    try {
      await pool.query(`DELETE FROM ${table} WHERE id = $1`, [req.params.id]);
      return res.json({ success: true, id: req.params.id });
    } catch {
      return res.status(500).json({ error: 'Database delete failed' });
    }
  });

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const pool = createDefaultPool();
  initDb(pool).then((status) => {
    if (!status.ok) {
      console.warn('PostgreSQL init warning (check PGUSER/PGPASSWORD/DATABASE_URL):', status.error);
    }
  });
  const app = createApp(pool);
  app.listen(PORT, () => {
    console.log(`Board Management API running at http://localhost:${PORT}`);
  });
}
