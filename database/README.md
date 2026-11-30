# HerdShield Database Layer

This directory contains the database definition, schema scripts, and initialization utilities for the HerdShield application.

## Database Design

HerdShield uses a normalized relational schema with 3 core tables:

1. **`animals`**: Digital health passport registry for cattle. Stores ear tag ID, name, breed, age in months, sex, current health status (`Healthy`, `Under Observation`, `Quarantined`, `Recovered`), barn location, and caretaker notes.
2. **`screenings`**: Records every AI-assisted skin examination. Stores the foreign key to `animals`, paths to stored original and Grad-CAM explanation images, raw MobileNetV2 confidence score, tri-tier screening decision (`Normal`, `LSD Suspected`, `Referred to Veterinarian`, `Model Unavailable`), confidence categorization, and automated reasoning notes.
3. **`vet_reviews`**: Audit and clinical confirmation ledger for licensed veterinarians. Stores clinical diagnosis (`Confirmed LSD`, `Confirmed Normal`, `Inconclusive - PCR Required`, `Other Dermatitis`), treatment plan, quarantine orders, and veterinary notes.

## MySQL Setup Guide

### 1. Prerequisites
- MySQL 8.0+ or MariaDB 10.5+ installed and running.
- Default port: `3306`.

### 2. Environment Variables
Create or edit `.env` in `backend/.env` with your MySQL credentials:
```env
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/herdshield_db
# Or individually:
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DB=herdshield_db
```

### 3. Running Initialization
Run the initialization script from the project root:
```bash
python database/setup_db.py
```
This will:
- Connect to MySQL.
- Create `herdshield_db` with `utf8mb4` character set.
- Execute table creation DDL from `schema.sql`.
- Insert 5 initial sample cattle records (`COW-101` to `COW-105`) for immediate testing.

### 4. Development Fallback
If MySQL is not active or you are running quick automated tests without a running database service, `setup_db.py` and the backend will cleanly fall back to `database/herdshield.db` (SQLite) without crashing, while remaining 100% compatible with MySQL syntax and ORM models.
