<?php
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];

function read_orders() {
  if (!file_exists(ORDERS_FILE)) return array();
  $data = json_decode(file_get_contents(ORDERS_FILE), true);
  return is_array($data) ? $data : array();
}

function write_orders($orders) {
  file_put_contents(ORDERS_FILE, json_encode($orders, JSON_PRETTY_PRINT), LOCK_EX);
}

if ($method === 'GET') {
  if (empty($_SESSION['lumicha_admin'])) {
    send_json(array('ok' => false, 'error' => 'Unauthorized'), 401);
  }
  send_json(read_orders());
}

if ($method === 'POST') {
  $body = json_decode(file_get_contents('php://input'), true);
  if (!is_array($body)) send_json(array('ok' => false, 'error' => 'Invalid JSON'), 400);

  $action = isset($_GET['action']) ? $_GET['action'] : 'create';

  if ($action === 'status') {
    if (empty($_SESSION['lumicha_admin'])) {
      send_json(array('ok' => false, 'error' => 'Unauthorized'), 401);
    }
    $id = isset($body['id']) ? $body['id'] : '';
    $status = isset($body['status']) ? $body['status'] : 'Pending';
    $orders = read_orders();
    $found = false;
    for ($i = 0; $i < count($orders); $i++) {
      if ($orders[$i]['id'] === $id) {
        $orders[$i]['status'] = $status;
        $found = true;
        break;
      }
    }
    if (!$found) send_json(array('ok' => false, 'error' => 'Order not found'), 404);
    write_orders($orders);
    send_json(array('ok' => true));
  }

  $customer = trim(isset($body['customerName']) ? $body['customerName'] : '');
  $phone = trim(isset($body['phone']) ? $body['phone'] : '');
  $payment = trim(isset($body['paymentMethod']) ? $body['paymentMethod'] : 'COD');
  $items = isset($body['items']) && is_array($body['items']) ? $body['items'] : array();

  if ($customer === '' || $phone === '' || count($items) === 0) {
    send_json(array('ok' => false, 'error' => 'Name, phone, and at least one item are required.'), 400);
  }

  $allowed = array('Maya', 'GCash', 'Card', 'COD');
  if (!in_array($payment, $allowed)) $payment = 'COD';

  $total = 0;
  foreach ($items as $it) {
    $total += floatval(isset($it['price']) ? $it['price'] : 0) * intval(isset($it['qty']) ? $it['qty'] : 1);
  }

  $order = array(
    'id' => 'LUM-' . date('Ymd') . '-' . rand(100, 999),
    'createdAt' => date('Y-m-d H:i'),
    'customerName' => $customer,
    'phone' => $phone,
    'fulfillment' => isset($body['fulfillment']) ? $body['fulfillment'] : 'Pickup',
    'address' => isset($body['address']) ? trim($body['address']) : '',
    'notes' => isset($body['notes']) ? trim($body['notes']) : '',
    'paymentMethod' => $payment,
    'paymentRef' => isset($body['paymentRef']) ? trim($body['paymentRef']) : '',
    'items' => $items,
    'total' => $total,
    'status' => 'Pending'
  );

  $orders = read_orders();
  array_unshift($orders, $order);
  write_orders($orders);
  send_json(array('ok' => true, 'order' => $order));
}

send_json(array('ok' => false, 'error' => 'Method not allowed'), 405);
