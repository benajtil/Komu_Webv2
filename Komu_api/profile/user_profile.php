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

function normalizePrivacy($privacy)
{
    if (!$privacy) {
        return [
            "show_email" => false,
            "show_contact_number" => false,
            "show_comments" => true,
            "show_joined_at" => true,
            "show_location" => true,
            "show_bio" => true,
            "show_public_id" => false,
            "show_posts" => true,
        ];
    }

    return [
        "show_email" => toBool($privacy["show_email"] ?? false),
        "show_contact_number" => toBool($privacy["show_contact_number"] ?? false),
        "show_comments" => toBool($privacy["show_comments"] ?? true),
        "show_joined_at" => toBool($privacy["show_joined_at"] ?? true),
        "show_location" => toBool($privacy["show_location"] ?? true),
        "show_bio" => toBool($privacy["show_bio"] ?? true),
        "show_public_id" => toBool($privacy["show_public_id"] ?? false),
        "show_posts" => toBool($privacy["show_posts"] ?? true),
    ];
}

function maskPublicId($value)
{
    if (!$value) {
        return null;
    }

    $trimmed = trim($value);
    if ($trimmed === "") {
        return null;
    }

    $last4 = substr($trimmed, -4);
    return "****-" . $last4;
}

$currentUser = $_SESSION["user"];
$currentUserId = (int) ($currentUser["id"] ?? 0);
$currentRole = $currentUser["role"] ?? "resident";
$currentBarangayId = $currentUser["barangay_id"] ?? null;
$currentMunicipalityId = $currentUser["municipality_id"] ?? null;

$userId = isset($_GET["user_id"]) ? (int) $_GET["user_id"] : 0;

if ($userId <= 0) {
    jsonResponse(false, "user_id is required", null, 400);
}

try {
    $isOwner = $userId === $currentUserId;

    $whereParts = ["u.id = :user_id"];
    $params = ["user_id" => $userId];

    if (!$isOwner) {
        if ($currentRole === "super_admin") {
            // Full scope
        } elseif ($currentRole === "municipal_admin") {
            $whereParts[] = "u.municipality_id = :municipality_id";
            $params["municipality_id"] = $currentMunicipalityId;
        } else {
            $whereParts[] = "u.barangay_id = :barangay_id";
            $params["barangay_id"] = $currentBarangayId;
        }
    }

    $whereSql = "WHERE " . implode(" AND ", $whereParts);

    $userStmt = $pdo->prepare("
        SELECT
            u.id,
            u.first_name,
            u.last_name,
            u.username,
            u.email,
            u.role,
            u.official_role,
            u.official_role_verified,
            u.verification_status,
            u.created_at,
            u.profile_picture_url,
            u.bio,
            u.contact_number,
            u.public_id_label,
            u.public_id_number,
            p.name AS province_name,
            m.name AS municipality_name,
            b.name AS barangay_name,
            (
                SELECT COUNT(*)
                FROM comments c
                WHERE c.user_id = u.id
            ) AS comment_count
        FROM users u
        LEFT JOIN provinces p ON u.province_id = p.id
        LEFT JOIN municipalities m ON u.municipality_id = m.id
        LEFT JOIN barangays b ON u.barangay_id = b.id
        $whereSql
        LIMIT 1
    ");
    $userStmt->execute($params);
    $user = $userStmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        jsonResponse(false, "User not found in your allowed scope", null, 404);
    }

    $privacyStmt = $pdo->prepare("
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
    $privacyStmt->execute(["user_id" => $userId]);
    $privacy = normalizePrivacy($privacyStmt->fetch(PDO::FETCH_ASSOC));

    $user["public_id_masked"] = maskPublicId($user["public_id_number"] ?? null);
    unset($user["public_id_number"]);
    unset($user["valid_id_path"]);

    $posts = [];
    if ($isOwner || $privacy["show_posts"]) {
        $postsStmt = $pdo->prepare("
            SELECT
                id,
                content,
                created_at
            FROM posts
            WHERE user_id = :user_id
            ORDER BY created_at DESC
        ");
        $postsStmt->execute(["user_id" => $userId]);
        $posts = $postsStmt->fetchAll(PDO::FETCH_ASSOC);
    }

    jsonResponse(true, "Profile fetched successfully", [
        "is_owner" => $isOwner,
        "user" => $user,
        "privacy" => $privacy,
        "posts" => $posts
    ]);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to fetch profile", $e->getMessage(), 500);
}