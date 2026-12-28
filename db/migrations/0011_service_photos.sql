-- Photos for services, uploaded by the admin. Only the key is kept here. Without one, the app uses the photo in public/photos.
alter table services add column photo_key text unique;
