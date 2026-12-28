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

$bio = trim($input["bio"] ?? "");
$contactNumber = trim($input["contact_number"] ?? "");
$publicIdLabel = trim($input["public_id_label"] ?? "");
$publicIdNumber = trim($input["public_id_number"] ?? "");

if (strlen($bio) > 500) {
    jsonResponse(false, "Bio must not exceed 500 characters", null, 422);
}

if ($contactNumber !== "" && strlen($contactNumber) > 20) {
    jsonResponse(false, "Contact number is too long", null, 422);
}

if ($publicIdLabel !== "" && strlen($publicIdLabel) > 100) {
    jsonResponse(false, "Public ID label is too long", null, 422);
}

if ($publicIdNumber !== "" && strlen($publicIdNumber) > 100) {
    jsonResponse(false, "Public ID number is too long", null, 422);
}

try {
    $stmt = $pdo->prepare("
        UPDATE users
        SET
            bio = :bio,
            contact_number = :contact_number,
            public_id_label = :public_id_label,
            public_id_number = :public_id_number,
            updated_at = NOW()
        WHERE id = :user_id
    ");

    $stmt->execute([
        "bio" => $bio !== "" ? $bio : null,
        "contact_number" => $contactNumber !== "" ? $contactNumber : null,
        "public_id_label" => $publicIdLabel !== "" ? $publicIdLabel : null,
        "public_id_number" => $publicIdNumber !== "" ? $publicIdNumber : null,
        "user_id" => $currentUserId,
    ]);

    jsonResponse(true, "Profile updated successfully");
} catch (Throwable $e) {
    jsonResponse(false, "Failed to update profile", $e->getMessage(), 500);
}