-- Advanced Task Manager: database structure
-- Run this in the Supabase SQL Editor of the NEW demonstration project.

create table categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean default false,
  category_id bigint references categories(id)
);

-- One-to-many: one category has many tasks, each task has one category.

-- Row Level Security (demonstration database, no authentication)
alter table categories enable row level security;
alter table tasks enable row level security;

create policy "public read categories"   on categories for select using (true);
create policy "public insert categories" on categories for insert with check (true);

create policy "public read tasks"   on tasks for select using (true);
create policy "public insert tasks" on tasks for insert with check (true);
create policy "public update tasks" on tasks for update using (true) with check (true);
create policy "public delete tasks" on tasks for delete using (true);

-- Table privileges for the public (anon) role
grant usage on schema public to anon;
grant select, insert on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;
grant usage, select on all sequences in schema public to anon;

-- Example data
insert into categories (name) values ('University'), ('Work'), ('Personal');

insert into tasks (title, description, completed, category_id) values
  ('Learn Git', 'Practice Git commands', false, 1),
  ('Finish report', 'Write the weekly report', true, 2),
  ('Buy groceries', 'Milk, bread, eggs', false, 3);
