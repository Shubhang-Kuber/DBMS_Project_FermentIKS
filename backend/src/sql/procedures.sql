USE fermentiks;

DROP PROCEDURE IF EXISTS recommend_termination;

DELIMITER $$

CREATE PROCEDURE recommend_termination(IN p_batch_id INT)
BEGIN
  DECLARE v_ideal_ph     DECIMAL(3,1);
  DECLARE v_ideal_temp   DECIMAL(4,1);
  DECLARE v_last_ph      DECIMAL(3,1);
  DECLARE v_last_temp    DECIMAL(4,1);
  DECLARE v_start        DATE;
  DECLARE v_duration     INT;
  DECLARE v_elapsed      INT;
  DECLARE v_remaining    INT;
  DECLARE v_recommend    VARCHAR(255);
  DECLARE v_found        INT DEFAULT 0;

  SELECT 1, s.ideal_pH, s.optimal_temp_c, b.last_ph, b.last_temp_c, b.start_date, b.duration_hours
    INTO v_found, v_ideal_ph, v_ideal_temp, v_last_ph, v_last_temp, v_start, v_duration
    FROM Fermentation_Batch b
    JOIN Microbial_Strain s ON s.strain_id = b.strain_id
   WHERE b.batch_id = p_batch_id;

  IF v_found = 1 THEN
    SET v_elapsed   = GREATEST(TIMESTAMPDIFF(HOUR, v_start, NOW()), 0);
    SET v_remaining = GREATEST(IFNULL(v_duration, 0) - v_elapsed, 0);

    IF v_last_ph IS NULL THEN
      SET v_recommend = 'no readings logged yet';
    ELSEIF v_ideal_ph IS NOT NULL AND v_last_ph <= v_ideal_ph + 0.2 THEN
      SET v_recommend = 'pH has reached ideal range - terminate now';
    ELSEIF v_duration IS NOT NULL AND v_elapsed >= v_duration THEN
      SET v_recommend = 'scheduled duration elapsed but pH not yet ideal - verify and consider terminating';
    ELSE
      SET v_recommend = CONCAT('still fermenting, recheck in ',
                               GREATEST(LEAST(v_remaining, 6), 1), ' hours');
    END IF;

    SELECT p_batch_id        AS batch_id,
           v_ideal_ph        AS ideal_ph,
           v_ideal_temp      AS ideal_temp_c,
           v_last_ph         AS last_ph,
           v_last_temp       AS last_temp_c,
           v_elapsed         AS hours_elapsed,
           v_remaining       AS estimated_hours_remaining,
           v_recommend       AS recommendation;
  END IF;
  -- Unknown batch: no result set is returned (the API answers 404).
END$$

DELIMITER ;
