# CHI Student Portal — Software Engineering project

An unofficial student portal built as a university project for the Cairo Higher Institute for Engineering, Computer Science and Management. Three departments, course registration, sheets with submissions, study references and grades, plus an admin side.

All people, marks and course codes in this project are examples. It is not connected to the institute's real systems.

## Departments and subjects

| Department | Subjects |
| --- | --- |
| Computer Science (حاسبات) | NET301 Network, DB301 Database, LOG301 Logic, SE301 Software, WEB301 Web |
| Management (إدارة) | MGT301 Management, ACC301 Accounting, MKT301 Marketing, STA301 Statistics, LAW301 Business Law |
| Engineering (هندسة) | MTH201 Mathematics, ELE201 Circuits, MEC201 Mechanics, EDG201 Drawing, THM201 Thermodynamics |

A student only sees the subjects, sheets and grades of their own department.

## Demo accounts

| Who | Username | Password |
| --- | --- | --- |
| Administrator | `admin` | `admin123` |
| Student | first letter of the name + `.` + student number, e.g. `A.2024030001` | the student number itself |

Seeded students, one row per department, IDs 2024030001 to 2024030010:

| ID | Username | Name | Department | Fees |
| --- | --- | --- | --- | --- |
| 2024030001 | A.2024030001 | Ahmed Hassan | Computer Science | active |
| 2024030002 | M.2024030002 | Mona Adel | Computer Science | active |
| 2024030003 | K.2024030003 | Karim Fouad | Computer Science | active |
| 2024030004 | S.2024030004 | Salma Nabil | Computer Science | active |
| 2024030005 | Y.2024030005 | Youssef Hany | Management | active |
| 2024030006 | N.2024030006 | Nour El Sayed | Management | active |
| 2024030007 | O.2024030007 | Omar Tarek | Management | active |
| 2024030008 | H.2024030008 | Hana Mostafa | Engineering | active |
| 2024030009 | Z.2024030009 | Ziad Ashraf | Engineering | active |
| 2024030010 | A.2024030010 | Aya Sherif | Engineering | waiting for the fees confirmation |

## Accounts and fees

A visitor can create an account from the login page. The system issues the next student number, builds the username the same way, and sets the password to the new number. The account starts as `unpaid`: it appears in the admin's **طلبات ومصاريف** list, and the student is held on a fees screen until the admin confirms payment. After the confirmation the student presses **دفع المصاريف** once, the account becomes `active`, and normal access starts. The admin can also change any student's password.

## Sheets

The admin creates a sheet with a title, subject, due date, description, and either an attached file (PHP version) or a link. Students of that department see it and submit a link, a note, or a file before the due date, and can update the submission until then. The admin sees, per sheet, how many students submitted and each student's submission.

## What is in the project

| File | What it is |
| --- | --- |
| `index.html` | The page shell. Loads the stylesheet and the two scripts. |
| `style.css` | All styling, written mobile-first (phone widths first, desktop after). |
| `app.js` | The interface: screens, forms, calls to the server, and the fallback demo mode. |
| `demo.js` | Browser-only demo storage, used when there is no PHP server behind the page. |
| `api.php` | JSON endpoints: login, signup, fees, registration, sheets, grades, admin actions. |
| `upload.php` | File upload for sheet attachments and student submissions. |
| `config.php` | Database connection settings. |
| `database.sql` | Schema, constraints, the fifteen subjects and the demo sheets. |
| `setup.php` | Creates the fictional accounts and their password hashes. |
| `books/*.pdf` | The five Computer Science study notes behind the library. |

## Running it

**Online demo.** The published copy runs `demo.js` in the browser, so everything works without a server and the data stays in that browser. A notice at the top of every page says which mode is running.

**Local, with the real database.** Drop the folder in `htdocs`, create a database in phpMyAdmin, import `database.sql`, copy `config.php` settings for your machine, open `setup.php` once, then open `index.html`. PHP 8.1 or newer and MySQL/MariaDB are enough. Delete `setup.php` before putting it on a public server, and give the `uploads` folder write permission.

## Known limits

- The library holds five short notes written for the project, and they cover the Computer Science subjects only.
- One administrator role; no lecturer accounts.
- No email verification or password reset; both need a mail server.
- File upload works in the PHP version only; the browser demo takes a link and a note.
