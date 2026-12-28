<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../helpers/response.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    jsonResponse(false, "Method not allowed", null, 405);
}

$currentUserId = (int) $_SESSION["user"]["id"];

if (!isset($_FILES["profile_picture"])) {
    jsonResponse(false, "profile_picture file is required", null, 400);
}

$file = $_FILES["profile_picture"];

if ($file["error"] !== UPLOAD_ERR_OK) {
    jsonResponse(false, "Failed to upload file", null, 400);
}

$imageInfo = getimagesize($file["tmp_name"]);
if ($imageInfo === false) {
    jsonResponse(false, "Uploaded file is not a valid image", null, 422);
}

$mime = $imageInfo["mime"] ?? "";
$allowedTypes = [
    "image/jpeg" => "jpg",
    "image/png" => "png",
    "image/webp" => "webp"
];

if (!isset($allowedTypes[$mime])) {
    jsonResponse(false, "Only JPG, PNG, and WEBP are allowed", null, 422);
}

if ($file["size"] > 5 * 1024 * 1024) {
    jsonResponse(false, "File is too large. Max size is 5MB", null, 422);
}

$uploadDir = __DIR__ . "/../uploads/profile_pictures";
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$extension = $allowedTypes[$mime];
$filename = "user_" . $currentUserId . "_" . time() . "." . $extension;
$absolutePath = $uploadDir . "/" . $filename;
$relativePath = "/uploads/profile_pictures/" . $filename;

try {
    $oldStmt = $pdo->prepare("SELECT profile_picture_url FROM users WHERE id = :user_id LIMIT 1");
    $oldStmt->execute(["user_id" => $currentUserId]);
    $oldPath = $oldStmt->fetchColumn();

    if (!move_uploaded_file($file["tmp_name"], $absolutePath)) {
        jsonResponse(false, "Could not save uploaded file", null, 500);
    }

    $stmt = $pdo->prepare("
        UPDATE users
        SET
            profile_picture_url = :profile_picture_url,
            updated_at = NOW()
        WHERE id = :user_id
    ");
    $stmt->execute([
        "profile_picture_url" => $relativePath,
        "user_id" => $currentUserId
    ]);

    if ($oldPath) {
        $oldAbsolute = __DIR__ . "/.." . $oldPath;
        if (is_file($oldAbsolute)) {
            @unlink($oldAbsolute);
        }
    }

    jsonResponse(true, "Profile picture uploaded successfully", [
        "profile_picture_url" => $relativePath
    ]);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to upload profile picture", $e->getMessage(), 500);
}