<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";
require_once "../helpers/permissions.php";

$user = getAuthenticatedUserOrFail();
$input = json_decode(file_get_contents("php://input"), true) ?? [];

$commentId = (int) ($input["comment_id"] ?? 0);
$highlight = normalizeBooleanValue($input["highlight"] ?? true, true);

if ($commentId <= 0) {
    jsonResponse(false, "comment_id is required", null, 400);
}

$commentStmt = $pdo->prepare("
    SELECT
        comments.id,
        comments.post_id,
        comments.is_highlighted,
        posts.user_id,
        posts.status
    FROM comments
    INNER JOIN posts ON posts.id = comments.post_id
    WHERE comments.id = :comment_id
      AND comments.status = 'active'
    LIMIT 1
");
$commentStmt->execute(["comment_id" => $commentId]);
$comment = $commentStmt->fetch(PDO::FETCH_ASSOC);

if (!$comment) {
    jsonResponse(false, "Comment not found", null, 404);
}

if (($comment["status"] ?? "") !== "active") {
    jsonResponse(false, "Post is not active", null, 400);
}

if (!canHighlightPostComment($user, $comment)) {
    jsonResponse(false, "Forbidden", null, 403);
}

try {
    $pdo->beginTransaction();

    $resetStmt = $pdo->prepare("
        UPDATE comments
        SET is_highlighted = FALSE,
            highlighted_by = NULL,
            highlighted_at = NULL
        WHERE post_id = :post_id
    ");
    $resetStmt->execute(["post_id" => (int) $comment["post_id"]]);

    if ($highlight) {
        $setStmt = $pdo->prepare("
            UPDATE comments
            SET is_highlighted = TRUE,
                highlighted_by = :highlighted_by,
                highlighted_at = CURRENT_TIMESTAMP
            WHERE id = :comment_id
        ");
        $setStmt->execute([
            "highlighted_by" => (int) $user["id"],
            "comment_id" => $commentId,
        ]);
    }

    $pdo->commit();

    jsonResponse(true, $highlight ? "Comment highlighted successfully" : "Comment unhighlighted successfully");
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    jsonResponse(false, "Failed to update highlighted comment", $e->getMessage(), 500);
}