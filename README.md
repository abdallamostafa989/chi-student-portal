# CHI Student Portal

Student portal for the Cairo Higher Institute for Engineering, Computer Science and Management (Tagamoa). Course registration with prerequisites, curriculum map, grades, sheets with submissions, a library, and an admin side. Arabic, right to left.

## Which version is the real system

**The PHP + MySQL package in this repository is the real system.** It is what you install on a server.

The GitHub Pages link is only an **interface preview**. It runs in the browser with sample data kept in that browser, with no server and no database. Use it to look at the screens, not to run the institute.

All people, marks and passwords in the package are sample data created by the installer. Replace them before real use.

## What it does

- Three programmes: Computer Science (4 years), Business Administration (4 years), Engineering (5 years, graduation project in the final year).
- A student's year is worked out from the first four digits of the student number against the academic year (set in `config.php`). Intake 2026 is year 1, 2025 is year 2, and so on.
- Prerequisites. A course cannot be registered until its prerequisite is passed (50 of 100 on a published grade). The page names the course that is missing.
- Course limit. A student can hold at most 5 current courses at a time (courses without a published grade). The server refuses the sixth with a clear message and the register button is disabled in the page. An admin assigning a course is held to the same limit.
- Curriculum map page per student.
- Admin: add and delete students, confirm fees, reset passwords, manage courses (deactivate, reactivate, delete), assign or remove a course for one student, enter and publish grades, create sheets and read submissions.
- A course that other courses depend on cannot be deactivated or deleted. A course with recorded grades cannot be deleted (deactivate it instead). A registration that has a grade cannot be removed.

## Install (XAMPP, Windows or macOS)

1. Install XAMPP with PHP 8.1 or newer and MariaDB/MySQL. Start Apache and MySQL.
2. Copy this folder to `htdocs/chi-portal`.
3. Open `http://localhost/chi-portal/setup.php`, choose an admin password (8 characters or more) and press the install button. It creates the database, the 65 courses and their prerequisites, the admin account and 130 sample students with grades.
4. Delete `setup.php` from the folder.
5. Open `http://localhost/chi-portal/`. Sign in as `admin` with the password you chose.

If your MySQL root has a password, set it before step 3 (see Configuration).

## Install (Linux, LAMP)

```
sudo apt install apache2 php php-mysql mariadb-server
sudo mysql -e "CREATE USER 'chi'@'localhost' IDENTIFIED BY 'choose-a-password'; GRANT ALL ON chi_portal.* TO 'chi'@'localhost'; GRANT CREATE ON *.* TO 'chi'@'localhost';"
sudo cp -r chi-portal /var/www/html/
export CHI_DB_USER=chi CHI_DB_PASS=choose-a-password   # or edit config.php
```

Apache needs those variables in its own environment (`SetEnv` in the site config) or put the values in `config.php`. Then open `/chi-portal/setup.php` from the same machine, install, and delete `setup.php`. `setup.php` only answers on localhost unless `CHI_ALLOW_SETUP=1` is set, which you should do only for the few minutes of a remote install.

## Configuration

`config.php` reads environment variables, with XAMPP defaults:

| Variable | Default | Meaning |
| --- | --- | --- |
| `CHI_DB_HOST` | 127.0.0.1 | database host |
| `CHI_DB_PORT` | 3306 | database port |
| `CHI_DB_NAME` | chi_portal | database name |
| `CHI_DB_USER` | root | database user |
| `CHI_DB_PASS` | empty | database password |
| `CHI_ACADEMIC_YEAR` | 2026 | academic year used to work out each student's year |
| `CHI_ALLOW_SETUP` | 0 | set to 1 to allow setup.php from another machine |

## Sample accounts

After install, students are created from `seed.json`. The username is the first letter of the name, a dot, then the student number (for example `R.2026030001`). The password is the student number. Admin username is `admin`. The full list is in `roster.csv` and `roster.pdf` (regenerate with `tools/`).

## Security

Passwords are stored with `password_hash`. Every query uses PDO prepared statements. Sessions use HttpOnly and SameSite cookies, the session id is renewed at sign-in, and every write needs a CSRF token. Admin actions are checked on the server by role. Uploads are checked for type and size. Sign-in attempts are limited per address.

## Tests

`tools/e2e_test.py` runs against a freshly installed server: admin sign-in, student sign-in, registration blocked without a prerequisite, a failing grade that keeps it blocked, a passing grade that opens it, sheet submission, CSRF and role checks, and the course controls.

```
php -S 127.0.0.1:8088 -t .
python3 tools/e2e_test.py http://127.0.0.1:8088 <admin-password>
```

## Moving to the institute's own server

Copy the folder, set the five database variables and the academic year, run `setup.php` once, delete it, serve over HTTPS, and replace the sample students by adding real ones from the admin page. Keep regular database backups.

## Files

`api.php` the API · `upload.php` file uploads · `setup.php` installer · `config.php` settings · `database.sql` schema and courses · `seed.json` sample students · `index.html`, `app.js`, `style.css` the interface · `demo.js` preview-only data layer · `docs/database.html` database notes · `tools/` generators and tests.
