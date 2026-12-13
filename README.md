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
- Bilingual interface: a button in the top bar switches the whole portal between Arabic and English, including course and department names, day names and digits. People's names and uploaded documents stay as they are.
- Admissions: a visitor without an account can apply (name, email, phone, department and a nomination letter PDF), then follow the application with the code it returns. A reviewer approves it, which sets a student number and username; the applicant then chooses their own password, and the account is created at that moment. `letter.php` serves a letter only to the reviewer.
- Weekly schedule can be printed or saved as a PDF from the schedule page, in either language.
- Admin: add and delete students, confirm fees, reset passwords, manage courses (deactivate, reactivate, delete), assign or remove a course for one student, enter and publish grades, create sheets and read submissions.
- A course that other courses depend on cannot be deactivated or deleted. A course with recorded grades cannot be deleted (deactivate it instead). A registration that has a grade cannot be removed.

## Install (XAMPP, Windows or macOS)

1. Install XAMPP with PHP 8.1 or newer and MariaDB/MySQL. Start Apache and MySQL.
2. Copy this folder to `htdocs/chi-portal`.
3. Open `http://localhost/chi-portal/setup.php`, choose a password for the doctor account and another for the TA account (8 characters or more each, and they must differ), then press the install button. It creates the database, the 65 courses and their prerequisites, both admin accounts and 130 sample students with grades.
4. Delete `setup.php` from the folder.
5. Open `http://localhost/chi-portal/`. Sign in as `admin.d` (doctor) or `admin.m` (TA) with the password you chose for that account.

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
| `CHI_APPLICATIONS` | 0 | set to 1 to open the admission intake: the apply and track links then show for every visitor |
| `CHI_APPLICATIONS_REVIEWER` | admin.d | the staff account allowed to review applications and read nomination letters |
| `CHI_APPLICATIONS_DEMO_KEY` | empty | optional key; a link carrying `?demo=KEY` opens the intake for that link alone |

## Sample accounts

After install, students are created from `seed.json`. The username is the first letter of the name, a dot, then the student number (for example `R.2026030001`). The password is the student number. The full list is in `roster.csv` and `roster.pdf` (regenerate with `tools/`).

Two admin accounts exist after install, and each has its own password set at install time:

| Account | Role | What it can do |
| --- | --- | --- |
| `admin.d` | Doctor (الدكتور) | Everything: students, sheets, course books, grades, fees, adding and deleting courses, and the admin accounts page (add, edit, disable TAs, reset their passwords) |
| `admin.m` | TA (المعيد) | Student records (add, edit, assign courses, reset passwords), sheets, course books, grades, adding courses. No access to admin accounts, fees, deleting students or deleting or deactivating courses |

The role is shown in the header as الدكتور or المعيد. The split is enforced in `api.php` on every request, not only by hiding buttons.

## Files and uploads

- Every attachment is a PDF file upload; there is no link or URL field anywhere in the package. A student submits a sheet by uploading a PDF. A sheet attachment is a PDF. A course book is a PDF.
- `upload.php` accepts PDF only, checks the `%PDF-` header and the detected MIME type, and writes `uploads/.htaccess` so nothing in that folder can execute.
- Each sheet and each course book stores the id of the admin who uploaded it, and the page shows that admin's name with the role label and the upload time.
- An admin can add a course (code, English and Arabic name, hours, department, year, optional prerequisites) and attach a book PDF to any course from the same page.

## Security

Passwords are stored with `password_hash`. Every query uses PDO prepared statements. Sessions use HttpOnly and SameSite cookies, the session id is renewed at sign-in, and every write needs a CSRF token. Admin actions are checked on the server by role. Uploads are checked for type and size. Sign-in attempts are limited per address.

## Tests

`tools/e2e_test.py` runs against a freshly installed server: admin sign-in, student sign-in, registration blocked without a prerequisite, a failing grade that keeps it blocked, a passing grade that opens it, sheet submission, CSRF and role checks, and the course controls.

`tools/e2e_roles.py` covers the two admin roles and the upload rules: doctor and TA sign-in, every TA refusal, TA work that is allowed, PDF-only uploads, the uploader name and role on sheets and books, adding a course, and a disabled TA being unable to sign in.

```
php -S 127.0.0.1:8088 -t .
python3 tools/e2e_test.py http://127.0.0.1:8088 <admin-password>
```

## Moving to the institute's own server

Copy the folder, set the five database variables and the academic year, run `setup.php` once, delete it, serve over HTTPS, and replace the sample students by adding real ones from the admin page. Keep regular database backups.

## Files

`api.php` the API · `applications.php` the admission applications API · `letter.php` serves a nomination letter to the reviewer only · `upload.php` file uploads · `setup.php` installer · `config.php` settings · `database.sql` schema and courses · `seed.json` sample students · `index.html`, `app.js`, `style.css`, `i18n.js` the interface and its Arabic/English dictionary · `docs/database.html` database notes · `tools/` generators and tests.

## Doctors, TAs and the weekly timetable

- Each department has three doctor accounts. Every course has one owning doctor and one TA.
- A doctor manages only his own courses and sees only the students registered in them. A TA has the same student scope, limited to the courses he is attached to.
- The `schedules` table holds each course's lecture (held by the doctor) and section (held by the TA): day of week, start and end time, place and holder.
- `slots.php` builds the weekly timetable: Sunday to Thursday, 09:00-17:00, a two-hour lecture and a one-hour section for every course, never on the same day, with no clash for any student or any holder. `setup.php` calls it on a fresh install.
- Every write is checked on the server: posting a sheet, a book, a grade or a schedule for a course outside the signed-in staff member's own courses returns 403, and only a doctor can add a lecture.
