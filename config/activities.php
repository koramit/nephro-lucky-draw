<?php

return [
    'admins' => array_map('trim', explode(',', (string) env('ACTIVITY_ADMIN_EMPLOYEE_IDS', ''))),
];
