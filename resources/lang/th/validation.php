<?php

return [
    'required' => 'กรุณาระบุ:attribute',
    'string' => ':attributeต้องเป็นข้อความ',
    'integer' => ':attributeต้องเป็นจำนวนเต็ม',
    'array' => 'รูปแบบ:attributeไม่ถูกต้อง',
    'list' => 'รูปแบบ:attributeไม่ถูกต้อง',
    'email' => 'กรุณาระบุอีเมลให้ถูกต้อง',
    'unique' => ':attributeนี้ถูกใช้งานแล้ว',
    'distinct' => ':attributeซ้ำกับรายการอื่น',
    'confirmed' => 'รหัสผ่านที่ยืนยันไม่ตรงกัน',
    'current_password' => 'รหัสผ่านปัจจุบันไม่ถูกต้อง',
    'missing' => 'แก้ไข:attributeไม่ได้ เนื่องจากมีผู้จับฉลากแล้ว',
    'prohibited' => 'ไม่อนุญาตให้ระบุ:attribute',
    'max' => [
        'string' => ':attributeต้องยาวไม่เกิน :max ตัวอักษร',
        'numeric' => ':attributeต้องไม่เกิน :max',
    ],
    'min' => [
        'string' => ':attributeต้องยาวอย่างน้อย :min ตัวอักษร',
        'numeric' => ':attributeต้องมีค่าอย่างน้อย :min',
        'array' => 'กรุณาระบุ:attributeอย่างน้อย :min รายการ',
    ],
    'between' => ['numeric' => ':attributeต้องอยู่ระหว่าง :min ถึง :max'],
    'password' => [
        'letters' => 'รหัสผ่านต้องมีตัวอักษรอย่างน้อยหนึ่งตัว',
        'mixed' => 'รหัสผ่านต้องมีทั้งตัวพิมพ์เล็กและตัวพิมพ์ใหญ่',
        'numbers' => 'รหัสผ่านต้องมีตัวเลขอย่างน้อยหนึ่งตัว',
        'symbols' => 'รหัสผ่านต้องมีสัญลักษณ์อย่างน้อยหนึ่งตัว',
        'uncompromised' => 'รหัสผ่านนี้เคยปรากฏในข้อมูลที่รั่วไหล กรุณาใช้รหัสผ่านอื่น',
    ],
    'custom' => [
        'prizes' => ['required' => 'กรุณาเพิ่มรางวัลอย่างน้อย 1 รายการ'],
    ],
    'attributes' => [
        'name' => 'ชื่อ', 'email' => 'อีเมล', 'login' => 'ชื่อบัญชี',
        'password' => 'รหัสผ่าน', 'current_password' => 'รหัสผ่านปัจจุบัน',
        'password_confirmation' => 'การยืนยันรหัสผ่าน', 'remember' => 'การจดจำบัญชี',
        'starts_at' => 'วันและเวลาเริ่มกิจกรรม', 'miss' => 'ข้อความเมื่อไม่ได้รางวัล',
        'codes' => 'รหัสพนักงาน', 'codes.*' => 'รหัสพนักงาน',
        'prizes' => 'รายการรางวัล', 'prizes.*' => 'รายการรางวัล',
        'prizes.*.name' => 'ชื่อรางวัล', 'prizes.*.quantity' => 'จำนวนรางวัล', 'prizes.*.id' => 'รหัสรางวัล',
        'card' => 'เลขใบฉลาก',
    ],
];
