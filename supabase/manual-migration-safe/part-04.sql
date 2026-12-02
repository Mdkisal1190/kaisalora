-- KAISALORA SAFE SQL PART 4 OF 14.
-- Run in order, one part at a time. Stop if any part reports an error.



drop trigger if exists kaisalora_on_auth_user_created on auth.users;
create trigger kaisalora_on_auth_user_created
  after insert on auth.users
  for each row execute function public.kaisalora_handle_new_user();

insert into public.profiles (id, display_name)
select u.id, split_part(u.email, '@', 1)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;