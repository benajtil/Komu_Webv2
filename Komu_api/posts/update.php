<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permission.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

$input = json_decode(file_get_contents("php://input"), true);

$postId = $input["post_id"] ?? null;
$content = trim($input["content"] ?? "");
$userId = $_SESSION["user"]["id"];

$isPinnedProvided = array_key_exists("is_pinned", $input);
$contentProvided = array_key_exists("content", $input);

if (!$postId) {
    jsonResponse(false, "post_id is required", null, 400);
}

// A pin/unpin request sends only is_pinned, so content is not required then.
if (!$content && ($contentProvided || !$isPinnedProvided)) {
    jsonResponse(false, "content is required", null, 400);
}

$isPinned = null;
if ($isPinnedProvided) {
    $isPinned = filter_var($input["is_pinned"], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

    if ($isPinned === null) {
        jsonResponse(false, "is_pinned must be true or false", null, 400);
    }
}

$checkStmt = $pdo->prepare("
    SELECT id, user_id
    FROM posts
    WHERE id = :post_id
");
$checkStmt->execute(["post_id" => $postId]);
$post = $checkStmt->fetch();

if (!$post) {
    jsonResponse(false, "Post not found", null, 404);
}

if ((int)$post["user_id"] !== (int)$userId) {
    jsonResponse(false, "Forbidden: You can only edit your own post", null, 403);
}

// Same people who can create announcements: admins and verified officials.
if ($isPinnedProvided && !canCreateAnnouncement($_SESSION["user"])) {
    jsonResponse(false, "Forbidden: You are not allowed to pin posts", null, 403);
}

// Update only the fields that were sent.
$fields = [];
if ($contentProvided) {
    $fields[] = "content = :content";
}
if ($isPinnedProvided) {
    $fields[] = "is_pinned = :is_pinned";
}

$updateStmt = $pdo->prepare("
    UPDATE posts
    SET " . implode(", ", $fields) . "
    WHERE id = :post_id
");

$updateStmt->bindValue(":post_id", (int) $postId, PDO::PARAM_INT);
if ($contentProvided) {
    $updateStmt->bindValue(":content", $content, PDO::PARAM_STR);
}
if ($isPinnedProvided) {
    $updateStmt->bindValue(":is_pinned", $isPinned, PDO::PARAM_BOOL);
}
$updateStmt->execute();

jsonResponse(true, "Post updated successfully");
