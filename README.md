# Advanced Task Manager

Student ID: 73861

Live app: https://vistula-team-project-73861.github.io/vistula-task-manager-extended/

An extended Task Manager built with HTML, CSS and JavaScript, using a Supabase (PostgreSQL) database and its REST API, hosted on GitHub Pages.

## Database structure

**categories**

| Column | Type | Notes |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

**tasks**

| Column | Type | Notes |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default false |
| category_id | BIGINT | Foreign key referencing categories.id |

The full SQL is in `database.sql`.

## Relationship between tasks and categories

One-to-many: one category can contain many tasks, and each task belongs to one category through `tasks.category_id`.

## Example REST API requests

Base URL: `https://PROJECT_ID.supabase.co/rest/v1`

- `GET /categories?select=*` – all categories
- `POST /categories` – create a category
- `GET /tasks?select=*,categories(name)` – tasks with category names
- `GET /tasks?category_id=eq.1` – tasks from one category
- `GET /tasks?completed=eq.false` – incomplete tasks
- `PATCH /tasks?id=eq.1` – update a task, including its category

## Pull Requests

- My Pull Request to my partner's repository (merged): PASTE_LINK_HERE
- My partner's Pull Request to my repository (merged): PASTE_LINK_HERE
