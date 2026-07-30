<?php
/**
 * send_feedback.php
 *
 * Receives a JSON POST from FeedbackModal.js and emails the answers
 * to the configured address using PHP's built-in mail() function.
 *
 * SETUP
 * -----
 * 1. Set $config['to'] to match feedback.emailTo in game.config.js.
 * 2. Set $config['from'] to a valid address on your hosting domain
 *    (many shared hosts reject mail from unrecognised senders).
 * 3. Deploy this file alongside index.html on a PHP-capable server.
 *
 * NOTE: PHP's mail() relies on the server's local MTA (Sendmail /
 * Postfix). For more reliable delivery — especially on VPS or cloud
 * hosts — swap in PHPMailer with SMTP credentials instead.
 *
 * Accepts:  POST  application/json
 * Returns:  JSON  { "success": true }  |  { "success": false, "error": "..." }
 */

// -----------------------------------------------------------------------
// Configuration — keep in sync with game.config.js → feedback.emailTo
// -----------------------------------------------------------------------
$config = [
    'to'      => 'you@example.com',         // recipient address
    'from'    => 'noreply@yourdomain.com',   // sender shown in email headers
    'subject' => 'Game Feedback',            // email subject line
];

// -----------------------------------------------------------------------
// CORS — allow same-origin requests (adjust if game is on a subdomain)
// -----------------------------------------------------------------------
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// -----------------------------------------------------------------------
// Only accept POST
// -----------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed.']);
    exit;
}

// -----------------------------------------------------------------------
// Read and validate the JSON body
// -----------------------------------------------------------------------
$raw  = file_get_contents('php://input');
$body = json_decode($raw, true);

if (!$body || !isset($body['answers']) || !is_array($body['answers'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid or missing answers payload.']);
    exit;
}

$gameName = isset($body['gameName']) ? trim(strip_tags($body['gameName'])) : 'Unknown Game';
$answers  = $body['answers'];

// -----------------------------------------------------------------------
// Build the email body
// -----------------------------------------------------------------------
$lines   = [];
$lines[] = "Feedback received for: {$gameName}";
$lines[] = "Submitted: " . date('Y-m-d H:i:s T');
$lines[] = str_repeat('-', 48);
$lines[] = '';

foreach ($answers as $a) {
    if (!isset($a['questionId'], $a['label'])) continue;

    $label = trim(strip_tags($a['label']));
    $value = isset($a['value']) && $a['value'] !== null
        ? trim(strip_tags((string) $a['value']))
        : '(no answer)';

    $lines[] = $label;
    $lines[] = "  -> {$value}";
    $lines[] = '';
}

$emailBody = implode("\n", $lines);

// -----------------------------------------------------------------------
// Send
// -----------------------------------------------------------------------
$headers  = "From: {$config['from']}\r\n";
$headers .= "Reply-To: {$config['from']}\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "X-Mailer: PHP/" . phpversion();

$subject = "[Feedback] {$gameName} — {$config['subject']}";

$sent = mail($config['to'], $subject, $emailBody, $headers);

if ($sent) {
    echo json_encode(['success' => true]);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'mail() failed. Check server MTA configuration.']);
}
