<?php
// Lumicha Cafe Backend Config
// Replace ADMIN_PASSWORD_HASH with password_hash("your-new-password", PASSWORD_DEFAULT)
define('STORE_FILE', __DIR__ . '/../data/store.json');
define('COLLAB_EMAIL', 'hello@lumichacafe.com');
define('ADMIN_PASSWORD', 'lumicha2026'); // Change immediately before deploying live
session_start();

function send_json($data, $status = 200) {
  http_response_code($status);
  header('Content-Type: application/json; charset=UTF-8');
  header('Cache-Control: no-store');
  echo json_encode($data);
  exit;
}
define('ORDERS_FILE', __DIR__ . '/../data/orders.json');
