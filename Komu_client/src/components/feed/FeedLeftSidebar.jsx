import { NavLink } from "react-router-dom";
import {
    MdChevronRight,
    MdOutlineEmergency,
    MdOutlineEventNote,
    MdOutlineQuiz,
    MdOutlineReportProblem,
} from "react-icons/md";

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

export default function FeedLeftSidebar({ user, visiblePostsCount }) {
    return (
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
                    <span className="community-stat__value">{visiblePostsCount}</span>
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
    );
}