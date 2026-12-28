-- An admin can turn down an application, with a reason that the applicant sees.
alter type cleaner_status add value 'rejected';
alter table cleaners add column reject_reason text;
-- Compared as text, because a new value can't be used in the same transaction that adds it.
alter table cleaners add constraint rejected_has_reason check (status::text <> 'rejected' or reject_reason is not null);
