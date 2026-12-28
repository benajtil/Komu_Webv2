<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../helpers/response.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {
    jsonResponse(false, "Method not allowed", null, 405);
}

$currentUserId = (int) $_SESSION["user"]["id"];
$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    jsonResponse(false, "Invalid request body", null, 400);
}

$payload = [
    "show_email" => !empty($input["show_email"]),
    "show_contact_number" => !empty($input["show_contact_number"]),
    "show_comments" => !empty($input["show_comments"]),
    "show_joined_at" => !empty($input["show_joined_at"]),
    "show_location" => !empty($input["show_location"]),
    "show_bio" => !empty($input["show_bio"]),
    "show_public_id" => !empty($input["show_public_id"]),
    "show_posts" => !empty($input["show_posts"]),
];

try {
    $stmt = $pdo->prepare("
        INSERT INTO user_profile_privacy (
            user_id,
            show_email,
            show_contact_number,
            show_comments,
            show_joined_at,
            show_location,
            show_bio,
            show_public_id,
            show_posts,
            updated_at
        )
        VALUES (
            :user_id,
            :show_email,
            :show_contact_number,
            :show_comments,
            :show_joined_at,
            :show_location,
            :show_bio,
            :show_public_id,
            :show_posts,
            NOW()
        )
        ON CONFLICT (user_id)
        DO UPDATE SET
            show_email = EXCLUDED.show_email,
            show_contact_number = EXCLUDED.show_contact_number,
            show_comments = EXCLUDED.show_comments,
            show_joined_at = EXCLUDED.show_joined_at,
            show_location = EXCLUDED.show_location,
            show_bio = EXCLUDED.show_bio,
            show_public_id = EXCLUDED.show_public_id,
            show_posts = EXCLUDED.show_posts,
            updated_at = NOW()
    ");

    $stmt->execute([
        "user_id" => $currentUserId,
        "show_email" => $payload["show_email"],
        "show_contact_number" => $payload["show_contact_number"],
        "show_comments" => $payload["show_comments"],
        "show_joined_at" => $payload["show_joined_at"],
        "show_location" => $payload["show_location"],
        "show_bio" => $payload["show_bio"],
        "show_public_id" => $payload["show_public_id"],
        "show_posts" => $payload["show_posts"],
    ]);

    jsonResponse(true, "Profile privacy updated successfully", $payload);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to update profile privacy", $e->getMessage(), 500);
}