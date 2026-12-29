-- The catalogue. Edit this file and restart: Flyway runs it again whenever it changes.
-- Keep it in step with web/src/content/products.ts and designs.ts. Prices and days are [OWNER TO CONFIRM].
insert into product (slug, name, price_paise, draft_working_days, change_rounds, position) values
    ('invitation-websites', '3D invitation website', 499900, 5, 2, 1),
    ('video-invitations',   'Video invitation',      149900, 4, 2, 2),
    ('function-cards',      'Function cards',         79900, 3, 2, 3),
    ('welcome-signs',       'Welcome sign set',       99900, 3, 2, 4)
on conflict (slug) do update set name = excluded.name, price_paise = excluded.price_paise, draft_working_days = excluded.draft_working_days, change_rounds = excluded.change_rounds, position = excluded.position, active = true;

-- Set sample to false once a design shows stills of a real invitation.
insert into design (slug, name, sample, position) values
    ('gulshan', 'Gulshan', true, 1), ('bagicha', 'Bagicha', true, 2), ('jharokha', 'Jharokha', true, 3), ('rani', 'Rani', true, 4),
    ('bundi', 'Bundi', true, 5), ('kesar', 'Kesar', true, 6), ('baraat', 'Baraat', true, 7), ('raat', 'Raat', true, 8),
    ('kashida', 'Kashida', true, 9), ('phulkari', 'Phulkari', true, 10), ('kantha', 'Kantha', true, 11), ('dakhan', 'Dakhan', true, 12)
on conflict (slug) do update set name = excluded.name, sample = excluded.sample, position = excluded.position, active = true;

delete from design_colour;
insert into design_colour (design_slug, slug, position) values
    ('rani', 'emerald', 1), ('rani', 'indigo', 2), ('rani', 'rust', 3),
    ('raat', 'forest', 1), ('raat', 'wine', 2),
    ('kesar', 'mauve', 1), ('kesar', 'sage', 2),
    ('kashida', 'emerald', 1), ('kashida', 'aubergine', 2),
    ('gulshan', 'rose', 1), ('gulshan', 'mint', 2), ('gulshan', 'sky', 3);
