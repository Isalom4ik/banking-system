require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const http = require('http');
const { Server } = require('socket.io');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432', 10),
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || 'postgres',
  database: process.env.PG_DATABASE || 'banking_db'
});

io.on('connection', (socket) => {
  console.log('Client connected');
});

const SECRET_KEY = 'super_secret_key';

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin') {
    const token = jwt.sign({ id: 1, role: 'admin' }, SECRET_KEY, { expiresIn: '1h' });
    return res.json({ token });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

const auth = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

const ALLOWED_TYPES = new Set(['DEPOSIT','WITHDRAWAL','TRANSFER','PAYMENT']);
const ALLOWED_CURRENCY = new Set(['KZT','USD','EUR']);
const ALLOWED_STATUS = new Set(['PENDING','COMPLETED','FAILED','CANCELLED']);

function validateBody(b, isCreate) {
  const errors = [];
  if (isCreate && !b.id) b.id = crypto.randomUUID();
  if (!ALLOWED_TYPES.has(b.transaction_type)) errors.push('transaction_type: invalid');
  if (!ALLOWED_CURRENCY.has(b.currency)) errors.push('currency: invalid');
  if (!ALLOWED_STATUS.has(b.status)) errors.push('status: invalid');
  const amt = parseFloat(b.amount);
  if (!Number.isFinite(amt) || amt <= 0) errors.push('amount: must be > 0');
  if (!b.transaction_date || isNaN(Date.parse(b.transaction_date))) errors.push('transaction_date: invalid');
  return errors;
}

function error(res, code, message) { res.status(code).json({ error: message }); }

app.get('/items', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, transaction_type, amount, currency, status,
              transaction_date, description, source_account, target_account
       FROM transactions ORDER BY transaction_date DESC`
    );
    res.json(rows);
  } catch (e) { error(res, 500, 'Internal server error'); }
});

app.get('/items/:id', auth, async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return error(res, 400, 'Invalid ID');
  try {
    const { rows } = await pool.query(`SELECT * FROM transactions WHERE id = $1`, [req.params.id]);
    if (!rows.length) return error(res, 404, 'Not found');
    res.json(rows[0]);
  } catch (e) { error(res, 500, 'Internal server error'); }
});

app.post('/items', auth, async (req, res) => {
  const errs = validateBody(req.body, true);
  if (errs.length) return res.status(400).json({ errors: errs });
  try {
    const b = req.body;
    const { rows } = await pool.query(
      `INSERT INTO transactions (id, transaction_type, amount, currency, status, transaction_date, description, source_account, target_account)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [b.id, b.transaction_type, b.amount, b.currency, b.status, b.transaction_date, b.description || null, b.source_account || null, b.target_account || null]
    );
    io.emit('new-transaction', rows[0]);
    res.status(201).json(rows[0]);
  } catch (e) { error(res, 500, 'Internal server error'); }
});

app.put('/items/:id', auth, async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return error(res, 400, 'Invalid ID');
  const errs = validateBody(req.body, false);
  if (errs.length) return res.status(400).json({ errors: errs });
  try {
    const b = req.body;
    const { rows } = await pool.query(
      `UPDATE transactions SET transaction_type=$1, amount=$2, currency=$3, status=$4, transaction_date=$5, description=$6, source_account=$7, target_account=$8 WHERE id=$9 RETURNING *`,
      [b.transaction_type, b.amount, b.currency, b.status, b.transaction_date, b.description || null, b.source_account || null, b.target_account || null, req.params.id]
    );
    if (!rows.length) return error(res, 404, 'Not found');
    res.json(rows[0]);
  } catch (e) { error(res, 500, 'Internal server error'); }
});

app.delete('/items/:id', auth, async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return error(res, 400, 'Invalid ID');
  try {
    const r = await pool.query('DELETE FROM transactions WHERE id=$1', [req.params.id]);
    if (!r.rowCount) return error(res, 404, 'Not found');
    res.status(204).send();
  } catch (e) { error(res, 500, 'Internal server error'); }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));