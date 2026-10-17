<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";

$user = getAuthenticatedUserOrFail();
$input = json_decode(file_get_contents("php://input"), true) ?? [];

$pollId = (int) ($input["poll_id"] ?? 0);
$optionIds = $input["option_ids"] ?? [];
$optionId = (int) ($input["option_id"] ?? 0);

if ($pollId <= 0) {
    jsonResponse(false, "poll_id is required", null, 400);
}

if (!is_array($optionIds)) {
    $optionIds = [];
}

if ($optionId > 0 && empty($optionIds)) {
    $optionIds = [$optionId];
}

$optionIds = array_values(array_unique(array_map("intval", $optionIds)));
$optionIds = array_values(array_filter($optionIds, static fn($id) => $id > 0));

if (empty($optionIds)) {
    jsonResponse(false, "At least one option is required", null, 400);
}

$pollStmt = $pdo->prepare("
    SELECT id, multiple_choice, ends_at
    FROM polls
    WHERE id = :poll_id
    LIMIT 1
");
$pollStmt->execute(["poll_id" => $pollId]);
$poll = $pollStmt->fetch(PDO::FETCH_ASSOC);

if (!$poll) {
    jsonResponse(false, "Poll not found", null, 404);
}

if (!empty($poll["ends_at"]) && strtotime((string) $poll["ends_at"]) < time()) {
    jsonResponse(false, "This poll has already ended", null, 400);
}

if (!$poll["multiple_choice"] && count($optionIds) > 1) {
    jsonResponse(false, "This poll only allows one choice", null, 400);
}

$placeholder = implode(",", array_fill(0, count($optionIds), "?"));
$params = array_merge([$pollId], $optionIds);

$optionCheckStmt = $pdo->prepare("
    SELECT id
    FROM poll_options
    WHERE poll_id = ?
      AND id IN ($placeholder)
");
$optionCheckStmt->execute($params);
$validOptionIds = array_map("intval", array_column($optionCheckStmt->fetchAll(PDO::FETCH_ASSOC), "id"));

if (count($validOptionIds) !== count($optionIds)) {
    jsonResponse(false, "One or more selected options are invalid", null, 400);
}

try {
    $pdo->beginTransaction();

    if (!$poll["multiple_choice"]) {
        $deleteStmt = $pdo->prepare("
            DELETE FROM poll_votes
            WHERE poll_id = :poll_id
              AND user_id = :user_id
        ");
        $deleteStmt->execute([
            "poll_id" => $pollId,
            "user_id" => (int) $user["id"],
        ]);
    } else {
        $existingStmt = $pdo->prepare("
            SELECT option_id
            FROM poll_votes
            WHERE poll_id = :poll_id
              AND user_id = :user_id
        ");
        $existingStmt->execute([
            "poll_id" => $pollId,
            "user_id" => (int) $user["id"],
        ]);
        $existingOptionIds = array_map("intval", array_column($existingStmt->fetchAll(PDO::FETCH_ASSOC), "option_id"));

        $toDelete = array_diff($existingOptionIds, $optionIds);
        if (!empty($toDelete)) {
            $deletePlaceholders = implode(",", array_fill(0, count($toDelete), "?"));
            $deleteParams = array_merge([$pollId, (int) $user["id"]], array_values($toDelete));
            $deleteStmt = $pdo->prepare("
                DELETE FROM poll_votes
                WHERE poll_id = ?
                  AND user_id = ?
                  AND option_id IN ($deletePlaceholders)
            ");
            $deleteStmt->execute($deleteParams);
        }
    }

    $insertStmt = $pdo->prepare("
        INSERT INTO poll_votes (poll_id, option_id, user_id)
        VALUES (:poll_id, :option_id, :user_id)
        ON CONFLICT DO NOTHING
    ");

    foreach ($optionIds as $selectedOptionId) {
        $insertStmt->execute([
            "poll_id" => $pollId,
            "option_id" => $selectedOptionId,
            "user_id" => (int) $user["id"],
        ]);
    }

    $pdo->commit();

    jsonResponse(true, "Vote submitted successfully");
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    jsonResponse(false, "Failed to vote on poll", $e->getMessage(), 500);
}