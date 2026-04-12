<?php
require_once __DIR__ . "/../config/cors.php";
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../helpers/response.php";

session_start();

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

function toBool($value)
{
    return in_array($value, [true, 1, "1", "t", "true"], true);
}

$currentUserId = (int) $_SESSION["user"]["id"];

try {
    $stmt = $pdo->prepare("
        SELECT
            show_email,
            show_contact_number,
            show_comments,
            show_joined_at,
            show_location,
            show_bio,
            show_public_id,
            show_posts
        FROM user_profile_privacy
        WHERE user_id = :user_id
        LIMIT 1
    ");
    $stmt->execute(["user_id" => $currentUserId]);
    $privacy = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$privacy) {
        $privacy = [
            "show_email" => false,
            "show_contact_number" => false,
            "show_comments" => true,
            "show_joined_at" => true,
            "show_location" => true,
            "show_bio" => true,
            "show_public_id" => false,
            "show_posts" => true,
        ];
    } else {
        $privacy = [
            "show_email" => toBool($privacy["show_email"]),
            "show_contact_number" => toBool($privacy["show_contact_number"]),
            "show_comments" => toBool($privacy["show_comments"]),
            "show_joined_at" => toBool($privacy["show_joined_at"]),
            "show_location" => toBool($privacy["show_location"]),
            "show_bio" => toBool($privacy["show_bio"]),
            "show_public_id" => toBool($privacy["show_public_id"]),
            "show_posts" => toBool($privacy["show_posts"]),
        ];
    }

    jsonResponse(true, "Privacy fetched successfully", $privacy);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to fetch privacy settings", $e->getMessage(), 500);
}