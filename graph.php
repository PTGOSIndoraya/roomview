<?php

function graph_get_access_token(array $config): string
{
    $cacheFile = __DIR__ . '/storage/token.cache.json';

    if (is_file($cacheFile)) {
        $cached = json_decode(file_get_contents($cacheFile), true);
        if (is_array($cached) && ($cached['expires_at'] ?? 0) > time() + 60) {
            return $cached['access_token'];
        }
    }

    $url = "https://login.microsoftonline.com/{$config['tenant_id']}/oauth2/v2.0/token";
    $body = http_build_query([
        'grant_type' => 'client_credentials',
        'client_id' => $config['client_id'],
        'client_secret' => $config['client_secret'],
        'scope' => 'https://graph.microsoft.com/.default',
    ]);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
    ]);
    $response = curl_exec($ch);
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        throw new RuntimeException('Token request failed: ' . $error);
    }
    curl_close($ch);

    $data = json_decode($response, true);
    if (!isset($data['access_token'])) {
        throw new RuntimeException('Token request failed: ' . ($data['error_description'] ?? $response));
    }

    $storageDir = dirname($cacheFile);
    if (!is_dir($storageDir)) {
        mkdir($storageDir, 0777, true);
    }
    file_put_contents($cacheFile, json_encode([
        'access_token' => $data['access_token'],
        'expires_at' => time() + (int) $data['expires_in'],
    ]));

    return $data['access_token'];
}

function graph_get_room_events(string $roomEmail, string $accessToken, string $start, string $end, string $timezone): array
{
    $url = 'https://graph.microsoft.com/v1.0/users/' . rawurlencode($roomEmail) . '/calendarView?' . http_build_query([
        'startDateTime' => $start,
        'endDateTime' => $end,
        '$orderby' => 'start/dateTime',
        '$top' => 250,
    ]);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $accessToken,
            'Prefer: outlook.timezone="' . $timezone . '"',
        ],
    ]);
    $response = curl_exec($ch);
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        throw new RuntimeException("Graph request failed for {$roomEmail}: " . $error);
    }
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $data = json_decode($response, true);
    if ($status >= 400) {
        throw new RuntimeException("Graph API error for {$roomEmail} (HTTP {$status}): " . ($data['error']['message'] ?? $response));
    }

    return $data['value'] ?? [];
}
