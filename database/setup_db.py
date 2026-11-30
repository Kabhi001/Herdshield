"""
HerdShield: Database Initialization Script
Supports MySQL (default production/student DB) with safe local fallback.
"""

import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError

# Default MySQL connection configuration
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = os.getenv("MYSQL_PORT", "3306")
MYSQL_DB = os.getenv("MYSQL_DB", "herdshield_db")

# Constructed connection URLs
MYSQL_SERVER_URL = f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}"
MYSQL_DB_URL = f"{MYSQL_SERVER_URL}/{MYSQL_DB}"

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
SCHEMA_PATH = os.path.join(CURRENT_DIR, "schema.sql")
SQLITE_DB_PATH = os.path.join(CURRENT_DIR, "herdshield.db")
SQLITE_URL = f"sqlite:///{SQLITE_DB_PATH}"


def initialize_mysql():
    """Attempts to connect to MySQL server, create database, and run DDL."""
    print(f"[*] Attempting connection to MySQL server at {MYSQL_HOST}:{MYSQL_PORT}...")
    try:
        # Step 1: Connect to server (no DB selected) to ensure DB exists
        server_engine = create_engine(MYSQL_SERVER_URL, isolation_level="AUTOCOMMIT")
        with server_engine.connect() as conn:
            conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DB}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"))
        print(f"[+] Verified/Created MySQL database '{MYSQL_DB}'.")

        # Step 2: Connect to specific DB and execute schema statements
        db_engine = create_engine(MYSQL_DB_URL)
        with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
            sql_script = f.read()

        # Split statements by semicolon
        statements = [stmt.strip() for stmt in sql_script.split(";") if stmt.strip()]
        with db_engine.connect() as conn:
            for stmt in statements:
                # Skip CREATE DATABASE or USE statements inside active connection
                if stmt.upper().startswith("CREATE DATABASE") or stmt.upper().startswith("USE "):
                    continue
                conn.execute(text(stmt))
            conn.commit()

        print("[+] MySQL schema and sample seed records successfully loaded!")
        print(f"[+] Active DATABASE_URL: {MYSQL_DB_URL}")
        return MYSQL_DB_URL

    except OperationalError as e:
        print(f"[-] MySQL connection could not be established: {e}")
        return None
    except Exception as e:
        print(f"[-] Unexpected error connecting to MySQL: {e}")
        return None


def initialize_sqlite_fallback():
    """Initializes a local SQLite database for development and testing."""
    print("[*] Initializing local development SQLite database...")
    engine = create_engine(SQLITE_URL)
    
    statements = [
        """
        CREATE TABLE IF NOT EXISTS animals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tag_id TEXT NOT NULL UNIQUE,
            name TEXT DEFAULT 'Unnamed Cattle',
            breed TEXT NOT NULL,
            age_months INTEGER NOT NULL,
            gender TEXT DEFAULT 'Female',
            health_status TEXT DEFAULT 'Healthy',
            location TEXT DEFAULT 'Main Barn A',
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS screenings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            animal_id INTEGER NOT NULL,
            image_path TEXT NOT NULL,
            gradcam_path TEXT,
            raw_score REAL,
            screening_decision TEXT NOT NULL,
            confidence_category TEXT DEFAULT 'Uncertain',
            decision_reasoning TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS vet_reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            screening_id INTEGER NOT NULL,
            veterinarian_name TEXT NOT NULL,
            license_number TEXT DEFAULT 'VET-TEMP',
            clinical_decision TEXT NOT NULL,
            treatment_plan TEXT,
            isolation_recommended BOOLEAN DEFAULT 0,
            review_notes TEXT,
            reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE CASCADE
        )
        """
    ]

    seeds = [
        {"id": 1, "tag_id": "COW-101", "name": "Bella", "breed": "Holstein Friesian", "age_months": 36, "gender": "Female", "health_status": "Healthy", "location": "Dairy Shed 1", "notes": "High milk yield; regular deworming completed."},
        {"id": 2, "tag_id": "COW-102", "name": "Daisy", "breed": "Jersey", "age_months": 24, "gender": "Female", "health_status": "Under Observation", "location": "Pasture Sector B", "notes": "Recent mild lethargy noticed during morning milking."},
        {"id": 3, "tag_id": "COW-103", "name": "Rohan", "breed": "Gir (Zebu)", "age_months": 48, "gender": "Male", "health_status": "Healthy", "location": "Breeding Pen 2", "notes": "Indigenous breed with strong natural immunity."},
        {"id": 4, "tag_id": "COW-104", "name": "Lakshmi", "breed": "Sahiwal", "age_months": 30, "gender": "Female", "health_status": "Under Observation", "location": "Shed 3", "notes": "Small skin nodules reported on left flank."},
        {"id": 5, "tag_id": "COW-105", "name": "Gauri", "breed": "Red Sindhi", "age_months": 18, "gender": "Female", "health_status": "Healthy", "location": "Calf Pen A", "notes": "Primary vaccination schedule up to date."}
    ]

    with engine.connect() as conn:
        for stmt in statements:
            conn.execute(text(stmt))
        
        insert_stmt = text("""
            INSERT OR IGNORE INTO animals (id, tag_id, name, breed, age_months, gender, health_status, location, notes)
            VALUES (:id, :tag_id, :name, :breed, :age_months, :gender, :health_status, :location, :notes)
        """)
        for item in seeds:
            conn.execute(insert_stmt, item)
        conn.commit()

    print(f"[+] SQLite database successfully initialized at: {SQLITE_DB_PATH}")
    print(f"[+] Active DATABASE_URL: {SQLITE_URL}")
    return SQLITE_URL


def main():
    print("=" * 65)
    print("HerdShield: Database Setup & Migration")
    print("=" * 65)
    
    # Try MySQL first
    url = initialize_mysql()
    if not url:
        print("\n[!] MySQL service is not reachable or credentials require configuration.")
        print("    To use MySQL:")
        print("    1. Start MySQL service (`net start MySQL80` or via MySQL Workbench / XAMPP).")
        print("    2. Set environment variables if needed:")
        print("       MYSQL_USER=root, MYSQL_PASSWORD=your_password, MYSQL_HOST=localhost, MYSQL_PORT=3306")
        print("    3. Or set DATABASE_URL directly in backend/.env")
        print("\n[*] Initializing SQLite fallback for instant prototyping and test suites...")
        url = initialize_sqlite_fallback()

    print("\nDatabase initialization complete.")
    print("=" * 65)


if __name__ == "__main__":
    main()
