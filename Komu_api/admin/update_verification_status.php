<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permission.php";

$reviewer = getAuthenticatedUserOrFail();

if (!canManageVerificationFlag($reviewer)) {
    jsonResponse(false, "Forbidden", null, 403);
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];

$userId = (int)($input["user_id"] ?? 0);
$verificationStatus = trim($input["verification_status"] ?? "");
$remarks = trim($input["remarks"] ?? "");

$allowedStatuses = ["pending", "approved", "rejected", "request_update"];

if ($userId <= 0 || $verificationStatus === "") {
    jsonResponse(false, "user_id and verification_status are required", null, 400);
}

if (!in_array($verificationStatus, $allowedStatuses, true)) {
    jsonResponse(false, "Invalid verification_status", null, 400);
}

try {
    $stmt = $pdo->prepare("
        SELECT id, barangay_id, municipality_id, verification_status
        FROM users
        WHERE id = :user_id
        LIMIT 1
    ");
    $stmt->execute(["user_id" => $userId]);
    $targetUser = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$targetUser) {
        jsonResponse(false, "User not found", null, 404);
    }

    $scope = getManagementScope($reviewer);

    if (!targetUserWithinScope($scope, $targetUser)) {
        jsonResponse(false, "Forbidden: outside your scope", null, 403);
    }

    $pdo->beginTransaction();

    $isVerified = $verificationStatus === "approved";
    $rejectionReason = null;

    if ($verificationStatus === "rejected") {
        $rejectionReason = $remarks !== "" ? $remarks : "Rejected by admin";
    } elseif ($verificationStatus === "request_update") {
        $rejectionReason = $remarks !== "" ? $remarks : "Please update submitted details";
    }

    $updateStmt = $pdo->prepare("
        UPDATE users
        SET
            verification_status = :verification_status,
            is_verified = :is_verified,
            verified_by = :verified_by,
            verified_at = CURRENT_TIMESTAMP,
            rejection_reason = :rejection_reason,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :user_id
    ");
    $updateStmt->bindValue(":verification_status", $verificationStatus, PDO::PARAM_STR);
    $updateStmt->bindValue(":is_verified", $isVerified, PDO::PARAM_BOOL);
    $updateStmt->bindValue(":verified_by", (int)$reviewer["id"], PDO::PARAM_INT);
    $updateStmt->bindValue(
        ":rejection_reason",
        $rejectionReason,
        $rejectionReason === null ? PDO::PARAM_NULL : PDO::PARAM_STR
    );
    $updateStmt->bindValue(":user_id", $userId, PDO::PARAM_INT);
    $updateStmt->execute();

    $actionMap = [
        "approved" => "approve",
        "rejected" => "reject",
        "request_update" => "request_update",
    ];

    if (isset($actionMap[$verificationStatus])) {
        $logStmt = $pdo->prepare("
            INSERT INTO user_verifications (
                user_id,
                reviewer_user_id,
                reviewer_role,
                action,
                remarks
            )
            VALUES (
                :user_id,
                :reviewer_user_id,
                :reviewer_role,
                :action,
                :remarks
            )
        ");
        $logStmt->execute([
            "user_id" => $userId,
            "reviewer_user_id" => (int)$reviewer["id"],
            "reviewer_role" => $reviewer["role"],
            "action" => $actionMap[$verificationStatus],
            "remarks" => $remarks !== "" ? $remarks : null,
        ]);
    }

    $pdo->commit();

    jsonResponse(true, "Verification status updated successfully");
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    jsonResponse(false, "Failed to update verification status", $e->getMessage(), 500);
}