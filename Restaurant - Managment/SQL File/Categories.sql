DELETE FROM category;

INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-shopping-cart', 'ALL', 'Popular', 1, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-hamburger', 'Foods', 'Special', 0, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-pizza-slice', 'Fast Food', 'Special', 0, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-utensils', 'Other Foods', 'Lovely', 0, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-ice-cream', 'Cold Drinks', 'Lovely', 0, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-coffee', 'Hot Drinks', 'Lovely', 0, SYSTIMESTAMP, 'system');
INSERT INTO category (logo, name, flag, is_popular, created_date, created_by) VALUES ('fa fa-birthday-cake', 'Sweets', 'Lovely', 0, SYSTIMESTAMP, 'system');

COMMIT;

SELECT * FROM category;