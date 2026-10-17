<?php
require_once "../config/cors.php";
require_once "../config/database.php";
require_once "../helpers/response.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (!isset($_SESSION["user"])) {
    jsonResponse(false, "Unauthorized", null, 401);
}

$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    jsonResponse(false, "Invalid JSON payload", null, 400);
}

$user = $_SESSION["user"];

if (empty($user["id"]) || empty($user["barangay_id"])) {
    jsonResponse(false, "Authenticated user is missing required location data", null, 400);
}

$title = trim($input["title"] ?? "");
$content = trim($input["content"] ?? "");
$rawPostType = trim($input["post_type"] ?? "thread");
$pollQuestion = trim($input["poll_question"] ?? "");
$pollOptions = $input["poll_options"] ?? [];
$announcementDate = trim($input["announcement_date"] ?? "");

if ($title === "") {
    jsonResponse(false, "Title is required", null, 400);
}

$postTypeMap = [
    "thread" => "discussion",
    "poll" => "poll",
    "announcement" => "announcement",
    "suggestion" => "report",
];

if (!isset($postTypeMap[$rawPostType])) {
    jsonResponse(false, "Invalid post type", null, 400);
}

$postType = $postTypeMap[$rawPostType];

if ($postType !== "poll" && $content === "") {
    jsonResponse(false, "Content is required", null, 400);
}

if ($postType === "announcement") {
    $isVerifiedOfficial =
        !empty($user["official_role"]) &&
        !empty($user["official_role_verified"]);

    if (!$isVerifiedOfficial) {
        jsonResponse(false, "Only verified officials can create announcements", null, 403);
    }

    if ($announcementDate === "") {
        jsonResponse(false, "Announcement date is required", null, 400);
    }
}

$cleanPollOptions = [];
if ($postType === "poll") {
    if (!is_array($pollOptions)) {
        jsonResponse(false, "Poll options must be an array", null, 400);
    }

    foreach ($pollOptions as $option) {
        $option = trim((string) $option);
        if ($option !== "") {
            $cleanPollOptions[] = $option;
        }
    }

    if (count($cleanPollOptions) < 2) {
        jsonResponse(false, "Polls need at least 2 choices", null, 400);
    }

    if ($pollQuestion === "") {
        $pollQuestion = $title;
    }
}

try {
    $pdo->beginTransaction();

    $columnCheck = $pdo->prepare("
        SELECT EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'posts'
              AND column_name = 'announcement_end_at'
        )
    ");
    $columnCheck->execute();
    $hasAnnouncementEndAt = (bool) $columnCheck->fetchColumn();

    $columns = [
        "user_id",
        "barangay_id",
        "title",
        "content",
        "post_type",
        "visibility",
        "is_pinned"
    ];

    $placeholders = [
        ":user_id",
        ":barangay_id",
        ":title",
        ":content",
        ":post_type",
        ":visibility",
        ":is_pinned"
    ];

    if ($postType === "announcement" && $hasAnnouncementEndAt) {
        $columns[] = "announcement_end_at";
        $placeholders[] = ":announcement_end_at";
    }

    $sql = "
        INSERT INTO posts (" . implode(", ", $columns) . ")
        VALUES (" . implode(", ", $placeholders) . ")
        RETURNING id
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(":user_id", (int) $user["id"], PDO::PARAM_INT);
    $stmt->bindValue(":barangay_id", (int) $user["barangay_id"], PDO::PARAM_INT);
    $stmt->bindValue(":title", $title, PDO::PARAM_STR);
    $stmt->bindValue(":content", $content, PDO::PARAM_STR);
    $stmt->bindValue(":post_type", $postType, PDO::PARAM_STR);
    $stmt->bindValue(":visibility", "barangay", PDO::PARAM_STR);
    $stmt->bindValue(":is_pinned", $postType === "announcement", PDO::PARAM_BOOL);

    if ($postType === "announcement" && $hasAnnouncementEndAt) {
        $stmt->bindValue(":announcement_end_at", $announcementDate . " 23:59:59", PDO::PARAM_STR);
    }

    $stmt->execute();

    $postId = $stmt->fetchColumn();

    if (!$postId) {
        throw new Exception("Failed to create post record.");
    }

    if ($postType === "poll") {
        $pollStmt = $pdo->prepare("
            INSERT INTO polls (post_id, question)
            VALUES (:post_id, :question)
            RETURNING id
        ");
        $pollStmt->execute([
            "post_id" => (int) $postId,
            "question" => $pollQuestion,
        ]);

        $pollId = $pollStmt->fetchColumn();

        if (!$pollId) {
            throw new Exception("Failed to create poll record.");
        }

        $optionStmt = $pdo->prepare("
            INSERT INTO poll_options (poll_id, option_text)
            VALUES (:poll_id, :option_text)
        ");

        foreach ($cleanPollOptions as $optionText) {
            $optionStmt->execute([
                "poll_id" => (int) $pollId,
                "option_text" => $optionText,
            ]);
        }
    }

    $pdo->commit();

    jsonResponse(true, "Post created successfully", [
        "post_id" => (int) $postId,
        "post_type" => $postType,
    ], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Create post failed: " . $e->getMessage());
    jsonResponse(false, "Failed to create post", $e->getMessage(), 500);
}