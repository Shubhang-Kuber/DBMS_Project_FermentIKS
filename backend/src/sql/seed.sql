-- Demo data (15 rows per main table). __PASSWORD_HASH__ is replaced by scripts/run-sql.js
-- with a bcrypt hash of "password123". Explicit IDs + INSERT IGNORE keep it re-runnable.
-- NOTE: Audit_Log rows 1-13 are inserted BEFORE the Safety_Audit rows so that the rows the
-- trigger writes get fresh auto-increment IDs afterwards.
USE fermentiks;

-- ---------------------------------------------------------------- Lab (15)
INSERT IGNORE INTO Lab (lab_id, lab_name, email, password_hash, access_level) VALUES
  (1,  'FermentIKS Admin Office',                    'admin@fermentiks.test',    '__PASSWORD_HASH__', 'admin'),
  (2,  'Northeast Biotech Research Lab',             'verified@fermentiks.test', '__PASSWORD_HASH__', 'verified'),
  (3,  'Community Food Lab',                         'viewer@fermentiks.test',   '__PASSWORD_HASH__', 'viewer'),
  (4,  'Himalayan Fermentation Research Centre',     'himalayan@fermentiks.test','__PASSWORD_HASH__', 'verified'),
  (5,  'Deccan Food Microbiology Lab',               'deccan@fermentiks.test',   '__PASSWORD_HASH__', 'verified'),
  (6,  'Gujarat Applied Biotechnology Lab',          'gujarat@fermentiks.test',  '__PASSWORD_HASH__', 'verified'),
  (7,  'Kerala Traditional Foods Research Unit',     'kerala@fermentiks.test',   '__PASSWORD_HASH__', 'verified'),
  (8,  'Student Food Science Collective',            'students@fermentiks.test', '__PASSWORD_HASH__', 'viewer'),
  (9,  'National Fermented Foods Data Cell',         'datacell@fermentiks.test', '__PASSWORD_HASH__', 'admin'),
  (10, 'Odisha Tribal Foods Biotech Lab',            'odisha@fermentiks.test',   '__PASSWORD_HASH__', 'verified'),
  (11, 'Jammu Dairy Microbiology Lab',               'jammu@fermentiks.test',    '__PASSWORD_HASH__', 'verified'),
  (12, 'Meghalaya Soy Fermentation Lab',             'meghalaya@fermentiks.test','__PASSWORD_HASH__', 'verified'),
  (13, 'Indian Food Safety Audit Council',           'safety@fermentiks.test',   '__PASSWORD_HASH__', 'admin'),
  (14, 'Public Health Nutrition Observers',          'observers@fermentiks.test','__PASSWORD_HASH__', 'viewer'),
  (15, 'Punjab Cereal and Pulse Biotech Lab',        'punjab@fermentiks.test',   '__PASSWORD_HASH__', 'verified');

-- ---------------------------------------------------------------- Food_Product (15)
INSERT IGNORE INTO Food_Product (product_id, product_name, region, primary_ingredient) VALUES
  (1,  'Kanjika',       'Punjab / Uttar Pradesh',  'Black carrot'),
  (2,  'Akhuni',        'Nagaland',                'Soybean'),
  (3,  'Gundruk',       'Sikkim',                  'Mustard greens'),
  (4,  'Handia',        'Jharkhand / Odisha',      'Rice'),
  (5,  'Hawaijar',      'Manipur',                 'Soybean'),
  (6,  'Kinema',        'Sikkim / Darjeeling',     'Soybean'),
  (7,  'Bhaati Jaanr',  'Sikkim',                  'Rice'),
  (8,  'Idli batter',   'Tamil Nadu',              'Rice and urad dal'),
  (9,  'Dosa batter',   'Karnataka',               'Rice and urad dal'),
  (10, 'Dhokla batter', 'Gujarat',                 'Gram flour (besan)'),
  (11, 'Appam batter',  'Kerala',                  'Rice and coconut'),
  (12, 'Kalari',        'Jammu',                   'Milk'),
  (13, 'Chhurpi',       'Sikkim / Darjeeling',     'Milk'),
  (14, 'Tungrymbai',    'Meghalaya',               'Soybean'),
  (15, 'Sinki',         'Sikkim',                  'Radish');

-- ---------------------------------------------------------------- Microbial_Strain (15)
-- Strains 1-7 and 12-15 are GI-protected (managed by verified/admin labs);
-- strains 8-11 (everyday batters) are not.
INSERT IGNORE INTO Microbial_Strain
  (strain_id, species_name, ideal_pH, optimal_temp_c, is_gi_protected, managing_lab_id) VALUES
  (1,  'Lactiplantibacillus plantarum', 4.0, 30.0, TRUE,  15),
  (2,  'Bacillus subtilis',             7.5, 40.0, TRUE,  2),
  (3,  'Pediococcus pentosaceus',       3.8, 28.0, TRUE,  4),
  (4,  'Saccharomyces cerevisiae',      4.5, 30.0, TRUE,  10),
  (5,  'Bacillus licheniformis',        7.2, 38.0, TRUE,  2),
  (6,  'Enterococcus faecium',          6.8, 37.0, TRUE,  4),
  (7,  'Rhizopus oryzae',               5.0, 30.0, TRUE,  4),
  (8,  'Leuconostoc mesenteroides',     4.5, 30.0, FALSE, 5),
  (9,  'Limosilactobacillus fermentum', 4.5, 32.0, FALSE, 5),
  (10, 'Weissella confusa',             4.6, 32.0, FALSE, 6),
  (11, 'Pichia kudriavzevii',           4.8, 30.0, FALSE, 7),
  (12, 'Lactococcus lactis',            4.6, 30.0, TRUE,  11),
  (13, 'Lactobacillus delbrueckii',     4.4, 37.0, TRUE,  4),
  (14, 'Bacillus amyloliquefaciens',    7.4, 38.0, TRUE,  12),
  (15, 'Levilactobacillus brevis',      3.7, 28.0, TRUE,  4);

-- ---------------------------------------------------------------- Strain_Region_Tag (17)
INSERT IGNORE INTO Strain_Region_Tag (strain_id, region_tag) VALUES
  (1,  'Punjab'),            (1,  'Uttar Pradesh'),
  (2,  'Nagaland'),          (2,  'Arunachal Pradesh'),
  (3,  'Sikkim'),            (3,  'Darjeeling'),
  (4,  'Jharkhand'),         (4,  'Odisha'),
  (5,  'Manipur'),
  (6,  'Sikkim'),            (6,  'Darjeeling'),
  (7,  'Sikkim'),
  (12, 'Jammu'),
  (13, 'Sikkim'),            (13, 'Darjeeling'),
  (14, 'Meghalaya'),
  (15, 'Sikkim');

-- ---------------------------------------------------------------- Fermentation_Batch (15)
-- Status 'isolated' is NOT hardcoded: the audit inserts below flip batches 6 and 12 via trigger.
INSERT IGNORE INTO Fermentation_Batch
  (batch_id, product_id, strain_id, start_date, duration_hours, status) VALUES
  (1,  1,  1,  '2026-11-26', 96,  'fermenting'),
  (2,  2,  2,  '2026-11-24', 96,  'fermenting'),
  (3,  3,  3,  '2026-11-18', 168, 'fermenting'),
  (4,  4,  4,  '2026-11-05', 72,  'completed'),
  (5,  5,  5,  '2026-11-27', 72,  'fermenting'),
  (6,  6,  6,  '2026-11-25', 72,  'fermenting'),
  (7,  7,  7,  '2026-11-20', 120, 'fermenting'),
  (8,  8,  8,  '2026-11-08', 12,  'completed'),
  (9,  9,  9,  '2026-11-29', 14,  'fermenting'),
  (10, 10, 10, '2026-11-10', 8,   'completed'),
  (11, 11, 11, '2026-11-29', 10,  'fermenting'),
  (12, 12, 12, '2026-11-22', 48,  'fermenting'),
  (13, 13, 13, '2026-11-15', 336, 'fermenting'),
  (14, 14, 14, '2026-11-26', 96,  'fermenting'),
  (15, 15, 15, '2026-11-12', 480, 'fermenting');

-- ---------------------------------------------------------------- Sensor_Reading (38)
-- Values typed in by technicians (demo data); pH trends toward each strain's ideal_pH.
INSERT IGNORE INTO Sensor_Reading (batch_id, reading_id, reading_time, ph_value, temperature_c) VALUES
  (1,  1, '2026-11-26 18:00:00', 6.1, 29.0), (1,  2, '2026-11-27 20:00:00', 5.0, 30.0), (1,  3, '2026-11-29 09:00:00', 4.3, 30.0),
  (2,  1, '2026-11-24 20:00:00', 6.6, 38.5), (2,  2, '2026-11-26 08:00:00', 7.1, 40.0), (2,  3, '2026-11-28 08:00:00', 7.6, 40.0),
  (3,  1, '2026-11-18 20:00:00', 6.4, 26.5), (3,  2, '2026-11-22 10:00:00', 4.8, 28.0), (3,  3, '2026-11-27 10:00:00', 3.9, 28.0),
  (4,  1, '2026-11-05 18:00:00', 6.2, 29.5), (4,  2, '2026-11-07 09:00:00', 4.9, 30.0), (4,  3, '2026-11-08 12:00:00', 4.5, 30.0),
  (5,  1, '2026-11-27 20:00:00', 6.5, 36.0), (5,  2, '2026-11-29 08:00:00', 7.1, 38.0),
  (6,  1, '2026-11-25 20:00:00', 6.2, 35.0), (6,  2, '2026-11-27 08:00:00', 6.9, 37.0),
  (7,  1, '2026-11-20 20:00:00', 6.4, 28.0), (7,  2, '2026-11-24 10:00:00', 5.6, 29.5), (7,  3, '2026-11-28 10:00:00', 5.1, 30.0),
  (8,  1, '2026-11-08 20:00:00', 6.3, 29.0), (8,  2, '2026-11-09 08:00:00', 4.6, 30.5),
  (9,  1, '2026-11-29 14:00:00', 6.2, 31.0), (9,  2, '2026-11-29 23:00:00', 4.7, 32.0),
  (10, 1, '2026-11-10 20:00:00', 6.0, 31.0), (10, 2, '2026-11-11 04:00:00', 4.7, 32.0),
  (11, 1, '2026-11-29 14:00:00', 6.0, 29.0), (11, 2, '2026-11-29 23:00:00', 5.0, 30.0),
  (12, 1, '2026-11-22 18:00:00', 6.5, 29.0), (12, 2, '2026-11-24 08:00:00', 4.9, 30.0), (12, 3, '2026-11-26 08:00:00', 4.6, 30.0),
  (13, 1, '2026-11-15 20:00:00', 6.3, 36.0), (13, 2, '2026-11-22 10:00:00', 5.0, 37.0), (13, 3, '2026-11-28 10:00:00', 4.5, 37.0),
  (14, 1, '2026-11-26 20:00:00', 6.6, 36.5), (14, 2, '2026-11-28 10:00:00', 7.3, 38.0),
  (15, 1, '2026-11-12 20:00:00', 6.2, 27.0), (15, 2, '2026-11-20 10:00:00', 4.4, 28.0), (15, 3, '2026-11-29 10:00:00', 3.8, 28.0);

-- Batch cache = latest reading of each batch
UPDATE Fermentation_Batch SET last_ph = 4.3, last_temp_c = 30.0, last_reading_time = '2026-11-29 09:00:00' WHERE batch_id = 1;
UPDATE Fermentation_Batch SET last_ph = 7.6, last_temp_c = 40.0, last_reading_time = '2026-11-28 08:00:00' WHERE batch_id = 2;
UPDATE Fermentation_Batch SET last_ph = 3.9, last_temp_c = 28.0, last_reading_time = '2026-11-27 10:00:00' WHERE batch_id = 3;
UPDATE Fermentation_Batch SET last_ph = 4.5, last_temp_c = 30.0, last_reading_time = '2026-11-08 12:00:00' WHERE batch_id = 4;
UPDATE Fermentation_Batch SET last_ph = 7.1, last_temp_c = 38.0, last_reading_time = '2026-11-29 08:00:00' WHERE batch_id = 5;
UPDATE Fermentation_Batch SET last_ph = 6.9, last_temp_c = 37.0, last_reading_time = '2026-11-27 08:00:00' WHERE batch_id = 6;
UPDATE Fermentation_Batch SET last_ph = 5.1, last_temp_c = 30.0, last_reading_time = '2026-11-28 10:00:00' WHERE batch_id = 7;
UPDATE Fermentation_Batch SET last_ph = 4.6, last_temp_c = 30.5, last_reading_time = '2026-11-09 08:00:00' WHERE batch_id = 8;
UPDATE Fermentation_Batch SET last_ph = 4.7, last_temp_c = 32.0, last_reading_time = '2026-11-29 23:00:00' WHERE batch_id = 9;
UPDATE Fermentation_Batch SET last_ph = 4.7, last_temp_c = 32.0, last_reading_time = '2026-11-11 04:00:00' WHERE batch_id = 10;
UPDATE Fermentation_Batch SET last_ph = 5.0, last_temp_c = 30.0, last_reading_time = '2026-11-29 23:00:00' WHERE batch_id = 11;
UPDATE Fermentation_Batch SET last_ph = 4.6, last_temp_c = 30.0, last_reading_time = '2026-11-26 08:00:00' WHERE batch_id = 12;
UPDATE Fermentation_Batch SET last_ph = 4.5, last_temp_c = 37.0, last_reading_time = '2026-11-28 10:00:00' WHERE batch_id = 13;
UPDATE Fermentation_Batch SET last_ph = 7.3, last_temp_c = 38.0, last_reading_time = '2026-11-28 10:00:00' WHERE batch_id = 14;
UPDATE Fermentation_Batch SET last_ph = 3.8, last_temp_c = 28.0, last_reading_time = '2026-11-29 10:00:00' WHERE batch_id = 15;

-- ---------------------------------------------------------------- Safety_Config
INSERT IGNORE INTO Safety_Config (config_key, config_value) VALUES
  ('pathogen_threshold',      1000),
  ('max_safe_duration_hours', 720),
  ('min_acceptable_ph',       3),
  ('max_acceptable_ph',       9),
  ('max_acceptable_temp_c',   45);

-- ---------------------------------------------------------------- Audit_Log
-- Rows 1-13 are MANUALLY SEEDED for demo completeness (simulated earlier strain corrections,
-- same wording as trg_strain_audit). The trigger adds 2 more when the audits below run.
INSERT IGNORE INTO Audit_Log (log_id, lab_id, table_name, action, changed_at) VALUES
  (1,  2,  'Microbial_Strain', 'UPDATE strain 2: species_name [Bacillus subtilis -> Bacillus subtilis], ideal_pH [7.0 -> 7.5], optimal_temp_c [38.0 -> 40.0]', '2026-11-01 10:15:00'),
  (2,  4,  'Microbial_Strain', 'UPDATE strain 3: species_name [Pediococcus acidilactici -> Pediococcus pentosaceus], ideal_pH [3.8 -> 3.8], optimal_temp_c [28.0 -> 28.0]', '2026-11-02 11:40:00'),
  (3,  15, 'Microbial_Strain', 'UPDATE strain 1: species_name [Lactobacillus plantarum -> Lactiplantibacillus plantarum], ideal_pH [4.2 -> 4.0], optimal_temp_c [30.0 -> 30.0]', '2026-11-02 15:05:00'),
  (4,  10, 'Microbial_Strain', 'UPDATE strain 4: species_name [Saccharomyces cerevisiae -> Saccharomyces cerevisiae], ideal_pH [4.8 -> 4.5], optimal_temp_c [32.0 -> 30.0]', '2026-11-03 09:20:00'),
  (5,  2,  'Microbial_Strain', 'UPDATE strain 5: species_name [Bacillus subtilis -> Bacillus licheniformis], ideal_pH [7.0 -> 7.2], optimal_temp_c [37.0 -> 38.0]', '2026-11-03 14:30:00'),
  (6,  4,  'Microbial_Strain', 'UPDATE strain 6: species_name [Enterococcus faecalis -> Enterococcus faecium], ideal_pH [6.8 -> 6.8], optimal_temp_c [37.0 -> 37.0]', '2026-11-04 10:00:00'),
  (7,  4,  'Microbial_Strain', 'UPDATE strain 7: species_name [Rhizopus oryzae -> Rhizopus oryzae], ideal_pH [5.5 -> 5.0], optimal_temp_c [28.0 -> 30.0]', '2026-11-04 16:45:00'),
  (8,  5,  'Microbial_Strain', 'UPDATE strain 8: species_name [Leuconostoc mesenteroides -> Leuconostoc mesenteroides], ideal_pH [4.8 -> 4.5], optimal_temp_c [28.0 -> 30.0]', '2026-11-05 09:10:00'),
  (9,  5,  'Microbial_Strain', 'UPDATE strain 9: species_name [Lactobacillus fermentum -> Limosilactobacillus fermentum], ideal_pH [4.6 -> 4.5], optimal_temp_c [30.0 -> 32.0]', '2026-11-05 13:25:00'),
  (10, 11, 'Microbial_Strain', 'UPDATE strain 12: species_name [Lactococcus lactis -> Lactococcus lactis], ideal_pH [4.9 -> 4.6], optimal_temp_c [32.0 -> 30.0]', '2026-11-06 11:00:00'),
  (11, 12, 'Microbial_Strain', 'UPDATE strain 14: species_name [Bacillus subtilis -> Bacillus amyloliquefaciens], ideal_pH [7.2 -> 7.4], optimal_temp_c [37.0 -> 38.0]', '2026-11-06 15:50:00'),
  (12, 4,  'Microbial_Strain', 'UPDATE strain 15: species_name [Lactobacillus brevis -> Levilactobacillus brevis], ideal_pH [3.9 -> 3.7], optimal_temp_c [30.0 -> 28.0]', '2026-11-07 10:35:00'),
  (13, 4,  'Microbial_Strain', 'UPDATE strain 13: species_name [Lactobacillus delbrueckii -> Lactobacillus delbrueckii], ideal_pH [4.6 -> 4.4], optimal_temp_c [40.0 -> 37.0]', '2026-11-07 14:15:00');

-- ---------------------------------------------------------------- Safety_Audit (15)
-- Only audits 6 (batch 6, 2450) and 12 (batch 12, 1800) exceed the 1000 threshold, so
-- trg_safety_isolation isolates exactly batches 6 and 12 and logs two Audit_Log rows.
INSERT IGNORE INTO Safety_Audit (audit_id, batch_id, lab_id, pathogen_count, audit_date) VALUES
  (1,  1,  13, 120,  '2026-11-28 10:00:00'),
  (2,  2,  2,  340,  '2026-11-27 11:30:00'),
  (3,  3,  4,  45,   '2026-11-24 09:45:00'),
  (4,  4,  10, 60,   '2026-11-08 14:00:00'),
  (5,  5,  9,  410,  '2026-11-29 12:15:00'),
  (6,  6,  13, 2450, '2026-11-28 16:20:00'),
  (7,  7,  4,  90,   '2026-11-26 10:30:00'),
  (8,  8,  5,  15,   '2026-11-09 09:00:00'),
  (9,  9,  13, 230,  '2026-11-29 22:30:00'),
  (10, 10, 6,  30,   '2026-11-11 05:00:00'),
  (11, 11, 7,  180,  '2026-11-29 22:45:00'),
  (12, 12, 11, 1800, '2026-11-26 09:30:00'),
  (13, 13, 13, 75,   '2026-11-25 13:00:00'),
  (14, 14, 12, 560,  '2026-11-28 11:00:00'),
  (15, 15, 9,  25,   '2026-11-29 11:00:00');
