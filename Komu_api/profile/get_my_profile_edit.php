<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../helpers/response.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

$currentUserId = (int) $_SESSION["user"]["id"];

try {
    $stmt = $pdo->prepare("
        SELECT
            id,
            first_name,
            last_name,
            username,
            email,
            bio,
            contact_number,
            public_id_label,
            public_id_number,
            profile_picture_url
        FROM users
        WHERE id = :user_id
        LIMIT 1
    ");
    $stmt->execute(["user_id" => $currentUserId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        jsonResponse(false, "User not found", null, 404);
    }

    jsonResponse(true, "Editable profile fetched successfully", $user);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to fetch editable profile", $e->getMessage(), 500);
}