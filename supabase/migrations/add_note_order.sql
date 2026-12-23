ALTER TABLE notes ADD COLUMN IF NOT EXISTS order_num DOUBLE PRECISION;

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, pinned
      ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id
    ) AS position
  FROM notes
  WHERE order_num IS NULL
)
UPDATE notes
SET order_num = ranked.position
FROM ranked
WHERE notes.id = ranked.id;

CREATE INDEX IF NOT EXISTS idx_notes_user_order
  ON notes (user_id, pinned DESC, order_num ASC);
