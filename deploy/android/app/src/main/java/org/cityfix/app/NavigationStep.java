package org.cityfix.app;

public class NavigationStep {
    public String id;
    public String instruction;
    public String streetName;
    public String maneuverType;
    public String modifier;
    public int distanceMeters;
    public int durationSeconds;
    public double latitude;
    public double longitude;
    public String icon;

    public NavigationStep(String id, String instruction, String streetName, String maneuverType, 
                          String modifier, int distanceMeters, int durationSeconds, 
                          double latitude, double longitude, String icon) {
        this.id = id;
        this.instruction = instruction;
        this.streetName = streetName != null && !streetName.isEmpty() ? streetName : "Road";
        this.maneuverType = maneuverType;
        this.modifier = modifier;
        this.distanceMeters = distanceMeters;
        this.durationSeconds = durationSeconds;
        this.latitude = latitude;
        this.longitude = longitude;
        this.icon = icon != null && !icon.isEmpty() ? icon : "⬆️";
    }
}
