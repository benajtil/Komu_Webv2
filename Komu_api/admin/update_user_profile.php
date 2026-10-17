<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";
require_once "../helpers/audit_log.php";

$currentUser = getAuthenticatedUserOrFail();
if (!canEditUserInfo($currentUser)) {
    jsonResponse(false, "Only super admin can edit user information", null, 403);
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];
$userId = (int) ($input["user_id"] ?? 0);
$firstName = trim($input["first_name"] ?? "");
$lastName = trim($input["last_name"] ?? "");
$username = trim($input["username"] ?? "");
$email = trim($input["email"] ?? "");
$contactNumber = trim($input["contact_number"] ?? "");
$accountStatus = trim($input["account_status"] ?? "active");
$reason = trim($input["reason"] ?? "");

if ($userId <= 0 || $firstName === "" || $lastName === "" || $username === "" || $email === "") {
    jsonResponse(false, "user_id, first_name, last_name, username, and email are required", null, 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, "Invalid email address", null, 400);
}
if (!in_array($accountStatus, ["active", "suspended", "disabled"], true)) {
    jsonResponse(false, "Invalid account status", null, 400);
}
if ($contactNumber !== "" && !preg_match('/^(09\d{9}|\+639\d{9})$/', preg_replace('/\s+/', '', $contactNumber))) {
    jsonResponse(false, "Enter a valid PH contact number", null, 400);
}

try {
    $targetStmt = $pdo->prepare("SELECT id, first_name, last_name, username, email, contact_number, account_status FROM users WHERE id = :user_id LIMIT 1");
    $targetStmt->execute(["user_id" => $userId]);
    $targetUser = $targetStmt->fetch(PDO::FETCH_ASSOC);
    if (!$targetUser) {
        jsonResponse(false, "User not found", null, 404);
    }

    $duplicateStmt = $pdo->prepare("SELECT id FROM users WHERE id <> :user_id AND (username = :username OR email = :email) LIMIT 1");
    $duplicateStmt->execute(["user_id" => $userId, "username" => $username, "email" => $email]);
    if ($duplicateStmt->fetch()) {
        jsonResponse(false, "Username or email is already in use", null, 409);
    }

    $normalizedContact = $contactNumber !== "" ? preg_replace('/\s+/', '', $contactNumber) : null;
    $stmt = $pdo->prepare("
        UPDATE users
        SET first_name = :first_name,
            last_name = :last_name,
            username = :username,
            email = :email,
            contact_number = :contact_number,
            account_status = :account_status
        WHERE id = :user_id
    ");
    $stmt->execute([
        "first_name" => $firstName,
        "last_name" => $lastName,
        "username" => $username,
        "email" => $email,
        "contact_number" => $normalizedContact,
        "account_status" => $accountStatus,
        "user_id" => $userId,
    ]);

    addUserAuditLog($pdo, $userId, "edit_user_info", $targetUser, [
        "first_name" => $firstName,
        "last_name" => $lastName,
        "username" => $username,
        "email" => $email,
        "contact_number" => $normalizedContact,
        "account_status" => $accountStatus,
    ], $reason !== "" ? $reason : null, (int) $currentUser["id"]);

    if ((int) $currentUser["id"] === $userId) {
        refreshSessionUser($pdo, $userId);
    }

    jsonResponse(true, "User information updated successfully");
} catch (Throwable $e) {
    jsonResponse(false, "Failed to update user information", $e->getMessage(), 500);
}