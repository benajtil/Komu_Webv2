<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$user = getAuthenticatedUserOrFail();
$input = json_decode(file_get_contents("php://input"), true) ?? [];

$postId = (int)($input["post_id"] ?? 0);
$reason = trim($input["reason"] ?? "");
$details = trim($input["details"] ?? "");

$allowedReasons = [
    "spam",
    "harassment",
    "hate_speech",
    "false_information",
    "violence",
    "nudity",
    "impersonation",
    "other",
];

if ($postId <= 0 || $reason === "") {
    jsonResponse(false, "post_id and reason are required", null, 400);
}

if (!in_array($reason, $allowedReasons, true)) {
    jsonResponse(false, "Invalid report reason", null, 400);
}

try {
    $postStmt = $pdo->prepare("
        SELECT id, user_id
        FROM posts
        WHERE id = :post_id
          AND status = 'active'
        LIMIT 1
    ");
    $postStmt->execute(["post_id" => $postId]);
    $post = $postStmt->fetch(PDO::FETCH_ASSOC);

    if (!$post) {
        jsonResponse(false, "Post not found", null, 404);
    }

    if ((int)$post["user_id"] === (int)$user["id"]) {
        jsonResponse(false, "You cannot report your own post", null, 400);
    }

    $checkStmt = $pdo->prepare("
        SELECT id
        FROM post_reports
        WHERE post_id = :post_id
          AND reported_by = :reported_by
        LIMIT 1
    ");
    $checkStmt->execute([
        "post_id" => $postId,
        "reported_by" => (int)$user["id"],
    ]);

    if ($checkStmt->fetch(PDO::FETCH_ASSOC)) {
        jsonResponse(false, "You already reported this post", null, 409);
    }

    $stmt = $pdo->prepare("
        INSERT INTO post_reports (post_id, reported_by, reason, details, status)
        VALUES (:post_id, :reported_by, :reason, :details, 'pending')
        RETURNING id
    ");

    $stmt->execute([
        "post_id" => $postId,
        "reported_by" => (int)$user["id"],
        "reason" => $reason,
        "details" => $details !== "" ? $details : null,
    ]);

    $reportId = $stmt->fetchColumn();

    jsonResponse(true, "Post reported successfully", [
        "report_id" => (int)$reportId,
        "post_id" => $postId,
    ], 201);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to report post", $e->getMessage(), 500);
}