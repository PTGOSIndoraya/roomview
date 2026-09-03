<?php
$config = require __DIR__ . '/config.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Monitoring Ruang Meeting</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>

<header class="topbar">
    <div class="topbar-brand">
        <span class="topbar-dot"></span>
        <h1>Monitoring Ruang Meeting</h1>
    </div>
    <div class="topbar-controls">
        <div class="date-nav">
            <button id="prevDay" class="btn btn-icon" aria-label="Hari sebelumnya">&lsaquo;</button>
            <input type="date" id="datePicker">
            <button id="nextDay" class="btn btn-icon" aria-label="Hari berikutnya">&rsaquo;</button>
        </div>
        <button id="todayBtn" class="btn btn-primary">Hari ini</button>
        <span id="lastUpdated" class="last-updated"></span>
    </div>
</header>

<main>
    <div id="statusBar" class="status-bar"></div>
    <div id="calendarWrap" class="calendar-wrap">
        <div class="calendar-scroll-x">
            <div class="calendar-header">
                <div class="time-col-header"></div>
                <div id="roomHeaders" class="room-headers"></div>
            </div>
            <div class="calendar-body-scroll">
                <div class="calendar-body">
                    <div id="timeCol" class="time-col"></div>
                    <div id="roomColumns" class="room-columns"></div>
                </div>
            </div>
        </div>
    </div>
</main>

<div id="eventModalOverlay" class="modal-overlay" hidden>
    <div class="modal-box">
        <button id="modalClose" class="modal-close">&times;</button>
        <div id="modalBody"></div>
    </div>
</div>

<script>
    window.APP_CONFIG = {
        refreshIntervalMs: <?= (int) $config['refresh_interval_ms'] ?>,
        dayStart: <?= json_encode($config['day_start']) ?>,
        dayEnd: <?= json_encode($config['day_end']) ?>
    };
</script>
<script src="assets/app.js"></script>
</body>
</html>
