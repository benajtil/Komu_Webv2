import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
    createComment,
    getCommentsByPost,
    updateComment,
    deleteComment,
} from "../services/commentService";
import { officialRoleMeta } from "../utils/officialRoleMeta";
import "../assets/comments.css";

const API_BASE_URL = "http://localhost:8000";

export default function CommentsSection({ postId, postOwnerId, isLoggedIn }) {
    const { user } = useAuth();

    const [comments, setComments] = useState([]);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(false);

    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editContent, setEditContent] = useState("");

    const loadComments = async () => {
        const result = await getCommentsByPost(postId);

        if (result.success) {
            setComments(result.data);
        }
    };

    useEffect(() => {
        loadComments();
    }, [postId]);

    const formatTimeAgo = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        if (isNaN(seconds)) return dateString;
        if (seconds < 60) return "Just now";

        const intervals = [
            { label: "year", seconds: 31536000 },
            { label: "month", seconds: 2592000 },
            { label: "week", seconds: 604800 },
            { label: "day", seconds: 86400 },
            { label: "hour", seconds: 3600 },
            { label: "minute", seconds: 60 },
        ];

        for (const interval of intervals) {
            const count = Math.floor(seconds / interval.seconds);
            if (count >= 1) {
                return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`;
            }
        }

        return "Just now";
    };
    const handle = async (postId) => {
        const confirmed = window.confirm("Delete this post?");
        if (!confirmed) return;

        const result = await deletePost(postId);

        if (result.success) {
            loadPosts();
        } else {
            alert(result.message);
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!content.trim()) {
            alert("Comment is required");
            return;
        }

        setLoading(true);

        const result = await createComment({
            post_id: postId,
            content,
        });

        setLoading(false);

        if (result.success) {
            setContent("");
            loadComments();
        } else {
            alert(result.message);
        }
    };

    const startEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditContent(comment.content);
    };

    const cancelEditComment = () => {
        setEditingCommentId(null);
        setEditContent("");
    };

    const handleUpdateComment = async (commentId) => {
        if (!editContent.trim()) {
            alert("Comment is required");
            return;
        }

        const result = await updateComment({
            comment_id: commentId,
            content: editContent,
        });

        if (result.success) {
            setEditingCommentId(null);
            setEditContent("");
            loadComments();
        } else {
            alert(result.message);
        }
    };

    const handleDeleteComment = async (commentId) => {
        const confirmed = window.confirm("Delete this comment?");
        if (!confirmed) return;

        const result = await deleteComment(commentId);

        if (result.success) {
            loadComments();
        } else {
            alert(result.message);
        }
    };

    return (
        <div className="comments">
            <h5 className="comments__title">Comments</h5>

            {isLoggedIn && (
                <form className="comments__form" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        placeholder="Write a comment..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />
                    <button type="submit" disabled={loading}>
                        {loading ? "Posting..." : "Comment"}
                    </button>
                </form>
            )}

            <div className="comments__list">
                {comments.length === 0 ? (
                    <p className="comments__empty">No comments yet.</p>
                ) : (
                    comments.map((comment) => {
                        const isOwner = Number(user?.id) === Number(comment.user_id);
                        const isPostOwner =
                            Number(postOwnerId) === Number(comment.user_id);

                        const badge =
                            comment.official_role &&
                                comment.official_role_verified &&
                                officialRoleMeta[comment.official_role]
                                ? officialRoleMeta[comment.official_role]
                                : null;

                        return (
                            <div className="comment-item" key={comment.id}>
                                <div className="comment-item__header">
                                    <div className="comment-author">
                                        <div className="comment-avatar-wrap">
                                            {comment.profile_picture_url ? (
                                                <img
                                                    src={`${API_BASE_URL}${comment.profile_picture_url}`}
                                                    alt={`${comment.first_name} ${comment.last_name}`}
                                                    className="comment-avatar-image"
                                                />
                                            ) : (
                                                <div className="comment-avatar-fallback">
                                                    {comment.first_name?.charAt(0)}
                                                    {comment.last_name?.charAt(0)}
                                                </div>
                                            )}
                                        </div>

                                        <div className="comment-author-meta">
                                            <div className="comment-author-row">
                                                <strong>
                                                    {comment.first_name} {comment.last_name}
                                                </strong>

                                                {badge && (
                                                    <span className={badge.className}>
                                                        {badge.label}
                                                    </span>
                                                )}

                                                {isPostOwner && (
                                                    <span className="comment-owner-pill">
                                                        Post Owner
                                                    </span>
                                                )}
                                            </div>

                                            <span className="comment-username">
                                                @{comment.username}
                                            </span>
                                        </div>
                                    </div>

                                    {isOwner && (
                                        <div className="comment-actions">
                                            <button
                                                type="button"
                                                onClick={() => startEditComment(comment)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() => handleDeleteComment(comment.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {editingCommentId === comment.id ? (
                                    <div className="edit-box">
                                        <input
                                            type="text"
                                            value={editContent}
                                            onChange={(e) => setEditContent(e.target.value)}
                                        />
                                        <div className="edit-actions">
                                            <button
                                                type="button"
                                                onClick={() => handleUpdateComment(comment.id)}
                                            >
                                                Save
                                            </button>
                                            <button
                                                type="button"
                                                className="secondary"
                                                onClick={cancelEditComment}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <p className="comment-item__content">{comment.content}</p>
                                        <small className="comment-item__time">
                                            {formatTimeAgo(comment.created_at)}
                                        </small>
                                    </>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}