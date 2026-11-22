package org.cityfix.app;

public class CivicAmenity {
    public String id;
    public String name;
    public String type; // petrol_pump, toll_plaza, police_station, cctv_zone, thief_alert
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
        if ("petrol_pump".equalsIgnoreCase(type)) return 0xff0284c7;   // sky blue
        if ("toll_plaza".equalsIgnoreCase(type)) return 0xff8b5cf6;    // purple
        if ("police_station".equalsIgnoreCase(type)) return 0xff3b82f6; // blue
        if ("cctv_zone".equalsIgnoreCase(type)) return 0xff06b6d4;     // cyan
        if ("thief_alert".equalsIgnoreCase(type)) return 0xffef4444;   // red
        return 0xff64748b;
    }
}
