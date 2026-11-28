package org.cityfix.app;

public class CivicAmenity {
    public String id;
    public String name;
    public String type; // hospital, police_station, fire_station, pharmacy, petrol_pump, toll_plaza
    public double latitude;
    public double longitude;
    public String details;
    public String icon;

    public CivicAmenity(String id, String name, String type, double latitude, double longitude, String details, String icon) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.latitude = latitude;
        this.longitude = longitude;
        this.details = details;
        this.icon = icon != null && !icon.isEmpty() ? icon : "📍";
    }

    public int getBadgeColor() {
        if ("hospital".equalsIgnoreCase(type)) return 0xffef4444;        // red
        if ("police_station".equalsIgnoreCase(type)) return 0xff2563eb;  // blue
        if ("fire_station".equalsIgnoreCase(type)) return 0xffea580c;    // orange
        if ("pharmacy".equalsIgnoreCase(type)) return 0xff10b981;        // emerald
        if ("petrol_pump".equalsIgnoreCase(type)) return 0xff0284c7;     // sky
        if ("toll_plaza".equalsIgnoreCase(type)) return 0xff8b5cf6;      // purple
        return 0xff475569;
    }
}
