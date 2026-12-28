-- Details people can add on their Profile page.
alter table profiles
  add column birthday date check (birthday >= '1900-01-01'),
  add column bio text check (char_length(bio) <= 150),
  add column avatar_key text; -- private storage key, never a public link
