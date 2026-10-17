<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permission.php";

$reviewer = getAuthenticatedUserOrFail();

if (!isSuperAdmin($reviewer)) {
    jsonResponse(false, "Forbidden", null, 403);
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];

$userId = (int)($input["user_id"] ?? 0);
$accountStatus = trim($input["account_status"] ?? "");

$allowedStatuses = ["active", "suspended", "banned"];

if ($userId <= 0 || $accountStatus === "") {
    jsonResponse(false, "user_id and account_status are required", null, 400);
}

if (!in_array($accountStatus, $allowedStatuses, true)) {
    jsonResponse(false, "Invalid account_status", null, 400);
}

if ((int)$reviewer["id"] === $userId && $accountStatus !== "active") {
    jsonResponse(false, "You cannot suspend or ban your own account", null, 400);
}

try {
    $stmt = $pdo->prepare("
        UPDATE users
        SET
            account_status = :account_status,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :user_id
    ");
    $stmt->execute([
        "account_status" => $accountStatus,
        "user_id" => $userId,
    ]);

    jsonResponse(true, "User permissions updated successfully");
} catch (Throwable $e) {
    jsonResponse(false, "Failed to update user permissions", $e->getMessage(), 500);
}