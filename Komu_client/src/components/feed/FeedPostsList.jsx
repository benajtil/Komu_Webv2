import { MdOutlinePushPin } from "react-icons/md";
import CommentsSection from "../CommentsSection";
import FeedPostSkeleton from "./FeedPostSkeleton";
import { officialRoleMeta } from "../../utils/officialRoleMeta";

const API_BASE_URL = "http://localhost:8000";

export default function FeedPostsList({
    user,
    posts,
    isLoading,
    loadError,
    onRetry,
    postTypeLabels,
    isPinnedPost,
    formatTimeAgo,
    formatDateTime,
    addOneDay,
    openMenuId,
    setOpenMenuId,
    editingPostId,
    editTitle,
    editContent,
    editAnnouncementDate,
    setEditTitle,
    setEditContent,
    setEditAnnouncementDate,
    startEditPost,
    cancelEditPost,
    handleUpdatePost,
    handleDeletePost,
    handleReportPost,
    handleTogglePin,
    canPinPosts,
    skeletonCount = 3,
}) {
    return (
        <div className="posts-list">
            {isLoading ? (
                Array.from({ length: skeletonCount }).map((_, index) => (
                    <FeedPostSkeleton key={index} />
                ))
            ) : loadError ? (
                <div className="post-card post-card--feedback">
                    <p>{loadError}</p>
                    <button
                        type="button"
                        className="feed-retry-button"
                        onClick={onRetry}
                    >
                        Retry
                    </button>
                </div>
            ) : posts.length === 0 ? (
                <div className="post-card post-card--feedback">
                    <p>No posts yet.</p>
                </div>
            ) : (
                posts.map((post) => {
                    const isOwner = Number(user?.id) === Number(post.user_id);
                    const canTogglePin = isOwner && canPinPosts;

                    const badge =
                        post.official_role &&
                            post.official_role_verified &&
                            officialRoleMeta[post.official_role]
                            ? officialRoleMeta[post.official_role]
                            : null;

                    return (
                        <article
                            className={`post-card ${isPinnedPost(post) ? "post-card--pinned" : ""}`}
                            key={post.id}
                        >
                            <div className="post-card__header">
                                <div className="post-card__identity">
                                    <div className="post-card__profile-picture">
                                        {post.profile_picture_url ? (
                                            <img
                                                src={`${API_BASE_URL}${post.profile_picture_url}`}
                                                alt={`${post.first_name} ${post.last_name}`}
                                                className="post-avatar-image"
                                            />
                                        ) : (
                                            <div className="post-avatar-fallback">
                                                {post.first_name?.charAt(0)}
                                                {post.last_name?.charAt(0)}
                                            </div>
                                        )}
                                    </div>

                                    <div className="post-card__user-meta">
                                        {badge && (
                                            <span className={badge.className}>
                                                {badge.label}
                                            </span>
                                        )}

                                        <div className="post-card__name-row">
                                            <h4 className="post-card__display-name">
                                                {post.first_name} {post.last_name}
                                            </h4>
                                        </div>

                                        <span className="post-card__username">
                                            @{post.username}
                                        </span>
                                    </div>
                                </div>

                                <div className="post-menu">
                                    <button
                                        type="button"
                                        className="menu-trigger"
                                        onClick={() =>
                                            setOpenMenuId(openMenuId === post.id ? null : post.id)
                                        }
                                    >
                                        ⋮
                                    </button>

                                    {openMenuId === post.id && (
                                        <div className="menu-dropdown">
                                            {isOwner ? (
                                                <>
                                                    {canTogglePin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleTogglePin(post)}
                                                        >
                                                            <MdOutlinePushPin />
                                                            {post.is_pinned ? "Unpin Post" : "Pin Post"}
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => startEditPost(post)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="danger"
                                                        onClick={() => handleDeletePost(post.id)}
                                                    >
                                                        Delete
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="danger"
                                                    onClick={() => handleReportPost(post.id)}
                                                    disabled={!post.can_report || post.has_reported}
                                                >
                                                    {post.has_reported
                                                        ? "Already Reported"
                                                        : "Report Post"}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="post-card__meta-row">
                                <span className={`post-type-chip post-type-chip--${post.type}`}>
                                    {postTypeLabels[post.type] || "Post"}
                                </span>

                                {isPinnedPost(post) && (
                                    <span className="post-pin-badge">📌 Pinned</span>
                                )}
                            </div>

                            {editingPostId === post.id ? (
                                <div className="edit-box">
                                    <input
                                        type="text"
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        placeholder="Title"
                                        maxLength={150}
                                    />

                                    <textarea
                                        value={editContent}
                                        onChange={(e) => setEditContent(e.target.value)}
                                        placeholder="Content"
                                    />

                                    {post.type === "announcement" && (
                                        <input
                                            type="date"
                                            value={editAnnouncementDate}
                                            onChange={(e) =>
                                                setEditAnnouncementDate(e.target.value)
                                            }
                                        />
                                    )}

                                    <div className="edit-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleUpdatePost(post)}
                                        >
                                            Save
                                        </button>
                                        <button
                                            type="button"
                                            className="secondary"
                                            onClick={cancelEditPost}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <h3 className="post-card__title">{post.title}</h3>

                                    {post.content && (
                                        <p className="post-card__content">{post.content}</p>
                                    )}

                                    {post.type === "poll" &&
                                        Array.isArray(post.poll_options) &&
                                        post.poll_options.length > 0 && (
                                            <div className="poll-preview">
                                                {post.poll_options.map((option, index) => (
                                                    <div className="poll-preview__option" key={index}>
                                                        <span>{option.label}</span>
                                                        <strong>{option.votes || 0} votes</strong>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                    {post.type === "announcement" && post.announcement_end_at && (
                                        <small className="post-card__announcement-time">
                                            Ends: {formatDateTime(post.announcement_end_at)}
                                            <br />
                                            Hidden after: {formatDateTime(addOneDay(post.announcement_end_at))}
                                        </small>
                                    )}

                                    <small className="post-card__time">
                                        <br />
                                        {formatTimeAgo(post.created_at)}
                                    </small>
                                </>
                            )}

                            <CommentsSection postId={post.id} isLoggedIn={!!user} />
                        </article>
                    );
                })
            )}
        </div>
    );
}