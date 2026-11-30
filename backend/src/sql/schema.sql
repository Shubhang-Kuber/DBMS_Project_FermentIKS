-- FermentIKS schema (3NF). Pure software project: readings are typed in by lab staff or seeded.
CREATE DATABASE IF NOT EXISTS fermentiks;
USE fermentiks;

CREATE TABLE IF NOT EXISTS Lab (
  lab_id        INT AUTO_INCREMENT PRIMARY KEY,
  lab_name      VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  access_level  ENUM('viewer','verified','admin') NOT NULL DEFAULT 'viewer',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Food_Product (
  product_id         INT AUTO_INCREMENT PRIMARY KEY,
  product_name       VARCHAR(100) NOT NULL,
  region             VARCHAR(100),
  primary_ingredient VARCHAR(100)
);

-- MANAGES: Lab (1) --- Strain (N)
CREATE TABLE IF NOT EXISTS Microbial_Strain (
  strain_id        INT AUTO_INCREMENT PRIMARY KEY,
  species_name     VARCHAR(150) NOT NULL,
  ideal_pH         DECIMAL(3,1),
  optimal_temp_c   DECIMAL(4,1),
  is_gi_protected  BOOLEAN NOT NULL DEFAULT FALSE,
  managing_lab_id  INT NULL,
  CONSTRAINT fk_strain_lab FOREIGN KEY (managing_lab_id)
    REFERENCES Lab(lab_id) ON DELETE SET NULL
);

-- Normalizes the multivalued gi_region_tags attribute
CREATE TABLE IF NOT EXISTS Strain_Region_Tag (
  strain_id  INT NOT NULL,
  region_tag VARCHAR(100) NOT NULL,
  PRIMARY KEY (strain_id, region_tag),
  CONSTRAINT fk_tag_strain FOREIGN KEY (strain_id)
    REFERENCES Microbial_Strain(strain_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Fermentation_Batch (
  batch_id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id        INT NOT NULL,
  strain_id         INT NOT NULL,
  start_date        DATE,
  duration_hours    INT,
  status            ENUM('fermenting','completed','isolated') NOT NULL DEFAULT 'fermenting',
  last_ph           DECIMAL(3,1) NULL,
  last_temp_c       DECIMAL(4,1) NULL,
  last_reading_time DATETIME NULL,
  CONSTRAINT fk_batch_product FOREIGN KEY (product_id)
    REFERENCES Food_Product(product_id) ON DELETE RESTRICT,
  CONSTRAINT fk_batch_strain FOREIGN KEY (strain_id)
    REFERENCES Microbial_Strain(strain_id) ON DELETE RESTRICT
);

-- WEAK ENTITY: reading_id is only unique within a batch
CREATE TABLE IF NOT EXISTS Sensor_Reading (
  batch_id      INT NOT NULL,
  reading_id    INT NOT NULL,
  reading_time  DATETIME,
  ph_value      DECIMAL(3,1),
  temperature_c DECIMAL(4,1),
  PRIMARY KEY (batch_id, reading_id),
  CONSTRAINT fk_reading_batch FOREIGN KEY (batch_id)
    REFERENCES Fermentation_Batch(batch_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Safety_Audit (
  audit_id       INT AUTO_INCREMENT PRIMARY KEY,
  batch_id       INT NOT NULL,
  lab_id         INT NOT NULL,
  pathogen_count INT,
  audit_date     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_batch FOREIGN KEY (batch_id)
    REFERENCES Fermentation_Batch(batch_id) ON DELETE CASCADE,
  CONSTRAINT fk_audit_lab FOREIGN KEY (lab_id)
    REFERENCES Lab(lab_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS Audit_Log (
  log_id     INT AUTO_INCREMENT PRIMARY KEY,
  lab_id     INT NULL,
  table_name VARCHAR(60),
  action     VARCHAR(255),
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_lab FOREIGN KEY (lab_id)
    REFERENCES Lab(lab_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS Safety_Config (
  config_key   VARCHAR(60) PRIMARY KEY,
  config_value INT
);

INSERT IGNORE INTO Safety_Config (config_key, config_value) VALUES ('pathogen_threshold', 1000);
