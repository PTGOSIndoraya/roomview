<?php

header('Content-Type: application/json');

$config = require __DIR__ . '/../config.php';
require __DIR__ . '/../graph.php';

$date = $_GET['date'] ?? date('Y-m-d');
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid date format, expected YYYY-MM-DD']);
    exit;
}

$start = $date . 'T00:00:00';
$end = $date . 'T23:59:59';

try {
    $token = graph_get_access_token($config);

    $rooms = [];
    foreach ($config['rooms'] as $room) {
        $events = [];
        foreach (graph_get_room_events($room['id'], $token, $start, $end, $config['timezone']) as $ev) {
            if (($ev['isCancelled'] ?? false) === true) {
                continue;
            }
            $attendees = [];
            foreach ($ev['attendees'] ?? [] as $attendee) {
                $attendees[] = [
                    'name' => $attendee['emailAddress']['name'] ?? $attendee['emailAddress']['address'] ?? 'Unknown',
                    'response' => $attendee['status']['response'] ?? 'none',
                ];
            }

            $events[] = [
                'id' => $ev['id'],
                'title' => $ev['subject'] !== '' ? $ev['subject'] : '(Tanpa judul)',
                'organizer' => $ev['organizer']['emailAddress']['name'] ?? null,
                'start' => $ev['start']['dateTime'],
                'end' => $ev['end']['dateTime'],
                'location' => $ev['location']['displayName'] ?? null,
                'bodyPreview' => trim($ev['bodyPreview'] ?? ''),
                'attendees' => $attendees,
            ];
        }
        $rooms[] = [
            'id' => $room['id'],
            'name' => $room['name'],
            'events' => $events,
        ];
    }

    echo json_encode([
        'date' => $date,
        'day_start' => $config['day_start'],
        'day_end' => $config['day_end'],
        'server_time' => date('Y-m-d\TH:i:s'),
        'rooms' => $rooms,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
