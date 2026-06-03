INSERT INTO role (name) VALUES ('ROLE_ADMIN') ON CONFLICT DO NOTHING;
INSERT INTO role (name) VALUES ('ROLE_COORDINATOR') ON CONFLICT DO NOTHING;
INSERT INTO role (name) VALUES ('ROLE_ORGANIZER') ON CONFLICT DO NOTHING;

INSERT INTO coordinator (
    first_name, 
    last_name, 
    email, 
    phone, 
    password_hash, 
    description, 
    district_id,
    must_change_password
) VALUES (
    'Admin',
    'User',
    'admin@rotary.org',
    '+48123456789',
    '$2a$10$1MeYw4Z9E3Q.pG1lx3GS6eybHRUZ/aqwoGobD9Ehn8SpyWPqHJG82',  -- Password: Admin123!
    'System Administrator',
    NULL,
    true
) ON CONFLICT (email) DO NOTHING;

INSERT INTO coordinator_roles (coordinator_id, role_id)
SELECT c.id, r.id
FROM coordinator c, role r
WHERE c.email = 'admin@rotary.org' AND r.name = 'ROLE_ADMIN'
ON CONFLICT DO NOTHING;

-- Create 5 archived camp instances (globalStatus = 'ARCHIVED')
INSERT INTO camp_instance (template_id, coordinator_id, country_id, date_start, date_end, price, edition, global_status)
SELECT 
    (SELECT id FROM camp_template WHERE name = 'Summer Adventure Camp 2024' LIMIT 1),
    (SELECT id FROM coordinator WHERE email = 'admin@rotary.org' LIMIT 1),
    (SELECT id FROM country WHERE name = 'Poland' LIMIT 1),
    '2024-07-01',
    '2024-07-14',
    '500 USD',
    1,
    'ARCHIVED'
WHERE NOT EXISTS (
    SELECT 1 FROM camp_instance ci 
    JOIN camp_template ct ON ci.template_id = ct.id 
    WHERE ct.name = 'Summer Adventure Camp 2024'
);

INSERT INTO camp_instance (template_id, coordinator_id, country_id, date_start, date_end, price, edition, global_status)
SELECT 
    (SELECT id FROM camp_template WHERE name = 'Cultural Exchange Camp 2024' LIMIT 1),
    (SELECT id FROM coordinator WHERE email = 'admin@rotary.org' LIMIT 1),
    (SELECT id FROM country WHERE name = 'Germany' LIMIT 1),
    '2024-08-05',
    '2024-08-18',
    '600 USD',
    1,
    'ARCHIVED'
WHERE NOT EXISTS (
    SELECT 1 FROM camp_instance ci 
    JOIN camp_template ct ON ci.template_id = ct.id 
    WHERE ct.name = 'Cultural Exchange Camp 2024'
);

INSERT INTO camp_instance (template_id, coordinator_id, country_id, date_start, date_end, price, edition, global_status)
SELECT 
    (SELECT id FROM camp_template WHERE name = 'Leadership Camp 2023' LIMIT 1),
    (SELECT id FROM coordinator WHERE email = 'admin@rotary.org' LIMIT 1),
    (SELECT id FROM country WHERE name = 'France' LIMIT 1),
    '2023-06-15',
    '2023-06-28',
    '550 USD',
    1,
    'ARCHIVED'
WHERE NOT EXISTS (
    SELECT 1 FROM camp_instance ci 
    JOIN camp_template ct ON ci.template_id = ct.id 
    WHERE ct.name = 'Leadership Camp 2023'
);

INSERT INTO camp_instance (template_id, coordinator_id, country_id, date_start, date_end, price, edition, global_status)
SELECT 
    (SELECT id FROM camp_template WHERE name = 'Environmental Awareness Camp 2023' LIMIT 1),
    (SELECT id FROM coordinator WHERE email = 'admin@rotary.org' LIMIT 1),
    (SELECT id FROM country WHERE name = 'Spain' LIMIT 1),
    '2023-07-10',
    '2023-07-23',
    '450 USD',
    1,
    'ARCHIVED'
WHERE NOT EXISTS (
    SELECT 1 FROM camp_instance ci 
    JOIN camp_template ct ON ci.template_id = ct.id 
    WHERE ct.name = 'Environmental Awareness Camp 2023'
);

INSERT INTO camp_instance (template_id, coordinator_id, country_id, date_start, date_end, price, edition, global_status)
SELECT 
    (SELECT id FROM camp_template WHERE name = 'Arts and Music Camp 2024' LIMIT 1),
    (SELECT id FROM coordinator WHERE email = 'admin@rotary.org' LIMIT 1),
    (SELECT id FROM country WHERE name = 'Italy' LIMIT 1),
    '2024-06-20',
    '2024-07-03',
    '520 USD',
    1,
    'ARCHIVED'
WHERE NOT EXISTS (
    SELECT 1 FROM camp_instance ci 
    JOIN camp_template ct ON ci.template_id = ct.id 
    WHERE ct.name = 'Arts and Music Camp 2024'
);
