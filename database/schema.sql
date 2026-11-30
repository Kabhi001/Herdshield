-- =====================================================================
-- HerdShield: Smart Livestock Health Passport & LSD Screening System
-- Database Schema (MySQL 8.0+)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS herdshield_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE herdshield_db;

-- 1. Animals Registry Table
CREATE TABLE IF NOT EXISTS animals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tag_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) DEFAULT 'Unnamed Cattle',
    breed VARCHAR(100) NOT NULL,
    age_months INT NOT NULL,
    gender ENUM('Female', 'Male') DEFAULT 'Female',
    health_status ENUM('Healthy', 'Under Observation', 'Quarantined', 'Recovered') DEFAULT 'Healthy',
    location VARCHAR(150) DEFAULT 'Main Barn A',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tag_id (tag_id),
    INDEX idx_health_status (health_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Screenings Table
CREATE TABLE IF NOT EXISTS screenings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    animal_id INT NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    gradcam_path VARCHAR(255) NULL,
    raw_score FLOAT NULL COMMENT 'MobileNetV2 raw output sigmoid probability [0.0 - 1.0]',
    screening_decision ENUM('Normal', 'LSD Suspected', 'Referred to Veterinarian', 'Model Unavailable') NOT NULL,
    confidence_category ENUM('High', 'Moderate', 'Low', 'Uncertain', 'N/A') DEFAULT 'Uncertain',
    decision_reasoning TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
    INDEX idx_screening_decision (screening_decision),
    INDEX idx_animal_id (animal_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Veterinary Reviews Table
CREATE TABLE IF NOT EXISTS vet_reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    screening_id INT NOT NULL,
    veterinarian_name VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) DEFAULT 'VET-TEMP',
    clinical_decision ENUM('Confirmed LSD', 'Confirmed Normal', 'Inconclusive - PCR Required', 'Other Dermatitis') NOT NULL,
    treatment_plan TEXT,
    isolation_recommended BOOLEAN DEFAULT FALSE,
    review_notes TEXT,
    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE CASCADE,
    INDEX idx_screening_id (screening_id),
    INDEX idx_clinical_decision (clinical_decision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================================
-- Seed Data for Initial Student Demo & Local Testing
-- =====================================================================

INSERT INTO animals (tag_id, name, breed, age_months, gender, health_status, location, notes)
VALUES 
('COW-101', 'Bella', 'Holstein Friesian', 36, 'Female', 'Healthy', 'Dairy Shed 1', 'High milk yield; regular deworming completed.'),
('COW-102', 'Daisy', 'Jersey', 24, 'Female', 'Under Observation', 'Pasture Sector B', 'Recent mild lethargy noticed during morning milking.'),
('COW-103', 'Rohan', 'Gir (Zebu)', 48, 'Male', 'Healthy', 'Breeding Pen 2', 'Indigenous breed with strong natural immunity.'),
('COW-104', 'Lakshmi', 'Sahiwal', 30, 'Female', 'Under Observation', 'Shed 3', 'Small skin nodules reported on left flank.'),
('COW-105', 'Gauri', 'Red Sindhi', 18, 'Female', 'Healthy', 'Calf Pen A', 'Primary vaccination schedule up to date.')
ON DUPLICATE KEY UPDATE tag_id=tag_id;
