-- More than cleaning: small home jobs. Prices are samples: change them before launch.
-- Extras such as "Inside fridge" only make sense with a cleaning, so the new services don't offer them.
alter table services add column takes_extras boolean not null default true;

insert into services (id, name, blurb, includes, sort, takes_extras) values
  ('plumbing', 'Plumbing', 'Leaks, clogs and faucets. Parts not included', array['Find and fix small leaks', 'Unclog sinks, drains and toilets', 'Replace faucets and bidet hoses', 'Test the water flow', 'Dry and tidy the area'], 4, false),
  ('aircon', 'Aircon cleaning', '1 aircon for Studio, 2 for 1BR, 3 for 2BR, 4 for 3BR', array['Wash the filters and cover', 'Clean the coils and blower', 'Flush the drain line', 'Protect the wall and floor', 'Check that it cools well'], 5, false),
  ('handyman', 'Small repairs', 'Shelves, doors, hinges and locks. Parts not included', array['Mount shelves, TVs and curtain rods', 'Fix doors, hinges and drawers', 'Replace knobs and locks', 'Reseal sinks and showers', 'Clean up after the work'], 6, false),
  ('assembly', 'Furniture assembly', 'Up to 2 pieces for Studio, 3 for 1BR, 4 for 2BR, 5 for 3BR', array['Check that all parts are there', 'Build beds, cabinets, desks and shelves', 'Level it and tighten everything', 'Move it to where you want it', 'Gather the boxes for disposal'], 7, false),
  ('sofa', 'Sofa and mattress', 'Stains, dust and odors. Dries in 4 to 8 hours', array['Vacuum dust and crumbs', 'Treat stains', 'Shampoo the fabric', 'Extract the dirt and water', 'Remove odors'], 8, false),
  ('paint', 'Paint touch-ups', 'Small holes, marks and scuffs. You provide the paint', array['Cover floors and furniture', 'Fill small holes and cracks', 'Sand the wall smooth', 'Paint to match the wall', 'Clean up after the work'], 9, false);

insert into service_prices (service_id, size, price_pesos, minutes) values
  ('plumbing', 'Studio', 700, 90), ('plumbing', '1BR', 700, 90), ('plumbing', '2BR', 800, 120), ('plumbing', '3BR', 900, 120),
  ('aircon', 'Studio', 900, 90), ('aircon', '1BR', 1700, 150), ('aircon', '2BR', 2500, 210), ('aircon', '3BR', 3200, 270),
  ('handyman', 'Studio', 800, 120), ('handyman', '1BR', 800, 120), ('handyman', '2BR', 950, 150), ('handyman', '3BR', 1100, 180),
  ('assembly', 'Studio', 700, 120), ('assembly', '1BR', 950, 150), ('assembly', '2BR', 1250, 210), ('assembly', '3BR', 1500, 240),
  ('sofa', 'Studio', 1200, 120), ('sofa', '1BR', 1500, 150), ('sofa', '2BR', 2000, 210), ('sofa', '3BR', 2500, 270),
  ('paint', 'Studio', 1500, 240), ('paint', '1BR', 2000, 300), ('paint', '2BR', 2800, 390), ('paint', '3BR', 3600, 480);
