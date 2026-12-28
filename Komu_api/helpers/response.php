<?php

function jsonResponse($success, $message, $data = null, $statusCode = 200)
{
    if (!headers_sent()) {
        header("Content-Type: application/json; charset=UTF-8");
    }

    http_response_code((int) $statusCode);

    echo json_encode([
        "success" => (bool) $success,
        "message" => (string) $message,
        "data" => $data
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    exit;
}