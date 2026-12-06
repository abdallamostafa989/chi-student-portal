SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS chi_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE chi_portal;
CREATE TABLE IF NOT EXISTS users (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 student_number VARCHAR(10) UNIQUE,
 name VARCHAR(100) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role ENUM('student','admin') NOT NULL DEFAULT 'student',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS courses (
 id INT UNSIGNED PRIMARY KEY,
 code VARCHAR(12) NOT NULL UNIQUE,
 name VARCHAR(60) NOT NULL,
 arabic VARCHAR(100) NOT NULL,
 hours TINYINT UNSIGNED NOT NULL,
 icon VARCHAR(8) NOT NULL,
 book VARCHAR(30) NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS registrations (
 student_id INT UNSIGNED NOT NULL,
 course_id INT UNSIGNED NOT NULL,
 registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (student_id,course_id),
 FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (course_id) REFERENCES courses(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS grades (
 student_id INT UNSIGNED NOT NULL,
 course_id INT UNSIGNED NOT NULL,
 coursework DECIMAL(4,1) NOT NULL,
 final_exam DECIMAL(4,1) NOT NULL,
 published BOOLEAN NOT NULL DEFAULT FALSE,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (student_id,course_id),
 FOREIGN KEY (student_id,course_id) REFERENCES registrations(student_id,course_id) ON DELETE CASCADE,
 CONSTRAINT coursework_range CHECK (coursework BETWEEN 0 AND 30),
 CONSTRAINT final_exam_range CHECK (final_exam BETWEEN 0 AND 70)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_attempts (
 address_hash CHAR(64) NOT NULL PRIMARY KEY,
 attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 window_start BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO courses (id,code,name,arabic,hours,icon,book) VALUES
(1,'NET301','Network','شبكات الحاسب',3,'NET','network'),
(2,'DB301','Database','قواعد البيانات',3,'DB','database'),
(3,'LOG301','Logic','التصميم المنطقي',3,'01','logic'),
(4,'SE301','Software','هندسة البرمجيات',3,'SE','software'),
(5,'WEB301','Web','تطوير الويب',3,'</>','web');
-- Run setup.php locally to create fictional students and password hashes.
-- No passwords or real student records are distributed in this SQL file.
