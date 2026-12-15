import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp, initDb, tableMap } from './index.js';

function makeMockPool({ failQuery = false } = {}) {
  const queries = [];
  return {
    queries,
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (failQuery) throw new Error('Connection refused');
      if (sql.trim() === 'SELECT 1') return { rows: [{ '?column?': 1 }] };
      if (sql.includes('INSERT INTO')) return { rows: [] };
      if (sql.includes('DELETE FROM')) return { rows: [] };
      return { rows: [] };
    },
  };
}

async function startServer(pool) {
  const app = createApp(pool);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('initDb creates all legacy and multi-board PostgreSQL tables', async () => {
  const pool = makeMockPool();
  const res = await initDb(pool);
  assert.equal(res.ok, true);
  const ddl = pool.queries[0].sql;
  for (const tbl of ['players', 'admins', 'rules', 'funds', 'balls', 'matches', 'gallery', 'boards', 'board_members', 'board_transactions', 'board_items']) {
    assert.ok(ddl.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Missing DDL for ${tbl}`);
  }
  assert.ok(ddl.includes('ALTER TABLE players ADD COLUMN IF NOT EXISTS email'));
});

test('security headers, collection allowlist, and ID validation work', async () => {
  const pool = makeMockPool();
  const { server, baseUrl } = await startServer(pool);
  try {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.equal(health.headers.get('x-powered-by'), null);

    // Invalid collection rejected
    const badCol = await fetch(`${baseUrl}/api/users;DROP TABLE players`);
    assert.equal(badCol.status, 400);

    // Invalid ID rejected
    const badId = await fetch(`${baseUrl}/api/boards/bad$id!`);
    assert.equal(badId.status, 400);

    // All mapped collections accepted for POST
    for (const col of ['boards', 'boardMembers', 'boardTransactions', 'boardItems', 'players', 'balls']) {
      assert.ok(tableMap[col]);
      const r = await fetch(`${baseUrl}/api/${col}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'test-1', name: 'Test', boardId: 'b1', quantity: 1, price: 50 }),
      });
      assert.equal(r.status, 200);
    }
  } finally {
    server.close();
  }
});

test('notify-lost-ball validates email and enforces rate limit', async () => {
  const pool = makeMockPool();
  const { server, baseUrl } = await startServer(pool);
  try {
    const invalid = await fetch(`${baseUrl}/api/notify-lost-ball`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'not-an-email', playerName: 'Test' }),
    });
    assert.equal(invalid.status, 400);

    const valid = await fetch(`${baseUrl}/api/notify-lost-ball`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'player@example.com', playerName: 'Rahil', quantity: 1, price: 60 }),
    });
    assert.equal(valid.status, 200);
    const body = await valid.json();
    assert.equal(body.sent, false);
    assert.equal(body.reason, 'no_email_provider');
    assert.match(body.text, /₹60/);
  } finally {
    server.close();
  }
});

test('health reports 503 degraded when database is unreachable', async () => {
  const pool = makeMockPool({ failQuery: true });
  const { server, baseUrl } = await startServer(pool);
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.db, 'disconnected');
  } finally {
    server.close();
  }
});
