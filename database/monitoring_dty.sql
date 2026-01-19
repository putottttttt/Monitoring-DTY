-- Database: monitoring_dty
-- Skema studi kasus monitoring produksi benang DTY

CREATE DATABASE IF NOT EXISTS monitoring_dty;
USE monitoring_dty;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('operator', 'supervisor', 'admin') NOT NULL DEFAULT 'operator',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE mesin_dty (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_mesin VARCHAR(30) NOT NULL UNIQUE,
  lokasi VARCHAR(100) NOT NULL,
  tipe VARCHAR(50) NOT NULL,
  status ENUM('aktif', 'maintenance', 'nonaktif') NOT NULL DEFAULT 'aktif',
  target_harian_kg DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE produksi_harian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  mesin_id INT NOT NULL,
  operator_id INT NOT NULL,
  tanggal DATE NOT NULL,
  shift ENUM('A', 'B', 'C') NOT NULL,
  gulungan INT NOT NULL DEFAULT 0,
  berat_kg DECIMAL(10, 2) NOT NULL DEFAULT 0,
  panjang_km DECIMAL(10, 2) NOT NULL DEFAULT 0,
  catatan VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_produksi_mesin FOREIGN KEY (mesin_id) REFERENCES mesin_dty (id),
  CONSTRAINT fk_produksi_operator FOREIGN KEY (operator_id) REFERENCES users (id),
  CONSTRAINT uq_produksi_shift UNIQUE (mesin_id, tanggal, shift)
) ENGINE=InnoDB;
