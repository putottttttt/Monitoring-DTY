const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const mapUser = (user) => ({
  id: user.id,
  nama: user.nama,
  username: user.username,
  role: user.role,
});

app.get('/api/health', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT 1 AS ok');
  res.json({ status: 'ok', db: rows[0].ok });
}));

app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { nama, username, password, role } = req.body;
  if (!nama || !username || !password) {
    return res.status(400).json({ message: 'nama, username, password wajib diisi.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    'INSERT INTO users (nama, username, password_hash, role) VALUES (?, ?, ?, ?)',
    [nama, username, passwordHash, role || 'operator']
  );

  res.status(201).json({
    user: {
      id: result.insertId,
      nama,
      username,
      role: role || 'operator',
    },
  });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'username dan password wajib diisi.' });
  }

  const [rows] = await db.query(
    'SELECT id, nama, username, password_hash, role FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  if (!rows.length || !rows[0].password_hash) {
    return res.status(401).json({ message: 'Username atau password salah.' });
  }

  const match = await bcrypt.compare(password, rows[0].password_hash);
  if (!match) {
    return res.status(401).json({ message: 'Username atau password salah.' });
  }

  res.json({ user: mapUser(rows[0]) });
}));

app.get('/api/users', asyncHandler(async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, nama, username, role, created_at FROM users ORDER BY id DESC'
  );
  res.json(rows);
}));

app.post('/api/users', asyncHandler(async (req, res) => {
  const { nama, username, password, role } = req.body;
  if (!nama || !username || !password) {
    return res.status(400).json({ message: 'nama, username, password wajib diisi.' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    'INSERT INTO users (nama, username, password_hash, role) VALUES (?, ?, ?, ?)',
    [nama, username, passwordHash, role || 'operator']
  );
  res.status(201).json({ id: result.insertId, nama, username, role: role || 'operator' });
}));

app.get('/api/mesin', asyncHandler(async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, kode_mesin, lokasi, tipe, status, target_harian_kg, created_at FROM mesin_dty ORDER BY id DESC'
  );
  res.json(rows);
}));

app.post('/api/mesin', asyncHandler(async (req, res) => {
  const { kode_mesin, lokasi, tipe, status, target_harian_kg } = req.body;
  if (!kode_mesin || !lokasi || !tipe) {
    return res.status(400).json({ message: 'kode_mesin, lokasi, tipe wajib diisi.' });
  }
  const [result] = await db.query(
    'INSERT INTO mesin_dty (kode_mesin, lokasi, tipe, status, target_harian_kg) VALUES (?, ?, ?, ?, ?)',
    [kode_mesin, lokasi, tipe, status || 'aktif', target_harian_kg || 0]
  );
  res.status(201).json({ id: result.insertId, kode_mesin, lokasi, tipe, status: status || 'aktif' });
}));

app.patch('/api/mesin/:id/status', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['aktif', 'nonaktif', 'maintenance'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Status mesin tidak valid.' });
  }

  const [result] = await db.query('UPDATE mesin_dty SET status = ? WHERE id = ?', [status, id]);
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Mesin tidak ditemukan.' });
  }
  res.json({ id: Number(id), status });
}));

app.get('/api/produksi', asyncHandler(async (req, res) => {
  const { date, mesin_id, operator_id } = req.query;
  const conditions = [];
  const params = [];

  if (date) {
    conditions.push('p.tanggal = ?');
    params.push(date);
  }
  if (mesin_id) {
    conditions.push('p.mesin_id = ?');
    params.push(mesin_id);
  }
  if (operator_id) {
    conditions.push('p.operator_id = ?');
    params.push(operator_id);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await db.query(
    `SELECT p.id, p.mesin_id, p.operator_id, p.tanggal, p.shift, p.gulungan, p.berat_kg, p.panjang_km,
      p.catatan, p.created_at, m.kode_mesin, u.nama AS operator
     FROM produksi_harian p
     JOIN mesin_dty m ON p.mesin_id = m.id
     JOIN users u ON p.operator_id = u.id
     ${whereClause}
     ORDER BY p.tanggal DESC, p.shift ASC`,
    params
  );
  res.json(rows);
}));

app.post('/api/produksi', asyncHandler(async (req, res) => {
  const {
    mesin_id,
    operator_id,
    tanggal,
    shift,
    gulungan,
    berat_kg,
    panjang_km,
    catatan,
  } = req.body;

  if (!mesin_id || !operator_id || !tanggal || !shift) {
    return res.status(400).json({ message: 'mesin_id, operator_id, tanggal, shift wajib diisi.' });
  }

  const [result] = await db.query(
    'INSERT INTO produksi_harian (mesin_id, operator_id, tanggal, shift, gulungan, berat_kg, panjang_km, catatan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      mesin_id,
      operator_id,
      tanggal,
      shift,
      gulungan || 0,
      berat_kg || 0,
      panjang_km || 0,
      catatan || null,
    ]
  );

  res.status(201).json({ id: result.insertId });
}));

app.put('/api/produksi/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    mesin_id,
    operator_id,
    tanggal,
    shift,
    gulungan,
    berat_kg,
    panjang_km,
    catatan,
  } = req.body;

  if (!mesin_id || !operator_id || !tanggal || !shift) {
    return res.status(400).json({ message: 'mesin_id, operator_id, tanggal, shift wajib diisi.' });
  }

  const [result] = await db.query(
    `UPDATE produksi_harian
     SET mesin_id = ?, operator_id = ?, tanggal = ?, shift = ?, gulungan = ?, berat_kg = ?,
         panjang_km = ?, catatan = ?
     WHERE id = ?`,
    [
      mesin_id,
      operator_id,
      tanggal,
      shift,
      gulungan || 0,
      berat_kg || 0,
      panjang_km || 0,
      catatan || null,
      id,
    ]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Data produksi tidak ditemukan.' });
  }

  res.json({ id: Number(id) });
}));

app.delete('/api/produksi/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [result] = await db.query('DELETE FROM produksi_harian WHERE id = ?', [id]);
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Data produksi tidak ditemukan.' });
  }
  res.status(204).end();
}));

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});

app.use((err, req, res, next) => {
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Data duplikat.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend monitoring_dty running on port ${PORT}`);
});
