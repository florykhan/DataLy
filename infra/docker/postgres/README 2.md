# PostgreSQL

Application metadata: datasets, jobs, users.

- Compose service: `db`
- Connection: `DATABASE_URL` in `backend/.env`
- Dev tables: `python -m app.db.create_tables`

Raw and processed files are **not** stored in Postgres — they live in `data_lake/`.
