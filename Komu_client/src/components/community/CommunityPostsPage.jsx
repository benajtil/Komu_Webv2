import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { createPost, getPostsByBarangay } from "../../services/postService";
import CommentsSection from "../CommentsSection";
import PageShell from "../layout/PageShell";
import FeedLeftSidebar from "../feed/FeedLeftSidebar";
import "../../assets/community-posts.css";

const normalizePostType = (rawType) => {
    if (!rawType) return "thread";
    if (rawType === "discussion") return "thread";
    if (rawType === "report") return "suggestion";
    return rawType;
};

const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (Number.isNaN(seconds)) return dateString;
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

export default function CommunityPostsPage({
    pageTitle,
    pageSubtitle,
    emptyText,
    submitLabel,
    createPostType,
    category,
    canCreate,
    requireDate = false,
    titlePlaceholder = "Title",
    contentPlaceholder = "Write something...",
    filterPost,
}) {
    const { user } = useAuth();

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [date, setDate] = useState("");
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadError, setLoadError] = useState("");

    const loadPosts = useCallback(async () => {
        if (!user?.barangay_id) {
            setPosts([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setLoadError("");

        try {
            const result = await getPostsByBarangay(user.barangay_id);

            if (result.success) {
                const normalized = (result.data || []).map((post) => ({
                    ...post,
                    type: normalizePostType(post.type || post.post_type),
                    category: post.category || "",
                }));

                setPosts(normalized);
            } else {
                setPosts([]);
                setLoadError(result.message || "Failed to load posts.");
            }
        } catch (error) {
            setPosts([]);
            setLoadError(error.message || "Failed to load posts.");
        } finally {
            setLoading(false);
        }
    }, [user?.barangay_id]);

    useEffect(() => {
        loadPosts();
    }, [loadPosts]);

    const filteredPosts = useMemo(() => {
        return posts
            .filter(filterPost)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }, [posts, filterPost]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!canCreate) {
            alert("You do not have permission to create this.");
            return;
        }

        if (!title.trim()) {
            alert("Title is required.");
            return;
        }

        if (!content.trim()) {
            alert("Content is required.");
            return;
        }

        if (requireDate && !date) {
            alert("Date is required.");
            return;
        }

        const payload = {
            title: title.trim(),
            content: content.trim(),
            post_type: createPostType,
            category,
        };

        if (createPostType === "announcement") {
            payload.announcement_date = date;
            payload.announcement_category = category;
        }

        setSubmitting(true);

        try {
            const result = await createPost(payload);

            if (result.success) {
                setTitle("");
                setContent("");
                setDate("");
                await loadPosts();
            } else {
                alert(result.message || "Failed to create post.");
            }
        } catch (error) {
            alert(error.message || "Failed to create post.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageShell
            left={
                <FeedLeftSidebar
                    user={user}
                    visiblePostsCount={filteredPosts.length}
                />
            }
            main={
                <section className="community-page">
                    <div className="community-page__header">
                        <h1>{pageTitle}</h1>
                        <p>{pageSubtitle}</p>
                    </div>

                    {canCreate && (
                        <div className="community-post-card">
                            <form className="community-post-form" onSubmit={handleSubmit}>
                                <input
                                    type="text"
                                    placeholder={titlePlaceholder}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    disabled={submitting}
                                />

                                <textarea
                                    placeholder={contentPlaceholder}
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    disabled={submitting}
                                />

                                {requireDate && (
                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        disabled={submitting}
                                    />
                                )}

                                <div className="community-post-form__actions">
                                    <button type="submit" disabled={submitting}>
                                        {submitting ? "Submitting..." : submitLabel}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    <div className="community-post-list">
                        {loading ? (
                            <div className="community-post-card">
                                <p>Loading...</p>
                            </div>
                        ) : loadError ? (
                            <div className="community-post-card">
                                <p>{loadError}</p>
                            </div>
                        ) : filteredPosts.length === 0 ? (
                            <div className="community-post-card">
                                <p>{emptyText}</p>
                            </div>
                        ) : (
                            filteredPosts.map((post) => (
                                <article key={post.id} className="community-post-card">
                                    <div className="community-post-card__header">
                                        <div>
                                            <h3>{post.title}</h3>
                                            <small>
                                                @{post.username} • {formatTimeAgo(post.created_at)}
                                            </small>
                                        </div>
                                    </div>

                                    <p className="community-post-card__content">{post.content}</p>

                                    {post.announcement_end_at ? (
                                        <small className="community-post-card__meta">
                                            Date: {new Date(post.announcement_end_at).toLocaleString()}
                                        </small>
                                    ) : null}

                                    <CommentsSection postId={post.id} isLoggedIn={!!user} />
                                </article>
                            ))
                        )}
                    </div>
                </section>
            }
            right={
                <div className="community-side-card">
                    <h3>Concern Tips</h3>
                    <p>Be clear, specific, and include the exact location of the concern.</p>
                    <p>Examples: drainage issue, road damage, street light outage, waste concern.</p>
                </div>
            }
        />
    );
}