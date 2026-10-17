<?php
require_once __DIR__ . "/response.php";

function ensureSessionStarted(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

function getAuthenticatedUserOrFail(): array
{
    ensureSessionStarted();

    if (!isset($_SESSION["user"]) || !is_array($_SESSION["user"])) {
        jsonResponse(false, "Unauthorized", null, 401);
    }

    return $_SESSION["user"];
}

function normalizeBooleanValue($value, bool $default = false): bool
{
    $normalized = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $normalized === null ? $default : $normalized;
}

function isSystemAdmin(array $user): bool
{
    return in_array($user["role"] ?? "", ["super_admin", "municipal_admin", "barangay_admin"], true);
}

function isSuperAdmin(array $user): bool
{
    return ($user["role"] ?? "") === "super_admin";
}

function isVerifiedOfficial(array $user): bool
{
    return !empty($user["official_role"]) && !empty($user["official_role_verified"]);
}

function canAccessManagementDashboard(array $user): bool
{
    if (isSystemAdmin($user)) {
        return true;
    }

    return isVerifiedOfficial($user) && in_array(
        $user["official_role"] ?? "",
        ["barangay_captain", "sk_chairperson"],
        true
    );
}

function getManagementScope(array $user): array
{
    if (!canAccessManagementDashboard($user)) {
        return [
            "allowed" => false,
            "type" => "none",
            "sql" => "1 = 0",
            "params" => []
        ];
    }

    if (($user["role"] ?? "") === "super_admin") {
        return [
            "allowed" => true,
            "type" => "global",
            "sql" => "1 = 1",
            "params" => []
        ];
    }

    if (($user["role"] ?? "") === "municipal_admin") {
        return [
            "allowed" => true,
            "type" => "municipality",
            "sql" => "u.municipality_id = :scope_municipality_id",
            "params" => ["scope_municipality_id" => (int) ($user["municipality_id"] ?? 0)]
        ];
    }

    return [
        "allowed" => true,
        "type" => "barangay",
        "sql" => "u.barangay_id = :scope_barangay_id",
        "params" => ["scope_barangay_id" => (int) ($user["barangay_id"] ?? 0)]
    ];
}

function targetUserWithinScope(array $scope, array $targetUser): bool
{
    if (($scope["allowed"] ?? false) !== true) {
        return false;
    }

    if (($scope["type"] ?? "") === "global") {
        return true;
    }

    if (($scope["type"] ?? "") === "municipality") {
        return (int) ($scope["params"]["scope_municipality_id"] ?? 0) === (int) ($targetUser["municipality_id"] ?? 0);
    }

    if (($scope["type"] ?? "") === "barangay") {
        return (int) ($scope["params"]["scope_barangay_id"] ?? 0) === (int) ($targetUser["barangay_id"] ?? 0);
    }

    return false;
}

function getAllowedOfficialRolesForActor(array $actor): array
{
    if (isSuperAdmin($actor)) {
        return [
            "barangay_captain",
            "barangay_kagawad",
            "barangay_secretary",
            "barangay_treasurer",
            "sk_chairperson",
            "sk_kagawad",
            "mayor",
            "vice_mayor",
            "councilor",
            "governor",
            "vice_governor",
            "provincial_board_member",
        ];
    }

    if (($actor["role"] ?? "") === "municipal_admin") {
        return [
            "barangay_captain",
            "barangay_kagawad",
            "barangay_secretary",
            "barangay_treasurer",
            "sk_chairperson",
            "sk_kagawad",
            "mayor",
            "vice_mayor",
            "councilor",
        ];
    }

    if (($actor["role"] ?? "") === "barangay_admin") {
        return [
            "barangay_captain",
            "barangay_kagawad",
            "barangay_secretary",
            "barangay_treasurer",
            "sk_chairperson",
            "sk_kagawad",
        ];
    }

    if (($actor["official_role"] ?? "") === "barangay_captain" && !empty($actor["official_role_verified"])) {
        return [
            "barangay_kagawad",
            "barangay_secretary",
            "barangay_treasurer",
            "sk_chairperson",
            "sk_kagawad",
        ];
    }

    if (($actor["official_role"] ?? "") === "sk_chairperson" && !empty($actor["official_role_verified"])) {
        return ["sk_kagawad"];
    }

    return [];
}

function canAssignOfficialRole(array $actor, array $targetUser, ?string $targetRole): bool
{
    $scope = getManagementScope($actor);

    if (!targetUserWithinScope($scope, $targetUser)) {
        return false;
    }

    if ($targetRole === null || $targetRole === "") {
        return true;
    }

    return in_array($targetRole, getAllowedOfficialRolesForActor($actor), true);
}

function canAssignSystemRole(array $actor): bool
{
    return isSuperAdmin($actor);
}

function canEditUserInfo(array $actor): bool
{
    return isSystemAdmin($actor);
}

function canChangeUserLocation(array $actor): bool
{
    return isSuperAdmin($actor) || (($actor["role"] ?? "") === "municipal_admin");
}

function canManageVerificationFlag(array $actor): bool
{
    return isSystemAdmin($actor)
        || (isVerifiedOfficial($actor) && in_array($actor["official_role"] ?? "", ["barangay_captain", "sk_chairperson"], true));
}

function canCreateAnnouncement(array $actor): bool
{
    return isSystemAdmin($actor) || isVerifiedOfficial($actor);
}

function canHighlightPostComment(array $actor, array $post): bool
{
    if (isSystemAdmin($actor)) {
        return true;
    }

    return (int) ($actor["id"] ?? 0) === (int) ($post["user_id"] ?? 0);
}

function refreshSessionUser(PDO $pdo, int $userId): void
{
    ensureSessionStarted();

    $stmt = $pdo->prepare("
        SELECT
            u.id,
            u.province_id,
            u.municipality_id,
            u.barangay_id,
            u.first_name,
            u.last_name,
            u.username,
            u.email,
            u.role,
            u.official_role,
            u.official_role_verified,
            u.contact_number,
            u.account_status,
            b.name
        FROM users u
        LEFT JOIN barangays b ON u.barangay_id = b.id
        WHERE u.id = :user_id
        LIMIT 1
    ");
    $stmt->execute(["user_id" => $userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        $_SESSION["user"] = $user;
    }
}