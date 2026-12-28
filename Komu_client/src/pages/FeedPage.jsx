import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
    createPost,
    getPostsByBarangay,
    updatePost,
    deletePost,
    reportPost,
} from "../services/postService";
import "../assets/feed.css";
import "../assets/role-badges.css";
import { officialRoleMeta } from "../utils/officialRoleMeta";
import FeedLeftSidebar from "../components/feed/FeedLeftSidebar";
import FeedComposer from "../components/feed/FeedComposer";
import FeedPostsList from "../components/feed/FeedPostsList";
import FeedRightSidebar from "../components/feed/FeedRightSideBar";
import PageShell from "../components/layout/PageShell";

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

    const formatDateTime = (dateValue) => {
        if (!dateValue) return "";
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleString();
    };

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
        <PageShell
            left={
                <FeedLeftSidebar
                    user={user}
                    visiblePostsCount={visiblePosts.length}
                />
            }
            main={
                <section className="feed-main">
                    <FeedComposer
                        title={title}
                        content={content}
                        postType={postType}
                        announcementDate={announcementDate}
                        pollOptions={pollOptions}
                        allowedPostTypes={allowedPostTypes}
                        postTypeLabels={POST_TYPE_LABELS}
                        isSubmitting={isSubmitting}
                        onTitleChange={setTitle}
                        onContentChange={setContent}
                        onPostTypeChange={handlePostTypeChange}
                        onAnnouncementDateChange={setAnnouncementDate}
                        onPollOptionChange={handlePollOptionChange}
                        onAddPollOption={addPollOption}
                        onRemovePollOption={removePollOption}
                        onSubmit={handleCreatePost}
                    />

                    <FeedPostsList
                        user={user}
                        posts={visiblePosts}
                        isLoading={isLoading}
                        loadError={loadError}
                        onRetry={() => loadPosts(true)}
                        postTypeLabels={POST_TYPE_LABELS}
                        isPinnedPost={isPinnedPost}
                        formatTimeAgo={formatTimeAgo}
                        formatDateTime={formatDateTime}
                        addOneDay={addOneDay}
                        openMenuId={openMenuId}
                        setOpenMenuId={setOpenMenuId}
                        editingPostId={editingPostId}
                        editTitle={editTitle}
                        editContent={editContent}
                        editAnnouncementDate={editAnnouncementDate}
                        setEditTitle={setEditTitle}
                        setEditContent={setEditContent}
                        setEditAnnouncementDate={setEditAnnouncementDate}
                        startEditPost={startEditPost}
                        cancelEditPost={cancelEditPost}
                        handleUpdatePost={handleUpdatePost}
                        handleDeletePost={handleDeletePost}
                        handleReportPost={handleReportPost}
                        handleTogglePin={handleTogglePin}
                        canPinPosts={canPinPosts}
                        skeletonCount={SKELETON_COUNT}
                    />
                </section>
            }
            right={
                <FeedRightSidebar
                    calendarData={calendarData}
                    importantDates={importantDates}
                    stories={stories}
                    suggestedFollows={suggestedFollows}
                />
            }
        />
    );
}