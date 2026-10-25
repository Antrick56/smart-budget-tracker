# Supabase Database Resources

This directory contains SQL scripts and database resources for the **Smart Budget Tracker** PostgreSQL database hosted on Supabase.

---

## 📁 File Structure & Overview

| File | Description | Execution Order |
|---|---|---|
| [`schema.sql`](./schema.sql) | Core database structure (`CREATE TABLE`, primary keys, foreign keys, relationships, and check constraints). | **1st** |
| [`indexes.sql`](./indexes.sql) | Database performance indexes for optimal querying across user data, dates, and foreign keys. | **2nd** |
| [`seed.sql`](./seed.sql) | Realistic sample data (demo user, categories, transactions across 6 months, monthly budgets, and savings goals). | **3rd (Optional)** |
| [`functions.sql`](./functions.sql) | Placeholder for future PostgreSQL functions, stored procedures, and triggers. | As needed |

---

## 🚀 How to Apply to Supabase

1. Open your **[Supabase Project Dashboard](https://supabase.com/dashboard)**.
2. Navigate to **SQL Editor** -> **New query**.
3. Copy and run each file in order:
   - Run `schema.sql` to establish the tables.
   - Run `indexes.sql` to create query indexes.
   - *(Optional)* Run `seed.sql` to load starter/demo data.

---

## 🔐 Credentials & Environment

Database connections are managed securely through the application backend environment variables in `backend/.env`:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

*No credentials or sensitive keys are hardcoded in these SQL files.*
