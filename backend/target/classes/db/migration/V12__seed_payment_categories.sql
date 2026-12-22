INSERT INTO categories (user_id, name, category_type)
SELECT u.id, 'Subscriptions', 'EXPENSE'
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM categories c
  WHERE c.user_id = u.id AND c.category_type = 'EXPENSE' AND c.name = 'Subscriptions'
);

INSERT INTO categories (user_id, name, category_type)
SELECT u.id, 'Loan payment', 'EXPENSE'
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM categories c
  WHERE c.user_id = u.id AND c.category_type = 'EXPENSE' AND c.name = 'Loan payment'
);
