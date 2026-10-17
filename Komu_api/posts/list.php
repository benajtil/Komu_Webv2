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

$user = $_SESSION["user"];

if (empty($user["id"]) || empty($user["barangay_id"])) {
    jsonResponse(false, "Authenticated user is missing required location data", null, 400);
}

$currentUserId = (int)$user["id"];
$sessionBarangayId = (int)$user["barangay_id"];
$requestBarangayId = (int)($_GET["barangay_id"] ?? 0);

/**
 * For now, keep feed scoped to the authenticated user's barangay.
 * This prevents users from forcing another barangay_id in the URL.
 */
$barangayId = $sessionBarangayId;

if ($requestBarangayId > 0 && $requestBarangayId !== $sessionBarangayId) {
    jsonResponse(false, "You are not allowed to view posts from another barangay", null, 403);
}

try {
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
    $hasAnnouncementEndAt = (bool)$columnCheck->fetchColumn();

    $announcementColumnSql = $hasAnnouncementEndAt
        ? "p.announcement_end_at"
        : "NULL::timestamp AS announcement_end_at";

    $sql = "
        SELECT
            p.id,
            p.user_id,
            p.barangay_id,
            p.title,
            p.content,
            p.post_type,
            p.visibility,
            p.status,
            p.is_pinned,
            p.created_at,
            p.updated_at,
            {$announcementColumnSql},

            u.first_name,
            u.last_name,
            u.username,
            u.profile_picture_url,
            u.official_role,
            u.official_role_verified,

            CASE
                WHEN p.user_id = :current_user_id THEN false
                ELSE true
            END AS can_report,

            EXISTS (
                SELECT 1
                FROM post_reports pr
                WHERE pr.post_id = p.id
                  AND pr.reported_by = :current_user_id
            ) AS has_reported,

            COALESCE((
                SELECT json_agg(
                    json_build_object(
                        'label', poll_data.option_text,
                        'votes', poll_data.vote_count
                    )
                    ORDER BY poll_data.option_id ASC
                )
                FROM (
                    SELECT
                        po.id AS option_id,
                        po.option_text,
                        COUNT(pv.id) AS vote_count
                    FROM polls pl
                    INNER JOIN poll_options po
                        ON po.poll_id = pl.id
                    LEFT JOIN poll_votes pv
                        ON pv.option_id = po.id
                    WHERE pl.post_id = p.id
                    GROUP BY po.id, po.option_text
                    ORDER BY po.id ASC
                ) AS poll_data
            ), '[]'::json) AS poll_options

        FROM posts p
        INNER JOIN users u
            ON u.id = p.user_id
        WHERE p.barangay_id = :barangay_id
          AND p.status = 'active'
        ORDER BY
            p.is_pinned DESC,
            p.created_at DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        "current_user_id" => $currentUserId,
        "barangay_id" => $barangayId,
    ]);

    $posts = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($posts as &$post) {
        $post["id"] = (int)$post["id"];
        $post["user_id"] = (int)$post["user_id"];
        $post["barangay_id"] = (int)$post["barangay_id"];
        $post["is_pinned"] = filter_var($post["is_pinned"], FILTER_VALIDATE_BOOLEAN);
        $post["official_role_verified"] = filter_var($post["official_role_verified"], FILTER_VALIDATE_BOOLEAN);
        $post["can_report"] = filter_var($post["can_report"], FILTER_VALIDATE_BOOLEAN);
        $post["has_reported"] = filter_var($post["has_reported"], FILTER_VALIDATE_BOOLEAN);

        if (is_string($post["poll_options"])) {
            $decoded = json_decode($post["poll_options"], true);
            $post["poll_options"] = is_array($decoded) ? $decoded : [];
        } elseif ($post["poll_options"] === null) {
            $post["poll_options"] = [];
        }

        // Optional alias, since FeedPage checks post.type || post.post_type
        $post["type"] = $post["post_type"];
    }
    unset($post);

    jsonResponse(true, "Posts fetched successfully", $posts);
} catch (Throwable $e) {
    jsonResponse(false, "Failed to fetch posts", $e->getMessage(), 500);
}