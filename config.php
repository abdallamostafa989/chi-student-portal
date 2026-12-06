<?php
declare(strict_types=1);
// Local defaults match XAMPP. Use environment variables outside a local machine.
return [
    'host' => getenv('CHI_DB_HOST') ?: '127.0.0.1',
    'port' => getenv('CHI_DB_PORT') ?: '3306',
    'name' => getenv('CHI_DB_NAME') ?: 'chi_portal',
    'user' => getenv('CHI_DB_USER') ?: 'root',
    'pass' => getenv('CHI_DB_PASS') ?: '',
    // Academic year used to derive each student's year from the student-number prefix.
    'academic_year' => (int)(getenv('CHI_ACADEMIC_YEAR') ?: 2026),
    'allow_setup' => getenv('CHI_ALLOW_SETUP') === '1',
];
