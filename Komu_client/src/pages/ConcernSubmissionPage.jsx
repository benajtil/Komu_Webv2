import CommunityPostsPage from "../components/community/CommunityPostsPage";

export default function ConcernSubmissionPage() {
    return (
        <CommunityPostsPage
            pageTitle="Report / Concern Submission"
            pageSubtitle="Submit barangay concerns, maintenance issues, road problems, and local community reports."
            emptyText="No concern submissions yet."
            submitLabel="Submit Concern"
            createPostType="suggestion"
            category="concern"
            canCreate={true}
            titlePlaceholder="Concern title"
            contentPlaceholder="Describe the concern in detail..."
            filterPost={(post) =>
                post.type === "suggestion" &&
                ((post.category || "") === "concern" || !post.category)
            }
        />
    );
}