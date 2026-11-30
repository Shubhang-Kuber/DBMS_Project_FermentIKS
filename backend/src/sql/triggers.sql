-- DELIMITER lines are handled by scripts/run-sql.js (and by the mysql client).
USE fermentiks;

DROP TRIGGER IF EXISTS trg_safety_isolation;
DROP TRIGGER IF EXISTS trg_strain_audit;

DELIMITER $$

-- Automatic safety isolation when an audit's pathogen count exceeds the configured threshold
CREATE TRIGGER trg_safety_isolation
AFTER INSERT ON Safety_Audit
FOR EACH ROW
BEGIN
  DECLARE v_threshold INT;

  SELECT config_value INTO v_threshold
    FROM Safety_Config
   WHERE config_key = 'pathogen_threshold';

  IF v_threshold IS NOT NULL AND NEW.pathogen_count > v_threshold THEN
    UPDATE Fermentation_Batch
       SET status = 'isolated'
     WHERE batch_id = NEW.batch_id;

    INSERT INTO Audit_Log (lab_id, table_name, action)
    VALUES (
      NEW.lab_id,
      'Fermentation_Batch',
      CONCAT('AUTOMATIC SAFETY ISOLATION: batch ', NEW.batch_id,
             ' isolated (pathogen_count ', NEW.pathogen_count,
             ' > threshold ', v_threshold, ', audit_id ', NEW.audit_id, ')')
    );
  END IF;
END$$

-- Records who changed a strain and what changed. The app runs
-- SET @current_lab_id = ? on the same connection right before the UPDATE.
CREATE TRIGGER trg_strain_audit
AFTER UPDATE ON Microbial_Strain
FOR EACH ROW
BEGIN
  INSERT INTO Audit_Log (lab_id, table_name, action)
  VALUES (
    @current_lab_id,
    'Microbial_Strain',
    CONCAT('UPDATE strain ', NEW.strain_id,
           ': species_name [', IFNULL(OLD.species_name, 'NULL'), ' -> ', IFNULL(NEW.species_name, 'NULL'), ']',
           ', ideal_pH [', IFNULL(OLD.ideal_pH, 'NULL'), ' -> ', IFNULL(NEW.ideal_pH, 'NULL'), ']',
           ', optimal_temp_c [', IFNULL(OLD.optimal_temp_c, 'NULL'), ' -> ', IFNULL(NEW.optimal_temp_c, 'NULL'), ']')
  );
END$$

DELIMITER ;
