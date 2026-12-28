import { useCallback, useEffect, useMemo, useState } from "react";
import {
    MdChevronRight,
    MdOutlineCalendarMonth,
    MdOutlineCampaign,
    MdOutlineEmergency,
    MdOutlineEventNote,
    MdOutlinePushPin,
    MdOutlineQuiz,
    MdOutlineReportProblem,
} from "react-icons/md";
import { useAuth } from "../context/AuthContext";
import {
    createPost,
    getPostsByBarangay,
    updatePost,
    deletePost,
    reportPost,
} from "../services/postService";
import CommentsSection from "../components/CommentsSection";
import "../assets/feed.css";
import "../assets/role-badges.css";
import { officialRoleMeta } from "../utils/officialRoleMeta";
import { NavLink } from "react-router-dom";

const API_BASE_URL = "http://localhost:8000";
const DEFAULT_POLL_OPTIONS = ["", ""];
const SKELETON_COUNT = 3;

const POST_TYPE_LABELS = {
    thread: "Thread",
    poll: "Poll",
    announcement: "Announcement",
    suggestion: "Suggestion",
};

const normalizePostType = (rawType) => {
    if (!rawType) return "thread";
    if (rawType === "discussion") return "thread";
    if (rawType === "report") return "suggestion";
    return rawType;
};

const normalizeBoolean = (value) => {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value === 1;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return normalized === "true" || normalized === "1" || normalized === "t";
    }
    return false;
};

const normalizePollOptions = (pollOptions) => {
    if (!pollOptions) return [];

    if (Array.isArray(pollOptions)) {
        return pollOptions.map((option) => {
            if (typeof option === "string") {
                return { label: option, votes: 0 };
            }

            return {
                label:
                    option.label ||
                    option.option_text ||
                    option.text ||
                    "Option",
                votes: Number(option.votes || option.vote_count || 0),
            };
        });
    }

    if (typeof pollOptions === "string") {
        try {
            const parsed = JSON.parse(pollOptions);
            if (!Array.isArray(parsed)) return [];

            return parsed.map((option) => {
                if (typeof option === "string") {
                    return { label: option, votes: 0 };
                }

                return {
                    label:
                        option.label ||
                        option.option_text ||
                        option.text ||
                        "Option",
                    votes: Number(option.votes || option.vote_count || 0),
                };
            });
        } catch {
            return [];
        }
    }

    return [];
};

const toDateInputValue = (dateValue) => {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const addOneDay = (dateValue) => {
    const date = new Date(dateValue);
    date.setDate(date.getDate() + 1);
    return date;
};

const isAnnouncementVisible = (post) => {
    if (post.type !== "announcement") return true;
    if (!post.announcement_end_at) return true;

    const graceEnd = addOneDay(post.announcement_end_at);
    return new Date() <= graceEnd;
};

const isPinnedPost = (post) => {
    if (!post.is_pinned) return false;
    if (post.type === "announcement") return isAnnouncementVisible(post);
    return true;
};

const sortPosts = (a, b) => {
    const aPinned = isPinnedPost(a);
    const bPinned = isPinnedPost(b);

    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;

    return new Date(b.created_at) - new Date(a.created_at);
};

function FeedPostSkeleton() {
    return (
        <article className="post-card post-card--skeleton" aria-hidden="true">
            <div className="post-card__header">
                <div className="post-card__identity">
                    <div className="skeleton skeleton-avatar" />
                    <div className="post-card__user-meta">
                        <div className="skeleton skeleton-text skeleton-text--name" />
                        <div className="skeleton skeleton-text skeleton-text--username" />
                    </div>
                </div>
                <div className="skeleton skeleton-menu" />
            </div>

            <div className="post-card__meta-row">
                <div className="skeleton skeleton-chip" />
            </div>

            <div className="skeleton skeleton-text skeleton-text--title" />
            <div className="skeleton skeleton-text skeleton-text--line" />
            <div className="skeleton skeleton-text skeleton-text--line" />
            <div className="skeleton skeleton-text skeleton-text--short" />

            <div className="comments comments--skeleton">
                <div className="skeleton skeleton-text skeleton-text--comments-title" />
                <div className="comments__form">
                    <div className="skeleton skeleton-input" />
                    <div className="skeleton skeleton-button" />
                </div>
            </div>
        </article>
    );
}

export default function FeedPage() {
    const { user, authLoading } = useAuth();

    const isVerifiedOfficial = Boolean(
        user?.official_role && user?.official_role_verified
    );

    const canPinPosts = useMemo(() => {
        return (
            isVerifiedOfficial ||
            ["super_admin", "municipal_admin", "barangay_admin"].includes(user?.role)
        );
    }, [isVerifiedOfficial, user?.role]);

    const allowedPostTypes = useMemo(() => {
        return isVerifiedOfficial
            ? ["thread", "poll", "announcement", "suggestion"]
            : ["thread", "poll", "suggestion"];
    }, [isVerifiedOfficial]);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [postType, setPostType] = useState("thread");
    const [announcementDate, setAnnouncementDate] = useState("");
    const [pollOptions, setPollOptions] = useState([...DEFAULT_POLL_OPTIONS]);

    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [editingPostId, setEditingPostId] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editContent, setEditContent] = useState("");
    const [editAnnouncementDate, setEditAnnouncementDate] = useState("");
    const [openMenuId, setOpenMenuId] = useState(null);

    const communityTools = [
        {
            title: "Report / Concern Submission",
            meta: "File barangay concerns",
            icon: MdOutlineReportProblem,
            to: "/concerns",
        },
        {
            title: "Emergency Alert",
            meta: "Urgent response and hotlines",
            icon: MdOutlineEmergency,
            to: "/emergency",
        },
        {
            title: "Verified Official Q&A",
            meta: "Questions for verified officials",
            icon: MdOutlineQuiz,
            to: "/official-qa",
        },
        {
            title: "Barangay Activities",
            meta: "Events and community schedules",
            icon: MdOutlineEventNote,
            to: "/activities",
        },
    ];

    function formatTimeAgo(dateString) {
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
    }

    function formatDateTime(dateValue) {
        if (!dateValue) return "";
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleString();
    }
    const visiblePosts = useMemo(() => {
        return [...posts].filter(isAnnouncementVisible).sort(sortPosts);
    }, [posts]);

    const importantDates = useMemo(() => {
        return visiblePosts
            .filter((post) => post.type === "announcement" && post.announcement_end_at)
            .sort(
                (a, b) =>
                    new Date(a.announcement_end_at).getTime() -
                    new Date(b.announcement_end_at).getTime()
            )
            .slice(0, 6)
            .map((post) => {
                const date = new Date(post.announcement_end_at);

                return {
                    id: post.id,
                    day: date.getDate(),
                    title: post.title || "Announcement",
                    meta: date.toLocaleString(),
                };
            });
    }, [visiblePosts]);

    const stories = useMemo(() => {
        const seen = new Set();

        return visiblePosts
            .filter((post) => {
                if (!post.user_id || seen.has(post.user_id)) return false;
                seen.add(post.user_id);
                return true;
            })
            .slice(0, 6)
            .map((post) => ({
                id: post.user_id,
                name: `${post.first_name || ""} ${post.last_name || ""}`.trim() || post.username,
                meta: formatTimeAgo(post.created_at),
                avatar: post.profile_picture_url || null,
                initials:
                    `${post.first_name?.charAt(0) || ""}${post.last_name?.charAt(0) || ""}` ||
                    post.username?.charAt(0) ||
                    "?",
            }));
    }, [visiblePosts]);

    const suggestedFollows = useMemo(() => {
        const seen = new Set();

        return visiblePosts
            .filter(
                (post) =>
                    Number(post.user_id) !== Number(user?.id) &&
                    post.official_role_verified
            )
            .filter((post) => {
                if (!post.user_id || seen.has(post.user_id)) return false;
                seen.add(post.user_id);
                return true;
            })
            .slice(0, 6)
            .map((post) => ({
                id: post.user_id,
                name: `${post.first_name || ""} ${post.last_name || ""}`.trim() || post.username,
                handle: `@${post.username}`,
                tag:
                    officialRoleMeta[post.official_role]?.label ||
                    post.official_role ||
                    "Community",
                avatar: post.profile_picture_url || null,
                initials:
                    `${post.first_name?.charAt(0) || ""}${post.last_name?.charAt(0) || ""}` ||
                    post.username?.charAt(0) ||
                    "?",
            }));
    }, [visiblePosts, user?.id]);

    const calendarData = useMemo(() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

        const cells = Array.from({ length: totalCells }, (_, index) => {
            const dayNumber = index - firstDay + 1;
            return dayNumber > 0 && dayNumber <= daysInMonth ? dayNumber : null;
        });

        return {
            today: now.getDate(),
            monthLabel: now.toLocaleString(undefined, {
                month: "long",
                year: "numeric",
            }),
            cells,
            importantSet: new Set(importantDates.map((item) => item.day)),
        };
    }, [importantDates]);

    const loadPosts = useCallback(async (showSkeleton = true) => {
        if (authLoading) return;

        if (!user?.barangay_id) {
            setPosts([]);
            setIsLoading(false);
            return;
        }

        if (showSkeleton) {
            setIsLoading(true);
        }

        setLoadError("");

        try {
            const result = await getPostsByBarangay(user.barangay_id);

            if (result?.success) {
                const normalized = (result.data || []).map((post) => {
                    const type = normalizePostType(post.type || post.post_type);

                    return {
                        ...post,
                        type,
                        title: post.title || "",
                        is_pinned: normalizeBoolean(post.is_pinned),
                        announcement_end_at:
                            post.announcement_end_at ||
                            post.announcement_ends_at ||
                            null,
                        poll_options: normalizePollOptions(post.poll_options),
                        can_report: normalizeBoolean(post.can_report),
                        has_reported: normalizeBoolean(post.has_reported),
                    };
                });

                setPosts(normalized);
            } else {
                setPosts([]);
                setLoadError(result?.message || "Failed to load posts.");
            }
        } catch (error) {
            console.error("Failed to load posts:", error);
            setPosts([]);
            setLoadError(error.message || "Failed to load posts.");
        } finally {
            setIsLoading(false);
        }
    }, [authLoading, user?.barangay_id]);

    useEffect(() => {
        loadPosts(true);
    }, [loadPosts]);

    useEffect(() => {
        if (!allowedPostTypes.includes(postType)) {
            setPostType("thread");
        }
    }, [postType, allowedPostTypes]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest(".post-menu")) {
                setOpenMenuId(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const resetComposer = () => {
        setTitle("");
        setContent("");
        setPostType("thread");
        setAnnouncementDate("");
        setPollOptions([...DEFAULT_POLL_OPTIONS]);
    };

    const handlePostTypeChange = (nextType) => {
        setPostType(nextType);

        if (nextType !== "poll") {
            setPollOptions([...DEFAULT_POLL_OPTIONS]);
        }

        if (nextType !== "announcement") {
            setAnnouncementDate("");
        }
    };

    const handlePollOptionChange = (index, value) => {
        setPollOptions((prev) =>
            prev.map((option, optionIndex) =>
                optionIndex === index ? value : option
            )
        );
    };

    const addPollOption = () => {
        setPollOptions((prev) => {
            if (prev.length >= 6) return prev;
            return [...prev, ""];
        });
    };

    const removePollOption = (index) => {
        setPollOptions((prev) => {
            if (prev.length <= 2) return prev;
            return prev.filter((_, optionIndex) => optionIndex !== index);
        });
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            alert("Title is required");
            return;
        }

        if (postType !== "poll" && !content.trim()) {
            alert("Content is required");
            return;
        }

        if (postType === "announcement" && !isVerifiedOfficial) {
            alert("Only verified officials can create announcements.");
            return;
        }

        const cleanedPollOptions =
            postType === "poll"
                ? pollOptions.map((option) => option.trim()).filter(Boolean)
                : [];

        if (postType === "poll" && cleanedPollOptions.length < 2) {
            alert("Polls need at least 2 choices.");
            return;
        }

        const payload = {
            title: title.trim(),
            content: content.trim(),
            post_type: postType,
        };

        if (postType === "poll") {
            payload.poll_question = title.trim();
            payload.poll_options = cleanedPollOptions;
        }

        if (postType === "announcement") {
            if (!announcementDate) {
                alert("Announcement date is required.");
                return;
            }

            payload.announcement_date = announcementDate;
            payload.announcement_category = "general";
        }

        setIsSubmitting(true);

        try {
            const result = await createPost(payload);

            if (result.success) {
                resetComposer();
                await loadPosts(false);
            } else {
                alert(result.message || "Failed to create post.");
            }
        } catch (error) {
            console.error("Create post error:", error);
            alert(error.message || "Failed to create post");
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditPost = (post) => {
        setEditingPostId(post.id);
        setEditTitle(post.title || "");
        setEditContent(post.content || "");
        setEditAnnouncementDate(toDateInputValue(post.announcement_end_at));
        setOpenMenuId(null);
    };

    const cancelEditPost = () => {
        setEditingPostId(null);
        setEditTitle("");
        setEditContent("");
        setEditAnnouncementDate("");
    };

    const handleUpdatePost = async (post) => {
        if (!editTitle.trim()) {
            alert("Title is required");
            return;
        }

        if (post.type !== "poll" && !editContent.trim()) {
            alert("Content is required");
            return;
        }

        const payload = {
            post_id: post.id,
            title: editTitle.trim(),
            content: editContent.trim(),
        };

        if (post.type === "announcement") {
            if (!editAnnouncementDate) {
                alert("Announcement date is required.");
                return;
            }

            payload.announcement_date = editAnnouncementDate;
            payload.announcement_category = "general";
        }

        if (post.type === "poll") {
            payload.poll_question = editTitle.trim();
        }

        try {
            const result = await updatePost(payload);

            if (result.success) {
                cancelEditPost();
                await loadPosts(false);
            } else {
                alert(result.message || "Failed to update post.");
            }
        } catch (error) {
            console.error("Update post error:", error);
            alert(error.message || "Failed to update post.");
        }
    };

    const handleTogglePin = async (post) => {
        try {
            const result = await updatePost({
                post_id: post.id,
                is_pinned: !post.is_pinned,
            });

            if (result.success) {
                setOpenMenuId(null);
                await loadPosts(false);
            } else {
                alert(result.message || "Failed to update pin status.");
            }
        } catch (error) {
            console.error("Toggle pin error:", error);
            alert(error.message || "Failed to update pin status.");
        }
    };

    const handleDeletePost = async (postId) => {
        const confirmed = window.confirm("Delete this post?");
        if (!confirmed) return;

        try {
            const result = await deletePost(postId);

            if (result.success) {
                await loadPosts(false);
            } else {
                alert(result.message || "Failed to delete post.");
            }
        } catch (error) {
            console.error("Delete post error:", error);
            alert(error.message || "Failed to delete post.");
        }
    };

    const handleReportPost = async (postId) => {
        const reason = window.prompt(
            "Report reason:\nspam | harassment | hate_speech | false_information | violence | nudity | impersonation | other"
        );

        if (!reason || !reason.trim()) return;

        const details = window.prompt("Additional details (optional):") ?? "";

        try {
            const result = await reportPost({
                post_id: postId,
                reason: reason.trim(),
                details: details.trim(),
            });

            alert(result.message || "Post reported successfully.");

            if (result.success) {
                await loadPosts(false);
            }
        } catch (error) {
            console.error("Report post error:", error);
            alert(error.message || "Failed to report post.");
        }
    };

    return (
        <div className="feed-layout">
            <aside className="feed-sidebar feed-sidebar--left">
                <div className="feature-card">
                    <div className="widget-card__header">
                        <h3>Barangay Tools</h3>
                    </div>

                    <div className="feature-nav">
                        {communityTools.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink key={item.to} to={item.to} className="feature-link">
                                    <span className="feature-link__icon">
                                        <Icon />
                                    </span>

                                    <span className="feature-link__content">
                                        <span className="feature-link__label">{item.title}</span>
                                        <span className="feature-link__meta">{item.meta}</span>
                                    </span>

                                    <span className="feature-link__arrow">
                                        <MdChevronRight />
                                    </span>
                                </NavLink>
                            );
                        })}
                    </div>
                </div>

                <div className="feature-card">
                    <div className="widget-card__header">
                        <h3>Community Snapshot</h3>
                    </div>

                    <div className="community-stat">
                        <span className="community-stat__value">{visiblePosts.length}</span>
                        <span className="community-stat__label">Visible posts</span>
                    </div>

                    <div className="community-stat">
                        <span className="community-stat__value">
                            {user?.barangay_name || "Barangay"}
                        </span>
                        <span className="community-stat__label">Current location</span>
                    </div>

                    <div className="community-stat">
                        <span className="community-stat__value">
                            {user?.official_role || "Resident"}
                        </span>
                        <span className="community-stat__label">Community access</span>
                    </div>
                </div>
            </aside>

            <section className="feed-main">
                <div className="composer-card">
                    <h2>Barangay Feed</h2>

                    <form onSubmit={handleCreatePost}>
                        <div className="composer-meta-grid">
                            <input
                                type="text"
                                placeholder="Title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                maxLength={150}
                                disabled={isSubmitting}
                            />

                            <select
                                value={postType}
                                onChange={(e) => handlePostTypeChange(e.target.value)}
                                disabled={isSubmitting}
                            >
                                {allowedPostTypes.map((type) => (
                                    <option key={type} value={type}>
                                        {POST_TYPE_LABELS[type]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <textarea
                            placeholder={
                                postType === "announcement"
                                    ? "Write the official announcement..."
                                    : postType === "suggestion"
                                        ? "Share your suggestion with the community..."
                                        : postType === "poll"
                                            ? "Add context for your poll (optional)..."
                                            : "What’s happening in your community?"
                            }
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isSubmitting}
                        />

                        {postType === "poll" && (
                            <div className="poll-builder">
                                <h4>Poll Choices</h4>

                                {pollOptions.map((option, index) => (
                                    <div key={index} className="poll-option-row">
                                        <input
                                            type="text"
                                            placeholder={`Choice ${index + 1}`}
                                            value={option}
                                            onChange={(e) =>
                                                handlePollOptionChange(index, e.target.value)
                                            }
                                            disabled={isSubmitting}
                                        />

                                        {pollOptions.length > 2 && (
                                            <button
                                                type="button"
                                                className="secondary"
                                                onClick={() => removePollOption(index)}
                                                disabled={isSubmitting}
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                ))}

                                {pollOptions.length < 6 && (
                                    <button
                                        type="button"
                                        className="secondary"
                                        onClick={addPollOption}
                                        disabled={isSubmitting}
                                    >
                                        Add Choice
                                    </button>
                                )}
                            </div>
                        )}

                        {postType === "announcement" && (
                            <div className="announcement-config">
                                <label>Announcement date</label>
                                <input
                                    type="date"
                                    value={announcementDate}
                                    onChange={(e) => setAnnouncementDate(e.target.value)}
                                    disabled={isSubmitting}
                                />
                                <small>
                                    This stays pinned on top and expires 1 day after the selected date.
                                </small>
                            </div>
                        )}

                        <div className="composer-actions">
                            <button type="submit" disabled={isSubmitting}>
                                {isSubmitting
                                    ? "Posting..."
                                    : postType === "announcement"
                                        ? "Publish Announcement"
                                        : "Post"}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="posts-list">
                    {isLoading ? (
                        Array.from({ length: SKELETON_COUNT }).map((_, index) => (
                            <FeedPostSkeleton key={index} />
                        ))
                    ) : loadError ? (
                        <div className="post-card post-card--feedback">
                            <p>{loadError}</p>
                            <button
                                type="button"
                                className="feed-retry-button"
                                onClick={() => loadPosts(true)}
                            >
                                Retry
                            </button>
                        </div>
                    ) : visiblePosts.length === 0 ? (
                        <div className="post-card post-card--feedback">
                            <p>No posts yet.</p>
                        </div>
                    ) : (
                        visiblePosts.map((post) => {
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
                                            {POST_TYPE_LABELS[post.type] || "Post"}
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
            </section>

            <aside className="feed-sidebar feed-sidebar--right">
                <div className="widget-card">
                    <div className="widget-card__header">
                        <h3>
                            <MdOutlineCalendarMonth />
                            Important Dates
                        </h3>
                    </div>

                    <div className="calendar">
                        <div className="calendar__month">{calendarData.monthLabel}</div>

                        <div className="calendar__weekdays">
                            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                                <span key={day} className="calendar__weekday">
                                    {day}
                                </span>
                            ))}
                        </div>

                        <div className="calendar__grid">
                            {calendarData.cells.map((day, index) => {
                                const isToday = day === calendarData.today;
                                const isImportant = day && calendarData.importantSet.has(day);

                                return (
                                    <div
                                        key={`${day ?? "empty"}-${index}`}
                                        className={[
                                            "calendar__cell",
                                            !day ? "calendar__cell--empty" : "",
                                            isToday ? "calendar__cell--today" : "",
                                            isImportant ? "calendar__cell--important" : "",
                                        ]
                                            .filter(Boolean)
                                            .join(" ")}
                                    >
                                        {day && <span className="calendar__cell-number">{day}</span>}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="calendar__legend">
                            <span className="calendar__legend-dot calendar__legend-dot--important" />
                            Marked barangay dates
                        </div>
                    </div>

                    <div className="important-dates">
                        {importantDates.length === 0 ? (
                            <p className="widget-empty">No upcoming announcement dates yet.</p>
                        ) : (
                            importantDates.map((item) => (
                                <div key={item.id} className="important-date">
                                    <div className="important-date__day">{item.day}</div>
                                    <div className="important-date__text">
                                        <strong>{item.title}</strong>
                                        <span>{item.meta}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="widget-card">
                    <div className="widget-card__header">
                        <h3>Stories</h3>
                    </div>

                    <div className="story-list">
                        {stories.length === 0 ? (
                            <p className="widget-empty">No recent community stories yet.</p>
                        ) : (
                            stories.map((story) => (
                                <div key={story.id} className="story-item">
                                    {story.avatar ? (
                                        <img
                                            src={`${API_BASE_URL}${story.avatar}`}
                                            alt={story.name}
                                            className="story-item__avatar-image"
                                        />
                                    ) : (
                                        <div className="story-item__avatar">{story.initials}</div>
                                    )}

                                    <div className="story-item__meta">
                                        <strong>{story.name}</strong>
                                        <span>{story.meta}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="widget-card">
                    <div className="widget-card__header">
                        <h3>Suggested Follows</h3>
                    </div>

                    <div className="follow-list">
                        {suggestedFollows.length === 0 ? (
                            <p className="widget-empty">No official accounts to suggest yet.</p>
                        ) : (
                            suggestedFollows.map((item) => (
                                <div key={item.id} className="follow-item">
                                    {item.avatar ? (
                                        <img
                                            src={`${API_BASE_URL}${item.avatar}`}
                                            alt={item.name}
                                            className="follow-item__avatar-image"
                                        />
                                    ) : (
                                        <div className="follow-item__avatar">{item.initials}</div>
                                    )}

                                    <div className="follow-item__meta">
                                        <strong>{item.name}</strong>
                                        <span>{item.handle}</span>
                                    </div>

                                    <span className="follow-chip">{item.tag}</span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );
}