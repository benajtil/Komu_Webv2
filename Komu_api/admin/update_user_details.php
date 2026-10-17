<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";

$currentUser = getAuthenticatedUserOrFail();
$scope = getManagementScope($currentUser);

if (!$scope["allowed"]) {
    jsonResponse(false, "Forbidden", null, 403);
}

$userId = (int) ($_GET["user_id"] ?? 0);
if ($userId <= 0) {
    jsonResponse(false, "user_id is required", null, 400);
}

try {
    $targetStmt = $pdo->prepare("
        SELECT u.*, p.name AS province_name, m.name AS municipality_name, b.name AS barangay_name
        FROM users u
        LEFT JOIN provinces p ON u.province_id = p.id
        LEFT JOIN municipalities m ON u.municipality_id = m.id
        LEFT JOIN barangays b ON u.barangay_id = b.id
        WHERE u.id = :user_id
        LIMIT 1
    ");
    $targetStmt->execute(["user_id" => $userId]);
    $targetUser = $targetStmt->fetch(PDO::FETCH_ASSOC);

    if (!$targetUser) {
        jsonResponse(false, "User not found", null, 404);
    }
    if (!targetUserWithinScope($scope, $targetUser)) {
        jsonResponse(false, "Forbidden", null, 403);
    }

    $postsStmt = $pdo->prepare("SELECT id, title, content, post_type, created_at FROM posts WHERE user_id = :user_id AND status = 'active' ORDER BY created_at DESC LIMIT 20");
    $postsStmt->execute(["user_id" => $userId]);

    $commentsStmt = $pdo->prepare("SELECT id, post_id, content, is_highlighted, created_at FROM comments WHERE user_id = :user_id AND status = 'active' ORDER BY created_at DESC LIMIT 20");
    $commentsStmt->execute(["user_id" => $userId]);

    $verificationStmt = $pdo->prepare("
        SELECT uv.id, uv.action, uv.reviewer_role, uv.remarks, uv.created_at, reviewer.username AS reviewer_username
        FROM user_verifications uv
        LEFT JOIN users reviewer ON reviewer.id = uv.reviewer_user_id
        WHERE uv.user_id = :user_id
        ORDER BY uv.created_at DESC
    ");
    $verificationStmt->execute(["user_id" => $userId]);

    jsonResponse(true, "User details fetched successfully", [
        "user" => $targetUser,
        "posts" => $postsStmt->fetchAll(PDO::FETCH_ASSOC),
        "comments" => $commentsStmt->fetchAll(PDO::FETCH_ASSOC),
        "verification_history" => $verificationStmt->fetchAll(PDO::FETCH_ASSOC),
    ]);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to fetch user details", $e->getMessage(), 500);
}