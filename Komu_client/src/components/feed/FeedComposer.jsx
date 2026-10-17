export default function FeedComposer({
    title,
    content,
    postType,
    announcementDate,
    pollOptions,
    allowedPostTypes,
    postTypeLabels,
    isSubmitting,
    onTitleChange,
    onContentChange,
    onPostTypeChange,
    onAnnouncementDateChange,
    onPollOptionChange,
    onAddPollOption,
    onRemovePollOption,
    onSubmit,
}) {
    return (
        <div className="composer-card">
            <h2>Barangay Feed</h2>

            <form onSubmit={onSubmit}>
                <div className="composer-meta-grid">
                    <input
                        type="text"
                        placeholder="Title"
                        value={title}
                        onChange={(e) => onTitleChange(e.target.value)}
                        maxLength={150}
                        disabled={isSubmitting}
                    />

                    <select
                        value={postType}
                        onChange={(e) => onPostTypeChange(e.target.value)}
                        disabled={isSubmitting}
                    >
                        {allowedPostTypes.map((type) => (
                            <option key={type} value={type}>
                                {postTypeLabels[type]}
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
                    onChange={(e) => onContentChange(e.target.value)}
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
                                    onChange={(e) => onPollOptionChange(index, e.target.value)}
                                    disabled={isSubmitting}
                                />

                                {pollOptions.length > 2 && (
                                    <button
                                        type="button"
                                        className="secondary"
                                        onClick={() => onRemovePollOption(index)}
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
                                onClick={onAddPollOption}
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
                            onChange={(e) => onAnnouncementDateChange(e.target.value)}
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
    );
}