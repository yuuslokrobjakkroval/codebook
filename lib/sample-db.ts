/**
 * The sample database used by every SQL "Try it Yourself" editor.
 * A small shop called "Mekong Market". Each run starts from a fresh copy, so
 * INSERT / UPDATE / DELETE examples never break other examples.
 *
 * Tables: customers, categories, suppliers, products, employees, shippers, orders, order_details
 */
export const SAMPLE_DB = `
CREATE TABLE customers (
  customer_id   INTEGER PRIMARY KEY,
  customer_name TEXT NOT NULL,
  contact_name  TEXT,
  address       TEXT,
  city          TEXT,
  postal_code   TEXT,
  country       TEXT
);
INSERT INTO customers VALUES
(1,  'Angkor Coffee House',  'Dara Sok',        '12 Sivutha Blvd',        'Siem Reap',      '17252', 'Cambodia'),
(2,  'Riverside Mart',       'Sokha Chan',      '45 Sisowath Quay',       'Phnom Penh',     '12206', 'Cambodia'),
(3,  'Kampot Pepper Shop',   'Vanna Kim',       '8 Old Market St',        'Kampot',         '07001', 'Cambodia'),
(4,  'Battambang Books',     'Pisey Nhem',      '23 Street 2.5',          'Battambang',     '02001', 'Cambodia'),
(5,  'Golden Lotus Cafe',    'Rithy Mao',       '101 Monivong Blvd',      'Phnom Penh',     '12201', 'Cambodia'),
(6,  'Sihanoukville Seafood','Chenda Lim',      '5 Ochheuteal Beach Rd',  'Sihanoukville',  NULL,    'Cambodia'),
(7,  'Bangkok Fresh',        'Somchai Wong',    '88 Sukhumvit Rd',        'Bangkok',        '10110', 'Thailand'),
(8,  'Chiang Mai Crafts',    'Malee Srisuk',    '17 Nimman Rd',           'Chiang Mai',     '50200', 'Thailand'),
(9,  'Saigon Corner',        'Linh Nguyen',     '210 Le Loi St',          'Ho Chi Minh City','700000','Vietnam'),
(10, 'Hanoi Noodle Bar',     'Minh Tran',       '33 Hang Bac St',         'Hanoi',          '100000','Vietnam'),
(11, 'Vientiane Market',     'Khamla Phomma',   '9 Setthathirath Rd',     'Vientiane',      '01000', 'Laos'),
(12, 'Lion City Grocers',    'Wei Ling Tan',    '1 Orchard Rd',           'Singapore',      '238823','Singapore'),
(13, 'KL Spice Traders',     'Aisyah Rahman',   '50 Jalan Bukit Bintang', 'Kuala Lumpur',   '55100', 'Malaysia'),
(14, 'Tonle Sap Traders',    'Bopha Ouk',       NULL,                     'Kampong Chhnang',NULL,    'Cambodia'),
(15, 'Mondulkiri Honey Co',  'Sovann Heng',     '3 Sen Monorom Rd',       'Sen Monorom',    '11001', 'Cambodia');

CREATE TABLE categories (
  category_id   INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL,
  description   TEXT
);
INSERT INTO categories VALUES
(1, 'Beverages',       'Coffee, tea and juices'),
(2, 'Snacks',          'Sweet and savory snacks'),
(3, 'Rice and Noodles','Rice, noodles and grains'),
(4, 'Spices',          'Pepper, salt and sauces'),
(5, 'Seafood',         'Dried and fresh seafood'),
(6, 'Handicrafts',     'Hand-made silk and wood products');

CREATE TABLE suppliers (
  supplier_id   INTEGER PRIMARY KEY,
  supplier_name TEXT NOT NULL,
  contact_name  TEXT,
  city          TEXT,
  country       TEXT,
  phone         TEXT
);
INSERT INTO suppliers VALUES
(1, 'Ratanakiri Coffee Farm', 'Sophal Keo',   'Banlung',       'Cambodia', '012 345 678'),
(2, 'Kampot Pepper Farm',     'Srey Neang',   'Kampot',        'Cambodia', '092 111 222'),
(3, 'Mekong Rice Mill',       'Narith Pich',  'Prey Veng',     'Cambodia', '017 888 999'),
(4, 'Kep Crab Market',        'Mony Chea',    'Kep',           'Cambodia', '088 456 789'),
(5, 'Siam Snack Factory',     'Niran Boon',   'Bangkok',       'Thailand', '+66 2 123 4567'),
(6, 'Takeo Silk Weavers',     'Leakhena Sun', 'Takeo',         'Cambodia', '010 222 333');

CREATE TABLE products (
  product_id   INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  supplier_id  INTEGER REFERENCES suppliers(supplier_id),
  category_id  INTEGER REFERENCES categories(category_id),
  unit         TEXT,
  price        REAL
);
INSERT INTO products VALUES
(1,  'Ratanakiri Coffee Beans', 1, 1, '500 g bag',      8.50),
(2,  'Iced Coffee Mix',         1, 1, '10 sachets',     4.25),
(3,  'Lemongrass Tea',          1, 1, '20 tea bags',    3.00),
(4,  'Sugar Palm Juice',        3, 1, '1 L bottle',     2.50),
(5,  'Banana Chips',            5, 2, '200 g bag',      1.75),
(6,  'Rice Crackers',           5, 2, '150 g bag',      1.50),
(7,  'Sesame Cookies',          5, 2, '300 g box',      3.75),
(8,  'Jasmine Rice',            3, 3, '5 kg bag',      12.00),
(9,  'Rice Noodles',            3, 3, '1 kg pack',      2.80),
(10, 'Red Rice',                3, 3, '2 kg bag',       6.40),
(11, 'Kampot Black Pepper',     2, 4, '100 g jar',      7.90),
(12, 'Kampot Red Pepper',       2, 4, '100 g jar',     11.50),
(13, 'Kep Sea Salt',            2, 4, '250 g jar',      2.20),
(14, 'Fish Sauce',              4, 4, '700 ml bottle',  3.30),
(15, 'Dried Shrimp',            4, 5, '250 g bag',      9.80),
(16, 'Kep Crab (frozen)',       4, 5, '1 kg box',      18.00),
(17, 'Smoked Fish',             4, 5, '500 g pack',     6.75),
(18, 'Silk Scarf',              6, 6, '1 piece',       15.00),
(19, 'Krama Scarf',             6, 6, '1 piece',        4.50),
(20, 'Wooden Apsara Statue',    6, 6, '1 piece',       35.00);

CREATE TABLE employees (
  employee_id INTEGER PRIMARY KEY,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  birth_date  TEXT,
  hire_date   TEXT,
  city        TEXT,
  salary      REAL,
  manager_id  INTEGER REFERENCES employees(employee_id)
);
INSERT INTO employees VALUES
(1, 'Sopheap', 'Meas',  '1980-03-14', '2015-01-05', 'Phnom Penh', 2400, NULL),
(2, 'Visal',   'Chhim', '1988-07-22', '2017-06-12', 'Phnom Penh', 1500, 1),
(3, 'Kanha',   'Seng',  '1992-11-02', '2019-02-18', 'Siem Reap',  1100, 1),
(4, 'Rotha',   'Prak',  '1990-05-30', '2018-09-03', 'Phnom Penh', 1250, 2),
(5, 'Sreyneang','Ly',   '1995-01-19', '2021-04-26', 'Battambang',  950, 2),
(6, 'Vibol',   'Thach', '1985-12-08', '2016-10-10', 'Kampot',     1300, 1),
(7, 'Malis',   'Hun',   '1998-08-16', '2023-03-01', 'Phnom Penh',  850, 4),
(8, 'Kosal',   'Yim',   '1993-04-27', '2020-07-15', 'Siem Reap',  1050, 3);

CREATE TABLE shippers (
  shipper_id   INTEGER PRIMARY KEY,
  shipper_name TEXT NOT NULL,
  phone        TEXT
);
INSERT INTO shippers VALUES
(1, 'Mekong Express',  '023 555 101'),
(2, 'Angkor Logistics','063 555 202'),
(3, 'Tuk Tuk Delivery','012 555 303');

CREATE TABLE orders (
  order_id    INTEGER PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id),
  employee_id INTEGER REFERENCES employees(employee_id),
  order_date  TEXT,
  shipper_id  INTEGER REFERENCES shippers(shipper_id)
);
INSERT INTO orders VALUES
(1001, 2,  4, '2025-01-06', 3),
(1002, 1,  3, '2025-01-09', 2),
(1003, 7,  2, '2025-01-15', 1),
(1004, 5,  4, '2025-01-21', 3),
(1005, 9,  2, '2025-02-03', 1),
(1006, 3,  6, '2025-02-10', 2),
(1007, 2,  7, '2025-02-14', 3),
(1008, 12, 2, '2025-02-25', 1),
(1009, 4,  5, '2025-03-04', 2),
(1010, 1,  8, '2025-03-11', 2),
(1011, 13, 2, '2025-03-19', 1),
(1012, 6,  6, '2025-03-27', 1),
(1013, 2,  4, '2025-04-02', 3),
(1014, 8,  2, '2025-04-14', 1),
(1015, 10, 2, '2025-04-22', 1),
(1016, 5,  7, '2025-05-05', 3),
(1017, 11, 2, '2025-05-16', 1),
(1018, 15, 6, '2025-05-28', 2),
(1019, 1,  3, '2025-06-03', 2),
(1020, 2,  7, '2025-06-12', NULL);

CREATE TABLE order_details (
  order_detail_id INTEGER PRIMARY KEY,
  order_id        INTEGER REFERENCES orders(order_id),
  product_id      INTEGER REFERENCES products(product_id),
  quantity        INTEGER
);
INSERT INTO order_details VALUES
(1,  1001, 1,  10), (2,  1001, 8,  4),  (3,  1001, 14, 6),
(4,  1002, 1,  20), (5,  1002, 2,  15), (6,  1002, 3,  10),
(7,  1003, 11, 30), (8,  1003, 12, 10),
(9,  1004, 5,  24), (10, 1004, 7,  12), (11, 1004, 4,  20),
(12, 1005, 9,  40), (13, 1005, 15, 8),
(14, 1006, 11, 5),  (15, 1006, 13, 10),
(16, 1007, 18, 3),  (17, 1007, 19, 10),
(18, 1008, 12, 25), (19, 1008, 20, 2),  (20, 1008, 1,  12),
(21, 1009, 6,  30), (22, 1009, 3,  6),
(23, 1010, 2,  10), (24, 1010, 4,  15),
(25, 1011, 11, 20), (26, 1011, 14, 12),
(27, 1012, 16, 6),  (28, 1012, 17, 10),
(29, 1013, 8,  8),  (30, 1013, 10, 5),  (31, 1013, 9,  10),
(32, 1014, 18, 6),  (33, 1014, 19, 20),
(34, 1015, 9,  50), (35, 1015, 14, 20),
(36, 1016, 1,  8),  (37, 1016, 5,  12),
(38, 1017, 8,  10), (39, 1017, 13, 15),
(40, 1018, 3,  12), (41, 1018, 4,  10),
(42, 1019, 1,  25), (43, 1019, 2,  20),
(44, 1020, 20, 1),  (45, 1020, 18, 2);
`;
