package org.cityfix.app;

public class CivicProblem {
    public String id;
    public String title;
    public String description;
    public String category; // pothole, waterlogging, streetlight, manhole, garbage, traffic_light, tree, police, cctv, thief_hotspot
    public String severity; // low, medium, high, critical
    public int importance;  // 1 to 5
    public double latitude;
    public double longitude;
    public String status;   // reported, verified, in_progress, resolved
    public long reportedAt;
    public int upvotes;

    public CivicProblem(String id, String title, String description, String category, 
                        String severity, int importance, double latitude, double longitude, 
                        String status, long reportedAt, int upvotes) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.category = category;
        this.severity = severity != null ? severity : "medium";
        this.importance = importance > 0 ? importance : 3;
        this.latitude = latitude;
        this.longitude = longitude;
        this.status = status != null ? status : "reported";
        this.reportedAt = reportedAt > 0 ? reportedAt : System.currentTimeMillis();
        this.upvotes = upvotes;
    }

    public String getCategoryEmoji() {
        if ("pothole".equalsIgnoreCase(category)) return "🕳️";
        if ("waterlogging".equalsIgnoreCase(category)) return "🌊";
        if ("streetlight".equalsIgnoreCase(category)) return "💡";
        if ("manhole".equalsIgnoreCase(category)) return "⚠️";
        if ("garbage".equalsIgnoreCase(category)) return "🗑️";
        if ("traffic_light".equalsIgnoreCase(category)) return "🚦";
        if ("tree".equalsIgnoreCase(category)) return "🌳";
        if ("police".equalsIgnoreCase(category)) return "👮‍♂️";
        if ("cctv".equalsIgnoreCase(category)) return "📷";
        if ("thief_hotspot".equalsIgnoreCase(category) || "theif".equalsIgnoreCase(category)) return "🚨";
        return "⚠️";
    }

    public int getSeverityColor() {
        if ("resolved".equalsIgnoreCase(status)) return 0xff10b981;  // green
        if ("critical".equalsIgnoreCase(severity)) return 0xffef4444; // red
        if ("high".equalsIgnoreCase(severity)) return 0xfff97316;     // orange
        if ("medium".equalsIgnoreCase(severity)) return 0xffeab308;   // yellow
        return 0xff3b82f6;                                            // blue
    }

    public String getFormattedCategory() {
        if (category == null) return "General Issue";
        String s = category.replace('_', ' ');
        return s.substring(0, 1).toUpperCase() + s.substring(1);
    }
}
