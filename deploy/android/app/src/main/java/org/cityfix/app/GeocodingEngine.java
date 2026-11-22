package org.cityfix.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;

public class GeocodingEngine {

    public static class GeocodeResult {
        public String name;
        public String address;
        public double latitude;
        public double longitude;

        public GeocodeResult(String name, String address, double latitude, double longitude) {
            this.name = name;
            this.address = address;
            this.latitude = latitude;
            this.longitude = longitude;
        }

        @Override
        public String toString() {
            return name + "\n" + address;
        }
    }

    public interface GeocodeCallback {
        void onResults(List<GeocodeResult> results);
        void onError(String error);
    }

    public static void search(final String query, final GeocodeCallback callback) {
        new Thread(() -> {
            List<GeocodeResult> results = new ArrayList<>();
            try {
                // 1. Nominatim OpenStreetMap Global Geocoding (Free, Zero API Key)
                String encodedQ = URLEncoder.encode(query, "UTF-8");
                String urlStr = "https://nominatim.openstreetmap.org/search?q=" + encodedQ + "&format=json&addressdetails=1&limit=6";

                URL url = new URL(urlStr);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setRequestProperty("User-Agent", "CityFix-Android-Native/1.0 (Worldwide OpenStreetMap Navigation)");
                conn.setRequestProperty("Accept-Language", "en");
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);

                if (conn.getResponseCode() == 200) {
                    BufferedReader in = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = in.readLine()) != null) sb.append(line);
                    in.close();

                    JSONArray arr = new JSONArray(sb.toString());
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject obj = arr.getJSONObject(i);
                        String disp = obj.optString("display_name", query);
                        String[] parts = disp.split(",");
                        String mainName = obj.optString("name", parts[0].trim());
                        if (mainName.isEmpty()) mainName = parts[0].trim();
                        double lat = obj.getDouble("lat");
                        double lng = obj.getDouble("lon");
                        results.add(new GeocodeResult(mainName, disp, lat, lng));
                    }
                }
            } catch (Exception ignored) {
                // Try fallback
            }

            // 2. High-speed Photon Fallback
            if (results.isEmpty()) {
                try {
                    String encodedQ = URLEncoder.encode(query, "UTF-8");
                    String photonUrl = "https://photon.komoot.io/api/?q=" + encodedQ + "&limit=6";
                    URL url = new URL(photonUrl);
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setRequestProperty("User-Agent", "CityFix-Android-Native/1.0");
                    conn.setConnectTimeout(5000);
                    conn.setReadTimeout(5000);

                    if (conn.getResponseCode() == 200) {
                        BufferedReader in = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                        StringBuilder sb = new StringBuilder();
                        String line;
                        while ((line = in.readLine()) != null) sb.append(line);
                        in.close();

                        JSONObject json = new JSONObject(sb.toString());
                        JSONArray features = json.optJSONArray("features");
                        if (features != null) {
                            for (int i = 0; i < features.length(); i++) {
                                JSONObject feat = features.getJSONObject(i);
                                JSONObject props = feat.optJSONObject("properties");
                                JSONObject geom = feat.optJSONObject("geometry");
                                if (props != null && geom != null) {
                                    String name = props.optString("name", query);
                                    String city = props.optString("city", "");
                                    String country = props.optString("country", "");
                                    String addr = (city.isEmpty() ? "" : city + ", ") + country;
                                    JSONArray coords = geom.optJSONArray("coordinates");
                                    if (coords != null && coords.length() >= 2) {
                                        double lng = coords.getDouble(0);
                                        double lat = coords.getDouble(1);
                                        results.add(new GeocodeResult(name, addr.isEmpty() ? name : addr, lat, lng));
                                    }
                                }
                            }
                        }
                    }
                } catch (Exception ignored) {}
            }

            if (!results.isEmpty()) {
                callback.onResults(results);
            } else {
                callback.onError("No matching places found for: " + query);
            }
        }).start();
    }
}
