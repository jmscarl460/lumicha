<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  send_json(array('ok' => false, 'error' => 'Method not allowed'), 405);
}

$body = json_decode(file_get_contents('php://input'), true);
$name = trim(isset($body['name']) ? $body['name'] : '');
$contact = trim(isset($body['contact']) ? $body['contact'] : '');
$message = trim(isset($body['message']) ? $body['message'] : '');

if ($name === '' || $contact === '' || $message === '') {
  send_json(array('ok' => false, 'error' => 'Please complete all fields.'), 400);
}

$subject = 'Lumicha Cafe Collab Inquiry from ' . $name;
$text = "Name / Brand: $name\nContact: $contact\n\nMessage:\n$message\n";
$headers = "From: noreply@lumichacafe.com\r\nContent-Type: text/plain; charset=UTF-8";

$sent = @mail(COLLAB_EMAIL, $subject, $text, $headers);
send_json(array('ok' => true, 'mailed' => $sent));
