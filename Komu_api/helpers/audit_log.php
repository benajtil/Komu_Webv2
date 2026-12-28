<?php

function addUserAuditLog(
    PDO $pdo,
    int $targetUserId,
    string $actionType,
    $oldValue,
    $newValue,
    ?string $reason,
    int $actedBy
): void {
    $stmt = $pdo->prepare("
        INSERT INTO user_audit_logs (
            target_user_id,
            action_type,
            old_value,
            new_value,
            reason,
            acted_by
        )
        VALUES (
            :target_user_id,
            :action_type,
            :old_value::jsonb,
            :new_value::jsonb,
            :reason,
            :acted_by
        )
    ");

    $stmt->execute([
        "target_user_id" => $targetUserId,
        "action_type" => $actionType,
        "old_value" => json_encode($oldValue, JSON_UNESCAPED_UNICODE),
        "new_value" => json_encode($newValue, JSON_UNESCAPED_UNICODE),
        "reason" => $reason,
        "acted_by" => $actedBy,
    ]);
}
