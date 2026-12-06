"""Builds seed.json and database.sql from curriculum.json (run tools/curriculum.py first).
database.sql holds the schema and the 65 courses with their prerequisites.
seed.json holds the 130 sample students; setup.php reads it and creates the accounts, grades and sheets.
"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
cur = json.load(open(os.path.join(HERE, 'curriculum.json'), encoding='utf-8'))
ros = json.load(open(os.path.join(HERE, 'roster.json'), encoding='utf-8'))

SCHEMA = """SET NAMES utf8mb4;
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
 department ENUM('cs','mgmt','eng') NOT NULL,
 year TINYINT UNSIGNED NOT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS prerequisites (
 course_id INT UNSIGNED NOT NULL,
 prereq_id INT UNSIGNED NOT NULL,
 PRIMARY KEY (course_id,prereq_id),
 FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
 FOREIGN KEY (prereq_id) REFERENCES courses(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS registrations (
 student_id INT UNSIGNED NOT NULL,
 course_id INT UNSIGNED NOT NULL,
 registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (student_id,course_id),
 FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS grades (
 student_id INT UNSIGNED NOT NULL,
 course_id INT UNSIGNED NOT NULL,
 coursework DECIMAL(4,1) NOT NULL,
 final_exam DECIMAL(4,1) NOT NULL,
 published BOOLEAN NOT NULL DEFAULT FALSE,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (student_id,course_id),
 FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT,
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
"""

def q(s):
    return "'" + s.replace("\\", "\\\\").replace("'", "''") + "'"

lines = [SCHEMA, "INSERT IGNORE INTO courses (id,code,name,arabic,hours,icon,book,department,year) VALUES"]
rows = [f"({c['id']},{q(c['code'])},{q(c['name'])},{q(c['arabic'])},{c['hours']},{q(c['icon'])},{q(c['book'])},{q(c['dept'])},{c['year']})" for c in cur]
lines.append(",\n".join(rows) + ";")
pre = [f"({c['id']},{p})" for c in cur for p in c['prereqs']]
lines.append("INSERT IGNORE INTO prerequisites (course_id,prereq_id) VALUES\n" + ",\n".join(pre) + ";")
lines.append("-- Accounts, grades and sheets are created by setup.php (it hashes the passwords).")
open(os.path.join(ROOT, 'database.sql'), 'w', encoding='utf-8').write("\n".join(lines) + "\n")

seed = [{'number': r['number'], 'name': r['name_en'], 'name_ar': r['name_ar'], 'department': r['dept'],
         'fees': r['fees'], 'fail_code': r['fail_code']} for r in ros]
json.dump({'students': seed}, open(os.path.join(ROOT, 'seed.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(cur), 'courses', len(pre), 'prerequisites', len(seed), 'students')
