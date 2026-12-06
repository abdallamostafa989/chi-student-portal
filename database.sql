SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS chi_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE chi_portal;
CREATE TABLE IF NOT EXISTS users (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 username VARCHAR(30) NULL UNIQUE,
 student_number VARCHAR(10) NULL UNIQUE,
 name VARCHAR(100) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role ENUM('student','admin') NOT NULL DEFAULT 'student',
 department ENUM('cs','mgmt','eng') NULL,
 fees ENUM('unpaid','paid','active') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS courses (
 id INT UNSIGNED PRIMARY KEY,
 code VARCHAR(12) NOT NULL UNIQUE,
 name VARCHAR(60) NOT NULL,
 arabic VARCHAR(100) NOT NULL,
 hours TINYINT UNSIGNED NOT NULL,
 icon VARCHAR(8) NOT NULL,
 book VARCHAR(30) NOT NULL,
 department ENUM('cs','mgmt','eng') NOT NULL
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
CREATE TABLE IF NOT EXISTS sheets (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 course_id INT UNSIGNED NOT NULL,
 title VARCHAR(120) NOT NULL,
 description TEXT NULL,
 link VARCHAR(300) NULL,
 file_path VARCHAR(200) NULL,
 due_date DATE NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS submissions (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 sheet_id INT UNSIGNED NOT NULL,
 student_id INT UNSIGNED NOT NULL,
 link VARCHAR(300) NULL,
 note TEXT NULL,
 file_path VARCHAR(200) NULL,
 submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY one_per_student (sheet_id,student_id),
 FOREIGN KEY (sheet_id) REFERENCES sheets(id) ON DELETE CASCADE,
 FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_attempts (
 address_hash CHAR(64) NOT NULL PRIMARY KEY,
 attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 window_start BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO courses (id,code,name,arabic,hours,icon,book,department) VALUES
(1,'NET301','Network','شبكات الحاسب',3,'NET','network','cs'),
(2,'DB301','Database','قواعد البيانات',3,'DB','database','cs'),
(3,'LOG301','Logic','التصميم المنطقي',3,'01','logic','cs'),
(4,'SE301','Software','هندسة البرمجيات',3,'SE','software','cs'),
(5,'WEB301','Web','تطوير الويب',3,'</>','web','cs'),
(6,'MGT301','Management','مبادئ الإدارة',3,'MGT','management','mgmt'),
(7,'ACC301','Accounting','المحاسبة المالية',3,'ACC','accounting','mgmt'),
(8,'MKT301','Marketing','التسويق',3,'MKT','marketing','mgmt'),
(9,'STA301','Statistics','الإحصاء للأعمال',3,'STA','statistics','mgmt'),
(10,'LAW301','Business Law','القانون التجاري',3,'LAW','law','mgmt'),
(11,'MTH201','Mathematics','الرياضيات الهندسية',3,'MTH','mathematics','eng'),
(12,'ELE201','Circuits','الدوائر الكهربية',3,'ELE','circuits','eng'),
(13,'MEC201','Mechanics','الميكانيكا الهندسية',3,'MEC','mechanics','eng'),
(14,'EDG201','Drawing','الرسم الهندسي',3,'EDG','drawing','eng'),
(15,'THM201','Thermodynamics','الديناميكا الحرارية',3,'THM','thermodynamics','eng');
-- Run setup.php locally to create the fictional accounts and their password hashes.
-- No passwords or real student records are distributed in this SQL file.
