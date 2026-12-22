-- Update the position column to use BIGINT to handle larger values
-- or we can use a smaller position system

-- First, let's reset all positions to small integers
UPDATE tasks SET position = ROW_NUMBER() OVER (PARTITION BY status ORDER BY created_at);

-- If you want to use BIGINT for future-proofing (optional)
-- ALTER TABLE tasks ALTER COLUMN position TYPE BIGINT;
