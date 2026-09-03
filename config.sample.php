<?php

return [
    'tenant_id' => 'YOUR_TENANT_ID',
    'client_id' => 'YOUR_CLIENT_ID',
    'client_secret' => 'YOUR_CLIENT_SECRET',

    // Windows timezone name used by Graph API's "Prefer" header
    'timezone' => 'SE Asia Standard Time',

    // Jam operasional yang ditampilkan di grid (24h format)
    'day_start' => '07:00',
    'day_end' => '19:00',

    // Auto-refresh dashboard (ms)
    'refresh_interval_ms' => 60000,

    'rooms' => [
        ['id' => 'RuangMeetingProfesional@gos.co.id', 'name' => 'Ruang Meeting Profesional - Lobby'],
        ['id' => 'RuangMeetingResource@gos.co.id', 'name' => 'Ruang Meeting Resource - Lantai 1'],
        ['id' => 'RuangMeetingLOwnership@gos.co.id', 'name' => 'Ruang Meeting Ownership - Lantai 2'],
        ['id' => 'RuangMeetingUnique@gos.co.id', 'name' => 'Ruang Meeting Unique - Lantai 3'],
    ],
];
