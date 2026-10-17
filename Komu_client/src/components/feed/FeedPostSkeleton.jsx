export default function FeedPostSkeleton() {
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