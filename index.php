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
<link rel="stylesheet" href="assets/style.css?v=<?= filemtime(__DIR__ . '/assets/style.css') ?>">
</head>
<body>

<header class="topbar">
    <div class="topbar-top">
        <div class="topbar-brand">
            <span class="topbar-dot"></span>
            <h1>Monitoring Ruang Meeting</h1>
        </div>
        <div class="topbar-top-right">
            <div class="view-switch" role="tablist" aria-label="Ganti tampilan">
                <button data-view="day" class="active">Hari</button>
                <button data-view="week">Minggu</button>
                <button data-view="month">Bulan</button>
            </div>
            <span id="lastUpdated" class="last-updated"></span>
            <button id="todayBtn" class="btn btn-primary">Hari ini</button>
        </div>
    </div>

    <div class="date-hero">
        <button id="prevDay" class="date-nav-btn" aria-label="Sebelumnya">&lsaquo;</button>
        <button id="dateTrigger" class="date-display" aria-label="Pilih tanggal">
            <span class="date-weekday" id="dateWeekday">Senin</span>
            <span class="date-full-row">
                <span class="date-full" id="dateFull">1 Januari 2026</span>
                <span class="date-relative" id="dateRelative" hidden></span>
            </span>
        </button>
        <button id="nextDay" class="date-nav-btn" aria-label="Berikutnya">&rsaquo;</button>
        <input type="date" id="datePicker" class="date-input-hidden">
    </div>
</header>

<main>
    <div id="errorBanner"></div>
    <div id="roomLegend" class="room-legend" hidden></div>

    <section id="panel-day" class="view-panel active">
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
    </section>

    <section id="panel-week" class="view-panel">
        <div class="week-wrap">
            <div class="week-scroll">
                <div id="weekGrid" class="week-grid"></div>
            </div>
        </div>
    </section>

    <section id="panel-month" class="view-panel">
        <div class="month-wrap">
            <div class="month-dow">
                <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span>
            </div>
            <div id="monthGrid" class="month-grid"></div>
        </div>
    </section>
</main>

<div id="eventModalOverlay" class="modal-overlay" hidden>
    <div class="modal-box">
        <button id="modalClose" class="modal-close">&times;</button>
        <div id="modalBody"></div>
    </div>
</div>

<div id="dayModalOverlay" class="modal-overlay" hidden>
    <div class="modal-box">
        <button id="dayModalClose" class="modal-close">&times;</button>
        <div id="dayModalBody"></div>
    </div>
</div>

<script>
    window.APP_CONFIG = {
        refreshIntervalMs: <?= (int) $config['refresh_interval_ms'] ?>,
        dayStart: <?= json_encode($config['day_start']) ?>,
        dayEnd: <?= json_encode($config['day_end']) ?>
    };
</script>
<script src="assets/app.js?v=<?= filemtime(__DIR__ . '/assets/app.js') ?>"></script>
</body>
</html>
