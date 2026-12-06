# CHI Student Portal — Software Engineering project

An unofficial student portal built as a university project for the Cairo Higher Institute for
Engineering, Computer Science and Management. Course registration, study references and grades
for five computer-science courses, with a separate admin side that can create student accounts
and publish results.

All people, marks and course codes in this project are examples. It is not connected to the
institute's real systems.

## What is in the project

| File | What it is |
| --- | --- |
| `index.html` | The page shell. Loads the stylesheet and the two scripts. |
| `style.css` | All styling, written mobile-first (phone widths first, desktop after). |
| `app.js` | The interface: screens, forms, calls to the server, and the fallback demo mode. |
| `demo.js` | Browser-only demo storage, used when there is no PHP server behind the page. |
| `api.php` | The JSON endpoint. Handles login, registration, grades and admin actions. |
| `config.php` | Database connection settings. |
| `database.sql` | Creates the database, five tables and the five courses. |
| `setup.php` | One-time local setup. Creates the admin and 10 fictional students with hashed passwords. |
| `network.pdf` … `web.pdf` | Short study notes for the five courses, opened from the library screen. |

## Two ways to run it

### 1. Quick look (no server)

Open `index.html` directly, or use the GitHub Pages link. The page cannot reach PHP there, so it
falls back to the browser demo: data lives in this browser only, and two demo buttons appear on
the login screen. Good for showing the interface; nothing is shared between devices.

### 2. Full version (PHP + MySQL, the real one)

Needs XAMPP (or any Apache + PHP 8 + MySQL/MariaDB install).

1. Copy the project folder into `htdocs`, for example `C:\xampp\htdocs\chi-portal`.
2. Start Apache and MySQL from the XAMPP control panel.
3. Open <http://localhost/phpmyadmin>, go to **Import**, choose `database.sql`, and run it.
   This creates the database `chi_portal`, its tables and the five courses.
4. If your MySQL root user has a password, put it in `config.php`. The defaults are the XAMPP
   ones: user `root`, empty password.
5. Open <http://localhost/chi-portal/setup.php> and choose two passwords: one for the admin
   account and one shared by the ten sample students. They are hashed with `password_hash()`
   before they are stored. Nothing is written in the SQL file itself, so the project never
   ships a known password.
6. Sign in at <http://localhost/chi-portal/> with `admin@example.test` or
   `student1@example.test` and the passwords you just chose.
7. Delete `setup.php` when you are done. It refuses to run twice, but there is no reason to
   leave it on a server.

## Accounts

- Admin: `admin@example.test`
- Sample students: `student1@example.test` to `student10@example.test`,
  student numbers `2024030001` to `2024030010`. All ten share the sample password you chose.
- Students can also sign in with their student number instead of the email.

## Database design

```
users(id, student_number, name, email, password_hash, role, created_at)
courses(id, code, name, arabic, hours, icon, book)
registrations(student_id, course_id, registered_at)   PK(student_id, course_id)
grades(student_id, course_id, coursework, final_exam, published, updated_at)
       PK(student_id, course_id)  FK -> registrations
login_attempts(address_hash, attempts, window_start)
```

- `registrations` is a junction table: one row per student per course. The primary key stops
  the same course being registered twice, so the database enforces the rule instead of the page.
- `grades` points at `registrations`, not at `users`. A mark cannot exist for a course the
  student never registered, and deleting a registration removes its marks.
- `CHECK` constraints keep coursework between 0 and 30 and the final exam between 0 and 70.
- `login_attempts` counts failed sign-ins per address; ten in fifteen minutes are refused.

## Security decisions

- Every query is a prepared statement with bound values.
- Every state-changing request carries a CSRF token that is compared with `hash_equals`.
- Passwords are stored with `password_hash()` (bcrypt) and checked with `password_verify()`.
- The session cookie is `HttpOnly` and `SameSite=Strict`, and the session id is regenerated on
  sign-in.
- Authorisation is checked on the server in each action (`needRole`), so hiding a button is
  never the only protection.
- All output in the page is escaped before it reaches the DOM.

## Notes

- The institute name and logo are used for a course project only. This is not an official
  institute system.
- Course codes, credit hours and the 30/70 split are examples chosen for the project.
