import { MdOutlineCalendarMonth } from "react-icons/md";

const API_BASE_URL = "http://localhost:8000";

export default function FeedRightSidebar({
    calendarData,
    importantDates,
    stories,
    suggestedFollows,
}) {
    return (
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
    );
}