-- Optional: renumber positions 1..n within each column.
-- Only needed for databases that stored large position values.
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY status ORDER BY created_at) AS new_position
  FROM tasks
)
UPDATE tasks
SET position = numbered.new_position
FROM numbered
WHERE tasks.id = numbered.id;
