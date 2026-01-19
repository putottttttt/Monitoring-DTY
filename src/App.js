
import { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';

const aktivitas = [
  {
    waktu: '07:40',
    detail: 'Operator Rina input produksi DTY-04 untuk shift A.',
  },
  {
    waktu: '09:15',
    detail: 'Supervisor cek anomali output DTY-07.',
  },
  {
    waktu: '11:05',
    detail: 'Mesin DTY-12 masuk jadwal maintenance.',
  },
];

const fiturUtama = [
  'Login sebagai admin untuk akses penuh.',
  'Tambah operator dan mesin lewat menu Input Data.',
  'Masukkan produksi harian: pilih mesin, operator, tanggal, dan shift.',
  'Cek rekap produksi dan edit/hapus data di menu Data Produksi.',
  'Aktifkan/nonaktifkan status mesin dari kartu mesin.',
];

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getToday = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const getRoute = () => {
  const hash = window.location.hash.replace('#/', '');
  return hash || 'login';
};

const saveUser = (user) => {
  if (user) {
    localStorage.setItem('dtyUser', JSON.stringify(user));
  } else {
    localStorage.removeItem('dtyUser');
  }
};

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem('dtyUser'));
  } catch (err) {
    return null;
  }
};

const isInputAllowed = (role) => role === 'admin' || role === 'operator';
const isAdmin = (role) => role === 'admin';
const canView = (role) => Boolean(role);
const getStatusClass = (status) => {
  if (status === 'aktif') return 'aktif';
  if (status === 'nonaktif') return 'nonaktif';
  return 'maintenance';
};

function App() {
  const [route, setRoute] = useState(getRoute());
  const [currentUser, setCurrentUser] = useState(readUser());

  const [users, setUsers] = useState([]);
  const [mesin, setMesin] = useState([]);
  const [produksi, setProduksi] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    nama: '',
    username: '',
    password: '',
    role: 'operator',
  });
  const [authMessage, setAuthMessage] = useState({ type: '', text: '' });

  const [userForm, setUserForm] = useState({
    nama: '',
    username: '',
    password: '',
    role: 'operator',
  });
  const [mesinForm, setMesinForm] = useState({
    kode_mesin: '',
    lokasi: '',
    tipe: '',
    status: 'aktif',
    target_harian_kg: '',
  });
  const [produksiForm, setProduksiForm] = useState({
    mesin_id: '',
    operator_id: '',
    tanggal: getToday(),
    shift: 'A',
    gulungan: '',
    berat_kg: '',
    panjang_km: '',
    catatan: '',
  });

  const [formMessage, setFormMessage] = useState({ type: '', text: '' });
  const [editingProduksiId, setEditingProduksiId] = useState(null);
  const [produksiEditForm, setProduksiEditForm] = useState({
    mesin_id: '',
    operator_id: '',
    tanggal: getToday(),
    shift: 'A',
    gulungan: '',
    berat_kg: '',
    panjang_km: '',
    catatan: '',
  });

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!currentUser && route !== 'login' && route !== 'register') {
      window.location.hash = '/login';
      return;
    }
    if (currentUser && (route === 'login' || route === 'register')) {
      window.location.hash = '/dashboard';
    }
  }, [currentUser, route]);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [usersRes, mesinRes, produksiRes] = await Promise.all([
        fetch(`${API_BASE}/api/users`),
        fetch(`${API_BASE}/api/mesin`),
        fetch(`${API_BASE}/api/produksi`),
      ]);

      if (!usersRes.ok || !mesinRes.ok || !produksiRes.ok) {
        throw new Error('Gagal mengambil data dari API.');
      }

      const [usersData, mesinData, produksiData] = await Promise.all([
        usersRes.json(),
        mesinRes.json(),
        produksiRes.json(),
      ]);

      setUsers(usersData);
      setMesin(mesinData);
      setProduksi(produksiData);
    } catch (err) {
      setError('API belum aktif atau koneksi database gagal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser && ['dashboard', 'input', 'produksi'].includes(route)) {
      fetchAll();
    }
  }, [currentUser, route, fetchAll]);

  const postJson = async (path, payload) => {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Gagal menyimpan data.');
    }

    return response.json();
  };

  const putJson = async (path, payload) => {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Gagal memperbarui data.');
    }

    return response.json();
  };

  const patchJson = async (path, payload) => {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Gagal memperbarui status.');
    }

    return response.json();
  };

  const deleteJson = async (path) => {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'DELETE',
    });

    if (!response.ok && response.status !== 204) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Gagal menghapus data.');
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthMessage({ type: '', text: '' });

    try {
      const data = await postJson('/api/auth/login', loginForm);
      setCurrentUser(data.user);
      saveUser(data.user);
      setLoginForm({ username: '', password: '' });
      window.location.hash = '/dashboard';
    } catch (err) {
      setAuthMessage({ type: 'error', text: err.message });
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthMessage({ type: '', text: '' });

    try {
      await postJson('/api/auth/register', registerForm);
      setRegisterForm({ nama: '', username: '', password: '', role: 'operator' });
      setAuthMessage({ type: 'success', text: 'Registrasi berhasil, silakan login.' });
      window.location.hash = '/login';
    } catch (err) {
      setAuthMessage({ type: 'error', text: err.message });
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveUser(null);
    window.location.hash = '/login';
  };
  const handleSubmitUser = async (event) => {
    event.preventDefault();
    setFormMessage({ type: '', text: '' });

    try {
      await postJson('/api/users', userForm);
      setUserForm({ nama: '', username: '', password: '', role: 'operator' });
      setFormMessage({ type: 'success', text: 'User berhasil ditambahkan.' });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const handleSubmitMesin = async (event) => {
    event.preventDefault();
    setFormMessage({ type: '', text: '' });

    try {
      await postJson('/api/mesin', {
        ...mesinForm,
        target_harian_kg: mesinForm.target_harian_kg || 0,
      });
      setMesinForm({
        kode_mesin: '',
        lokasi: '',
        tipe: '',
        status: 'aktif',
        target_harian_kg: '',
      });
      setFormMessage({ type: 'success', text: 'Mesin berhasil ditambahkan.' });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const handleSubmitProduksi = async (event) => {
    event.preventDefault();
    setFormMessage({ type: '', text: '' });

    try {
      await postJson('/api/produksi', {
        ...produksiForm,
        gulungan: produksiForm.gulungan || 0,
        berat_kg: produksiForm.berat_kg || 0,
        panjang_km: produksiForm.panjang_km || 0,
      });
      setProduksiForm((prev) => ({
        ...prev,
        mesin_id: '',
        operator_id: '',
        gulungan: '',
        berat_kg: '',
        panjang_km: '',
        catatan: '',
      }));
      setFormMessage({ type: 'success', text: 'Produksi berhasil dicatat.' });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const startEditProduksi = (row) => {
    setEditingProduksiId(row.id);
    setProduksiEditForm({
      mesin_id: row.mesin_id || '',
      operator_id: row.operator_id || '',
      tanggal: row.tanggal ? row.tanggal.slice(0, 10) : getToday(),
      shift: row.shift || 'A',
      gulungan: row.gulungan || '',
      berat_kg: row.berat_kg || '',
      panjang_km: row.panjang_km || '',
      catatan: row.catatan || '',
    });
  };

  const cancelEditProduksi = () => {
    setEditingProduksiId(null);
  };

  const handleUpdateProduksi = async (event) => {
    event.preventDefault();
    setFormMessage({ type: '', text: '' });

    try {
      await putJson(`/api/produksi/${editingProduksiId}`, {
        ...produksiEditForm,
        gulungan: produksiEditForm.gulungan || 0,
        berat_kg: produksiEditForm.berat_kg || 0,
        panjang_km: produksiEditForm.panjang_km || 0,
      });
      setEditingProduksiId(null);
      setFormMessage({ type: 'success', text: 'Data produksi diperbarui.' });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const handleDeleteProduksi = async (rowId) => {
    setFormMessage({ type: '', text: '' });
    const confirmed = window.confirm('Hapus data produksi ini?');
    if (!confirmed) return;

    try {
      await deleteJson(`/api/produksi/${rowId}`);
      setFormMessage({ type: 'success', text: 'Data produksi dihapus.' });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const handleToggleMesinStatus = async (item) => {
    const nextStatus = item.status === 'aktif' ? 'nonaktif' : 'aktif';
    try {
      await patchJson(`/api/mesin/${item.id}/status`, { status: nextStatus });
      await fetchAll();
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    }
  };

  const totalKg = useMemo(
    () => produksi.reduce((sum, row) => sum + Number(row.berat_kg || 0), 0),
    [produksi]
  );

  const totalTonLabel = totalKg
    ? totalKg >= 1000
      ? `${(totalKg / 1000).toFixed(1)} ton`
      : `${totalKg.toFixed(0)} kg`
    : '0 kg';

  const mesinAktifCount = mesin.filter((item) => item.status === 'aktif').length;

  const efisiensi = useMemo(() => {
    const targetTotal = mesin.reduce(
      (sum, item) => sum + Number(item.target_harian_kg || 0),
      0
    );
    if (!targetTotal) return null;
    return `${Math.min(100, (totalKg / targetTotal) * 100).toFixed(1)}%`;
  }, [mesin, totalKg]);

  const stats = [
    {
      label: 'Total produksi',
      value: totalTonLabel,
      note: produksi.length ? `${produksi.length} input produksi` : 'Belum ada data',
    },
    {
      label: 'Mesin aktif',
      value: `${mesinAktifCount}/${mesin.length || 0}`,
      note: mesinAktifCount ? 'Monitoring berjalan' : 'Belum ada mesin aktif',
    },
    {
      label: 'Efisiensi',
      value: efisiensi || 'N/A',
      note: efisiensi ? 'Berbasis target harian' : 'Target harian belum diisi',
    },
    {
      label: 'Operator',
      value: `${users.length}`,
      note: users.length ? 'Tim terdaftar' : 'Belum ada user',
    },
  ];

  const role = currentUser?.role;

  const header = currentUser ? (
    <header className="dashboard-header">
      <div className="brand">
        <span className="brand-mark" />
        Monitoring DTY
      </div>
      <nav className="nav-links">
        <a className={route === 'dashboard' ? 'active' : ''} href="#/dashboard">Overview</a>
        <a className={route === 'input' ? 'active' : ''} href="#/input">Input Data</a>
        <a className={route === 'produksi' ? 'active' : ''} href="#/produksi">Data Produksi</a>
      </nav>
      <div className="user-pill">
        <div>
          <strong>{currentUser?.nama}</strong>
          <span>{currentUser?.role}</span>
        </div>
        <button className="btn ghost" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  ) : null;

  if (route === 'login') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand">
            <span className="brand-mark" />
            Monitoring DTY
          </div>
          <h2>Login Operator</h2>
          <p>Masuk untuk mengelola data produksi harian.</p>
          <form onSubmit={handleLogin}>
            <label>
              Username
              <input
                type="text"
                value={loginForm.username}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, username: event.target.value }))
                }
                placeholder="Username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                }
                placeholder="Password"
                required
              />
            </label>
            {authMessage.text ? (
              <div className={`form-message ${authMessage.type}`}>
                {authMessage.text}
              </div>
            ) : null}
            <button className="btn primary" type="submit">Masuk</button>
          </form>
          <button className="link-btn" onClick={() => (window.location.hash = '/register')}>
            Belum punya akun? Daftar
          </button>
        </div>
      </div>
    );
  }

  if (route === 'register') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand">
            <span className="brand-mark" />
            Monitoring DTY
          </div>
          <h2>Registrasi User</h2>
          <p>Daftarkan operator agar bisa input produksi.</p>
          <form onSubmit={handleRegister}>
            <label>
              Nama Lengkap
              <input
                type="text"
                value={registerForm.nama}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, nama: event.target.value }))
                }
                placeholder="Nama lengkap"
                required
              />
            </label>
            <label>
              Username
              <input
                type="text"
                value={registerForm.username}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, username: event.target.value }))
                }
                placeholder="Username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, password: event.target.value }))
                }
                placeholder="Password"
                required
              />
            </label>
            <label>
              Role
              <select
                value={registerForm.role}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, role: event.target.value }))
                }
              >
                <option value="operator">Operator</option>
                <option value="supervisor">Supervisor</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            {authMessage.text ? (
              <div className={`form-message ${authMessage.type}`}>
                {authMessage.text}
              </div>
            ) : null}
            <button className="btn primary" type="submit">Daftar</button>
          </form>
          <button className="link-btn" onClick={() => (window.location.hash = '/login')}>
            Sudah punya akun? Login
          </button>
        </div>
      </div>
    );
  }

  if (!canView(role)) {
    return null;
  }

  return (
    <div className="dashboard-shell">
      {header}

      {route === 'dashboard' ? (
        <section className="hero page-hero">
          <div className="hero-content">
            <div className="hero-text">
              <p className="eyebrow">Team Putra Satria</p>
              <h1>Monitoring Produksi DTY Harian, Real-time, Terukur.</h1>
              <p className="lead">
                Sistem ini menampilkan produksi benang per mesin setiap hari.
                Operator dapat memasukkan data gulungan, berat, atau panjang
                benang, sementara supervisor memantau produktivitas dan efisiensi.
              </p>
              <div className="hero-actions">
                <button className="btn primary" onClick={() => (window.location.hash = '/input')}>
                  Mulai Input
                </button>
                <button className="btn light" onClick={() => (window.location.hash = '/produksi')}>
                  Lihat Rekap
                </button>
              </div>
              <div className="hero-meta">
                <div>
                  <span className="meta-label">Shift</span>
                  <span className="meta-value">A</span>
                </div>
                <div>
                  <span className="meta-label">Tanggal</span>
                  <span className="meta-value">{getToday()}</span>
                </div>
                <div>
                  <span className="meta-label">Role</span>
                  <span className="meta-value">{currentUser?.role || '-'}</span>
                  <span className="meta-sub">{currentUser?.nama || ''}</span>
                </div>
              </div>
            </div>

            <div className="hero-panel" style={{ animationDelay: '0.2s' }}>
              <div className="panel-card">
                <div className="panel-title">Ringkasan Hari Ini</div>
                <div className="stats-grid">
                  {stats.map((item) => (
                    <div className="stat-card" key={item.label}>
                      <div className="stat-value">{item.value}</div>
                      <div className="stat-label">{item.label}</div>
                      <div className="stat-note">{item.note}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="panel-card soft">
                <div className="panel-title">Aktivitas Terbaru</div>
                <ul className="activity-list">
                  {aktivitas.map((item) => (
                    <li key={item.waktu}>
                      <span className="activity-time">{item.waktu}</span>
                      <span className="activity-text">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="panel-card status-card">
                <div className="status-pill">
                  <span className={error ? 'dot danger' : loading ? 'dot warn' : 'dot ok'} />
                  {error ? 'API Offline' : loading ? 'Memuat data' : 'API Online'}
                </div>
                {error ? (
                  <p>{error} Pastikan backend berjalan di {API_BASE}.</p>
                ) : (
                  <p>Semua data tersinkron dengan database produksi.</p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {route === 'input' ? (
        <main className="page-section">
          <section className="section">
            <div className="section-head">
              <div>
                <p className="section-eyebrow">Input Data</p>
                <h2>Form Operator, Mesin, dan Produksi</h2>
              </div>
              <div className="status-chip">Terhubung ke API</div>
            </div>
            {!isInputAllowed(role) ? (
              <div className="panel-card error">
                Role {role} hanya boleh melihat data. Hubungi admin jika perlu akses input.
              </div>
            ) : null}
            <div className="form-grid">
              {isAdmin(role) ? (
                <form className="form-card" onSubmit={handleSubmitUser}>
                  <h3>Tambah User</h3>
                  <label>
                    Nama Lengkap
                    <input
                      type="text"
                      value={userForm.nama}
                      onChange={(event) =>
                        setUserForm((prev) => ({ ...prev, nama: event.target.value }))
                      }
                      placeholder="Nama operator"
                      required
                    />
                  </label>
                  <label>
                    Username
                    <input
                      type="text"
                      value={userForm.username}
                      onChange={(event) =>
                        setUserForm((prev) => ({ ...prev, username: event.target.value }))
                      }
                      placeholder="Username login"
                      required
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      value={userForm.password}
                      onChange={(event) =>
                        setUserForm((prev) => ({ ...prev, password: event.target.value }))
                      }
                      placeholder="Password"
                      required
                    />
                  </label>
                  <label>
                    Role
                    <select
                      value={userForm.role}
                      onChange={(event) =>
                        setUserForm((prev) => ({ ...prev, role: event.target.value }))
                      }
                    >
                      <option value="operator">Operator</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                  <div className="form-actions">
                    <button className="btn primary" type="submit">Simpan User</button>
                  </div>
                </form>
              ) : (
                <div className="form-card disabled">
                  <h3>Tambah User</h3>
                  <p>Hanya admin yang dapat menambah user.</p>
                </div>
              )}

              {isAdmin(role) ? (
                <form className="form-card" onSubmit={handleSubmitMesin}>
                  <h3>Tambah Mesin</h3>
                  <label>
                    Kode Mesin
                    <input
                      type="text"
                      value={mesinForm.kode_mesin}
                      onChange={(event) =>
                        setMesinForm((prev) => ({ ...prev, kode_mesin: event.target.value }))
                      }
                      placeholder="DTY-01"
                      required
                    />
                  </label>
                  <label>
                    Lokasi
                    <input
                      type="text"
                      value={mesinForm.lokasi}
                      onChange={(event) =>
                        setMesinForm((prev) => ({ ...prev, lokasi: event.target.value }))
                      }
                      placeholder="Line A"
                      required
                    />
                  </label>
                  <label>
                    Tipe Mesin
                    <input
                      type="text"
                      value={mesinForm.tipe}
                      onChange={(event) =>
                        setMesinForm((prev) => ({ ...prev, tipe: event.target.value }))
                      }
                      placeholder="Texturizing"
                      required
                    />
                  </label>
                  <label>
                    Status
                    <select
                      value={mesinForm.status}
                      onChange={(event) =>
                        setMesinForm((prev) => ({ ...prev, status: event.target.value }))
                      }
                    >
                      <option value="aktif">Aktif</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </label>
                  <label>
                    Target Harian (kg)
                    <input
                      type="number"
                      value={mesinForm.target_harian_kg}
                      onChange={(event) =>
                        setMesinForm((prev) => ({ ...prev, target_harian_kg: event.target.value }))
                      }
                      placeholder="500"
                    />
                  </label>
                  <div className="form-actions">
                    <button className="btn primary" type="submit">Simpan Mesin</button>
                  </div>
                </form>
              ) : (
                <div className="form-card disabled">
                  <h3>Tambah Mesin</h3>
                  <p>Hanya admin yang dapat menambah mesin.</p>
                </div>
              )}

              {isInputAllowed(role) ? (
                <form className="form-card" onSubmit={handleSubmitProduksi}>
                  <h3>Input Produksi</h3>
                  <label>
                    Mesin
                    <select
                      value={produksiForm.mesin_id}
                      onChange={(event) =>
                        setProduksiForm((prev) => ({ ...prev, mesin_id: event.target.value }))
                      }
                      required
                    >
                      <option value="">Pilih mesin</option>
                      {mesin.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.kode_mesin} - {item.lokasi}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Operator
                    <select
                      value={produksiForm.operator_id}
                      onChange={(event) =>
                        setProduksiForm((prev) => ({ ...prev, operator_id: event.target.value }))
                      }
                      required
                    >
                      <option value="">Pilih operator</option>
                      {users.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nama}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="form-row">
                    <label>
                      Tanggal
                      <input
                        type="date"
                        value={produksiForm.tanggal}
                        onChange={(event) =>
                          setProduksiForm((prev) => ({ ...prev, tanggal: event.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Shift
                      <select
                        value={produksiForm.shift}
                        onChange={(event) =>
                          setProduksiForm((prev) => ({ ...prev, shift: event.target.value }))
                        }
                      >
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                      </select>
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      Gulungan
                      <input
                        type="number"
                        value={produksiForm.gulungan}
                        onChange={(event) =>
                          setProduksiForm((prev) => ({ ...prev, gulungan: event.target.value }))
                        }
                        placeholder="120"
                      />
                    </label>
                    <label>
                      Berat (kg)
                      <input
                        type="number"
                        value={produksiForm.berat_kg}
                        onChange={(event) =>
                          setProduksiForm((prev) => ({ ...prev, berat_kg: event.target.value }))
                        }
                        placeholder="850"
                      />
                    </label>
                  </div>
                  <label>
                    Panjang (km)
                    <input
                      type="number"
                      value={produksiForm.panjang_km}
                      onChange={(event) =>
                        setProduksiForm((prev) => ({ ...prev, panjang_km: event.target.value }))
                      }
                      placeholder="2.4"
                    />
                  </label>
                  <label>
                    Catatan
                    <textarea
                      value={produksiForm.catatan}
                      onChange={(event) =>
                        setProduksiForm((prev) => ({ ...prev, catatan: event.target.value }))
                      }
                      placeholder="Catatan produksi"
                    />
                  </label>
                  <div className="form-actions">
                    <button className="btn primary" type="submit">Simpan Produksi</button>
                  </div>
                </form>
              ) : (
                <div className="form-card disabled">
                  <h3>Input Produksi</h3>
                  <p>Role {role} hanya bisa melihat data.</p>
                </div>
              )}
            </div>
            {formMessage.text ? (
              <div className={`form-message ${formMessage.type}`}>
                {formMessage.text}
              </div>
            ) : null}
          </section>
        </main>
      ) : null}

      {route === 'produksi' ? (
        <main className="page-section">
          <section className="section">
            <div className="section-head">
              <div>
                <p className="section-eyebrow">Produksi Harian</p>
                <h2>Rekap Output Mesin</h2>
              </div>
            </div>
            <div className="table-card">
              <table>
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Mesin</th>
                    <th>Shift</th>
                    <th>Gulungan</th>
                    <th>Berat</th>
                    <th>Panjang</th>
                    <th>Operator</th>
                    {isAdmin(role) ? <th>Aksi</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={isAdmin(role) ? 8 : 7} className="table-empty">
                        Memuat data produksi...
                      </td>
                    </tr>
                  ) : produksi.length ? (
                    produksi.map((row) => (
                      <tr key={row.id}>
                        {editingProduksiId === row.id ? (
                          <>
                            <td>
                              <input
                                className="table-input"
                                type="date"
                                value={produksiEditForm.tanggal}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    tanggal: event.target.value,
                                  }))
                                }
                                required
                              />
                            </td>
                            <td>
                              <select
                                className="table-input"
                                value={produksiEditForm.mesin_id}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    mesin_id: event.target.value,
                                  }))
                                }
                                required
                              >
                                <option value="">Pilih mesin</option>
                                {mesin.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.kode_mesin} - {item.lokasi}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <select
                                className="table-input"
                                value={produksiEditForm.shift}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    shift: event.target.value,
                                  }))
                                }
                              >
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                              </select>
                            </td>
                            <td>
                              <input
                                className="table-input"
                                type="number"
                                value={produksiEditForm.gulungan}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    gulungan: event.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <input
                                className="table-input"
                                type="number"
                                value={produksiEditForm.berat_kg}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    berat_kg: event.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <input
                                className="table-input"
                                type="number"
                                value={produksiEditForm.panjang_km}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    panjang_km: event.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <select
                                className="table-input"
                                value={produksiEditForm.operator_id}
                                onChange={(event) =>
                                  setProduksiEditForm((prev) => ({
                                    ...prev,
                                    operator_id: event.target.value,
                                  }))
                                }
                                required
                              >
                                <option value="">Pilih operator</option>
                                {users.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.nama}
                                  </option>
                                ))}
                              </select>
                            </td>
                            {isAdmin(role) ? (
                              <td>
                                <div className="table-actions">
                                  <button
                                    className="btn primary small"
                                    type="button"
                                    onClick={handleUpdateProduksi}
                                  >
                                    Simpan
                                  </button>
                                  <button
                                    className="btn light small"
                                    type="button"
                                    onClick={cancelEditProduksi}
                                  >
                                    Batal
                                  </button>
                                </div>
                              </td>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <td>{row.tanggal}</td>
                            <td>{row.kode_mesin}</td>
                            <td>{row.shift}</td>
                            <td>{row.gulungan}</td>
                            <td>{row.berat_kg} kg</td>
                            <td>{row.panjang_km} km</td>
                            <td>{row.operator}</td>
                            {isAdmin(role) ? (
                              <td>
                                <div className="table-actions">
                                  <button
                                    className="btn light small"
                                    type="button"
                                    onClick={() => startEditProduksi(row)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    className="btn danger small"
                                    type="button"
                                    onClick={() => handleDeleteProduksi(row.id)}
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </td>
                            ) : null}
                          </>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={isAdmin(role) ? 8 : 7} className="table-empty">
                        Belum ada data produksi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="section-head spaced">
              <div>
                <p className="section-eyebrow">Kondisi Mesin</p>
                <h2>Mesin DTY Aktif</h2>
              </div>
              <div className="legend">
                <span className="badge aktif">Aktif</span>
                <span className="badge maintenance">Maintenance</span>
                <span className="badge nonaktif">Nonaktif</span>
              </div>
            </div>
            <div className="card-grid">
              {loading ? (
                <div className="empty-state">Memuat data mesin...</div>
              ) : mesin.length ? (
                mesin.map((item) => (
                  <div className="machine-card" key={item.id}>
                    <div className="machine-top">
                      <div>
                        <div className="machine-code">{item.kode_mesin}</div>
                        <div className={`badge ${getStatusClass(item.status)}`}>
                          {item.status}
                        </div>
                      </div>
                      <div className="machine-output">
                        {item.target_harian_kg ? `${item.target_harian_kg} kg` : '0 kg'}
                      </div>
                    </div>
                    <div className="machine-meta">
                      <span>Lokasi</span>
                      <strong>{item.lokasi}</strong>
                    </div>
                    <div className="machine-meta">
                      <span>Tipe</span>
                      <strong>{item.tipe}</strong>
                    </div>
                    {isAdmin(role) ? (
                      <div className="machine-actions">
                        <button
                          className={`btn ${item.status === 'aktif' ? 'danger' : 'dark'} small`}
                          type="button"
                          onClick={() => handleToggleMesinStatus(item)}
                        >
                          {item.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="empty-state">Belum ada data mesin.</div>
              )}
            </div>
          </section>
        </main>
      ) : null}

      {route === 'dashboard' ? (
        <main className="page-section">
          <section className="section split">
            <div>
              <p className="section-eyebrow">Tujuan Sistem</p>
              <h2>Mencatat dan menganalisis produksi tiap mesin teksturisasi.</h2>
              <p className="body-text">
                Dengan alur input terstruktur, setiap operator dan supervisor bisa
                memantau performa harian, mengecek produktivitas, dan menyiapkan
                laporan evaluasi manajemen dengan cepat.
              </p>
            </div>
            <div className="feature-card">
              <div className="panel-title">Fitur Utama</div>
              <ul className="feature-list">
                {fiturUtama.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        </main>
      ) : null}

      <footer className="footer">
        <div>Build untuk studi kasus produksi benang DTY</div>
      </footer>
    </div>
  );
}

export default App;
