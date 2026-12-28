<?php
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($method === 'GET' && $action === 'session') {
  send_json(array('authenticated' => !empty($_SESSION['lumicha_admin'])));
}

if ($method === 'POST' && $action === 'login') {
  $body = json_decode(file_get_contents('php://input'), true);
  $pin = isset($body['pin']) ? $body['pin'] : '';
  if (hash_equals(ADMIN_PASSWORD, $pin)) {
    $_SESSION['lumicha_admin'] = true;
    send_json(array('ok' => true));
  }
  send_json(array('ok' => false, 'error' => 'Incorrect PIN.'), 401);
}

if ($method === 'POST' && $action === 'logout') {
  $_SESSION = array();
  session_destroy();
  send_json(array('ok' => true));
}

if ($method === 'GET') {
  if (!file_exists(STORE_FILE)) {
    send_json(array('error' => 'Store file missing'), 404);
  }
  header('Content-Type: application/json; charset=UTF-8');
  readfile(STORE_FILE);
  exit;
}

if ($method === 'POST') {
  if (empty($_SESSION['lumicha_admin'])) {
    send_json(array('ok' => false, 'error' => 'Unauthorized'), 401);
  }
  $raw = file_get_contents('php://input');
  $decoded = json_decode($raw, true);
  if (!is_array($decoded) || !isset($decoded['hours']) || !isset($decoded['menu'])) {
    send_json(array('ok' => false, 'error' => 'Invalid payload'), 400);
  }
  if (!isset($decoded['dateOverrides']) || !is_array($decoded['dateOverrides'])) {
    $decoded['dateOverrides'] = array();
  }
  file_put_contents(STORE_FILE, json_encode($decoded, JSON_PRETTY_PRINT), LOCK_EX);
  send_json(array('ok' => true));
}

send_json(array('error' => 'Unsupported request'), 405);
