-- Service menu from the approved design. Prices are samples: change them before launch.
insert into services (id, name, blurb, includes, sort) values
  ('regular', 'Regular clean', 'Weekly upkeep for a lived-in unit', array['Sweep and mop all floors', 'Dust surfaces and shelves', 'Wipe kitchen counters and stove', 'Scrub toilet, sink and shower', 'Make beds and take out trash'], 0),
  ('deep', 'Deep clean', 'Grout, corners and behind furniture', array['Everything in Regular clean', 'Scrub tile grout and shower glass', 'Degrease stove and range hood', 'Clean behind movable furniture', 'Wipe doors, switches and baseboards'], 1),
  ('move', 'Move-in or out', 'Empty unit, ready for turnover', array['Full deep clean of an empty unit', 'Inside cabinets and closets', 'Inside windows and tracks', 'Remove tape and light marks', 'Photos for your turnover report'], 2),
  ('reno', 'Post-renovation', 'Fine dust, paint specks and debris', array['Vacuum fine construction dust', 'Remove paint and cement specks', 'Wipe walls, lights and vents', 'Polish floors and glass', 'Bag light debris for disposal'], 3);

insert into service_prices (service_id, size, price_pesos, minutes) values
  ('regular', 'Studio', 650, 120),
  ('regular', '1BR', 850, 150),
  ('regular', '2BR', 1200, 210),
  ('regular', '3BR', 1600, 270),
  ('deep', 'Studio', 1400, 240),
  ('deep', '1BR', 1900, 300),
  ('deep', '2BR', 2700, 390),
  ('deep', '3BR', 3500, 480),
  ('move', 'Studio', 1700, 240),
  ('move', '1BR', 2300, 330),
  ('move', '2BR', 3200, 420),
  ('move', '3BR', 4100, 510),
  ('reno', 'Studio', 2400, 300),
  ('reno', '1BR', 3200, 390),
  ('reno', '2BR', 4400, 480),
  ('reno', '3BR', 5600, 570);

insert into addons (id, name, price_pesos, minutes) values
  ('fridge', 'Inside fridge', 200, 30),
  ('oven', 'Inside oven', 250, 30),
  ('windows', 'Inside windows', 300, 30),
  ('laundry', 'Wash and fold', 350, 60),
  ('sofa', 'Sofa vacuum', 400, 30),
  ('balcony', 'Balcony', 180, 30);
