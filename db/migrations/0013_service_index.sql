-- The customer's home counts ratings per service. Without this, that gets slower with every booking.
create index bookings_service on bookings (service_id);
