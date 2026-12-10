CREATE TABLE IF NOT EXISTS matrix_shopping_catalog (
  item_key TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  category TEXT NOT NULL CHECK(category IN ('produce','bread','fridge','pantry','frozen','drinks','home','other'))
);
