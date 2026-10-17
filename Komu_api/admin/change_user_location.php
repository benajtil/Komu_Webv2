<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";
require_once "../helpers/audit_log.php";

$currentUser = getAuthenticatedUserOrFail();
if (!canChangeUserLocation($currentUser)) {
    jsonResponse(false, "Only super admin can change user location", null, 403);
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$userId = (int) ($input["user_id"] ?? 0);
$provinceId = (int) ($input["province_id"] ?? 0);
$municipalityId = (int) ($input["municipality_id"] ?? 0);
$barangayId = (int) ($input["barangay_id"] ?? 0);
$reason = trim($input["reason"] ?? "");

if ($userId <= 0 || $provinceId <= 0 || $municipalityId <= 0 || $barangayId <= 0) {
    jsonResponse(false, "user_id, province_id, municipality_id, and barangay_id are required", null, 400);
}

try {
    $targetStmt = $pdo->prepare("SELECT id, province_id, municipality_id, barangay_id FROM users WHERE id = :user_id LIMIT 1");
    $targetStmt->execute(["user_id" => $userId]);
    $targetUser = $targetStmt->fetch(PDO::FETCH_ASSOC);
    if (!$targetUser) {
        jsonResponse(false, "User not found", null, 404);
    }

    $locationStmt = $pdo->prepare("
        SELECT b.id
        FROM barangays b
        INNER JOIN municipalities m ON b.municipality_id = m.id
        INNER JOIN provinces p ON m.province_id = p.id
        WHERE p.id = :province_id
          AND m.id = :municipality_id
          AND b.id = :barangay_id
        LIMIT 1
    ");
    $locationStmt->execute([
        "province_id" => $provinceId,
        "municipality_id" => $municipalityId,
        "barangay_id" => $barangayId,
    ]);
    if (!$locationStmt->fetch()) {
        jsonResponse(false, "Invalid location selection", null, 400);
    }

    $stmt = $pdo->prepare("UPDATE users SET province_id = :province_id, municipality_id = :municipality_id, barangay_id = :barangay_id WHERE id = :user_id");
    $stmt->execute([
        "province_id" => $provinceId,
        "municipality_id" => $municipalityId,
        "barangay_id" => $barangayId,
        "user_id" => $userId,
    ]);

    addUserAuditLog($pdo, $userId, "change_location", [
        "province_id" => $targetUser["province_id"],
        "municipality_id" => $targetUser["municipality_id"],
        "barangay_id" => $targetUser["barangay_id"],
    ], [
        "province_id" => $provinceId,
        "municipality_id" => $municipalityId,
        "barangay_id" => $barangayId,
    ], $reason !== "" ? $reason : null, (int) $currentUser["id"]);

    if ((int) $currentUser["id"] === $userId) {
        refreshSessionUser($pdo, $userId);
    }

    jsonResponse(true, "User location updated successfully");
} catch (Throwable $e) {
    jsonResponse(false, "Failed to update user location", $e->getMessage(), 500);
}