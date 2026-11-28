package org.cityfix.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class EmergencyEngine {

    public interface EmergencyCallback {
        void onResults(List<CivicAmenity> services);
    }

    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(r * c * 100.0) / 100.0;
    }

    private static void addAmenityIfNearby(
            List<CivicAmenity> results,
            Set<String> seen,
            double originLat,
            double originLng,
            String id,
            String name,
            String type,
            double eLat,
            double eLng,
            String icon,
            String phone,
            String street
    ) {
        double dist = haversineKm(originLat, originLng, eLat, eLng);
        if (dist > 60.0) return;

        String cleanName = (name == null || name.trim().isEmpty()) ? type : name.trim();
        String dedupKey = String.format(Locale.US, "%s_%s_%.3f_%.3f",
                type, cleanName.toLowerCase(Locale.US), eLat, eLng);

        synchronized (results) {
            if (seen.contains(dedupKey)) return;
            seen.add(dedupKey);
            String details = String.format(Locale.US, "%.2f km away • Emergency %s%s",
                    dist, phone, (street == null || street.isEmpty()) ? "" : " • " + street);
            results.add(new CivicAmenity(id, cleanName, type, eLat, eLng, details, icon));
        }
    }

    private static void queryOverpassFast(
            double lat,
            double lng,
            List<CivicAmenity> results,
            Set<String> seen
    ) {
        String[] endpoints = {
            "https://overpass-api.de/api/interpreter",
            "https://overpass.kumi.systems/api/interpreter"
        };

        String query = String.format(Locale.US,
            "[out:json][timeout:6];(node[\"amenity\"~\"hospital|clinic|police|fire_station|pharmacy\"](around:10000,%.5f,%.5f);way[\"amenity\"~\"hospital|clinic|police|fire_station|pharmacy\"](around:10000,%.5f,%.5f););out center 50;",
            lat, lng, lat, lng);

        for (String endpoint : endpoints) {
            try {
                URL url = new URL(endpoint);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
                conn.setRequestProperty("User-Agent", "CityFix-Android-Native/2.0 (+https://cityfix-civic.vercel.app)");
                conn.setConnectTimeout(4500);
                conn.setReadTimeout(5000);

                String body = "data=" + URLEncoder.encode(query, "UTF-8");
                OutputStream os = conn.getOutputStream();
                os.write(body.getBytes("UTF-8"));
                os.flush();
                os.close();

                if (conn.getResponseCode() == 200) {
                    BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                    br.close();

                    JSONObject root = new JSONObject(sb.toString());
                    JSONArray elements = root.optJSONArray("elements");
                    if (elements != null && elements.length() > 0) {
                        for (int i = 0; i < elements.length(); i++) {
                            JSONObject el = elements.getJSONObject(i);
                            double eLat = el.has("lat") ? el.getDouble("lat")
                                    : (el.has("center") ? el.getJSONObject("center").getDouble("lat") : 0);
                            double eLng = el.has("lon") ? el.getDouble("lon")
                                    : (el.has("center") ? el.getJSONObject("center").getDouble("lon") : 0);
                            if (eLat == 0 && eLng == 0) continue;

                            JSONObject tags = el.optJSONObject("tags");
                            if (tags == null) continue;
                            String amenity = tags.optString("amenity", "hospital");

                            String type = "hospital";
                            String icon = "🏥";
                            String defaultLabel = "Emergency Hospital";
                            String hotline = "108";
                            if ("police".equals(amenity)) {
                                type = "police_station";
                                icon = "🚓";
                                defaultLabel = "Police Station";
                                hotline = "112";
                            } else if ("fire_station".equals(amenity)) {
                                type = "fire_station";
                                icon = "🚒";
                                defaultLabel = "Fire Station";
                                hotline = "101";
                            } else if ("pharmacy".equals(amenity)) {
                                type = "pharmacy";
                                icon = "💊";
                                defaultLabel = "Medical Pharmacy";
                                hotline = "108";
                            }

                            String name = tags.optString("name", defaultLabel);
                            String phone = tags.optString("phone", tags.optString("contact:phone", hotline));
                            String street = tags.optString("addr:street", "");
                            addAmenityIfNearby(results, seen, lat, lng,
                                    "osm_" + el.optString("id", String.valueOf(i)),
                                    name, type, eLat, eLng, icon, phone, street);
                        }
                        return;
                    }
                }
            } catch (Exception ignored) {}
        }
    }

    private static void queryPhotonCategory(
            double lat,
            double lng,
            String qWord,
            String osmTagValue,
            String type,
            String icon,
            String defaultLabel,
            String hotline,
            List<CivicAmenity> results,
            Set<String> seen
    ) {
        try {
            double delta = 0.18;
            String urlStr = String.format(Locale.US,
                    "https://photon.komoot.io/api/?q=%s&osm_tag=amenity:%s&lat=%.5f&lon=%.5f&bbox=%.4f,%.4f,%.4f,%.4f&limit=8",
                    URLEncoder.encode(qWord, "UTF-8"),
                    URLEncoder.encode(osmTagValue, "UTF-8"),
                    lat, lng,
                    lng - delta, lat - delta, lng + delta, lat + delta);

            URL url = new URL(urlStr);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("User-Agent", "CityFix-Android-Native/2.0 (+https://cityfix-civic.vercel.app)");
            conn.setConnectTimeout(4500);
            conn.setReadTimeout(5000);

            if (conn.getResponseCode() == 200) {
                BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();

                JSONObject root = new JSONObject(sb.toString());
                JSONArray features = root.optJSONArray("features");
                if (features != null) {
                    for (int i = 0; i < features.length(); i++) {
                        JSONObject f = features.getJSONObject(i);
                        JSONObject geom = f.optJSONObject("geometry");
                        JSONArray coords = geom != null ? geom.optJSONArray("coordinates") : null;
                        if (coords == null || coords.length() < 2) continue;

                        double eLng = coords.optDouble(0, 0);
                        double eLat = coords.optDouble(1, 0);
                        if (eLat == 0 && eLng == 0) continue;

                        JSONObject props = f.optJSONObject("properties");
                        String name = props != null ? props.optString("name", defaultLabel) : defaultLabel;
                        String street = props != null
                                ? props.optString("street", props.optString("locality", props.optString("city", "")))
                                : "";
                        String id = props != null ? "ph_" + props.optString("osm_id", type + "_" + i) : "ph_" + type + "_" + i;

                        addAmenityIfNearby(results, seen, lat, lng,
                                id, name, type, eLat, eLng, icon, hotline, street);
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private static void queryNominatimBoundedCategory(
            double lat,
            double lng,
            String qWord,
            String type,
            String icon,
            String defaultLabel,
            String hotline,
            List<CivicAmenity> results,
            Set<String> seen
    ) {
        try {
            double delta = 0.14;
            String viewbox = String.format(Locale.US, "%.4f,%.4f,%.4f,%.4f",
                    lng - delta, lat + delta, lng + delta, lat - delta);
            String urlStr = String.format(Locale.US,
                    "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=%s&viewbox=%s&bounded=1&limit=6",
                    URLEncoder.encode(qWord, "UTF-8"),
                    URLEncoder.encode(viewbox, "UTF-8"));

            URL url = new URL(urlStr);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("User-Agent", "CityFix-Android-Native/2.0 (+https://cityfix-civic.vercel.app)");
            conn.setConnectTimeout(4500);
            conn.setReadTimeout(5000);

            if (conn.getResponseCode() == 200) {
                BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();

                JSONArray arr = new JSONArray(sb.toString());
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    double eLat = Double.parseDouble(obj.optString("lat", "0"));
                    double eLng = Double.parseDouble(obj.optString("lon", "0"));
                    if (eLat == 0 && eLng == 0) continue;

                    String name = obj.optString("name", "");
                    if (name.isEmpty()) {
                        String disp = obj.optString("display_name", defaultLabel);
                        name = disp.contains(",") ? disp.split(",")[0].trim() : disp;
                    }
                    addAmenityIfNearby(results, seen, lat, lng,
                            "nom_" + obj.optString("osm_id", type + "_" + i),
                            name, type, eLat, eLng, icon, hotline, "");
                }
            }
        } catch (Exception ignored) {}
    }

    /**
     * Fetches real emergency facilities strictly near the user's live `(lat, lng)` coordinates.
     * Never falls back to hardcoded Delhi coordinates.
     */
    public static void fetchNearby(final double lat, final double lng, final EmergencyCallback callback) {
        new Thread(() -> {
            final List<CivicAmenity> results = Collections.synchronizedList(new ArrayList<>());
            final Set<String> seen = Collections.synchronizedSet(new HashSet<>());

            ExecutorService pool = Executors.newFixedThreadPool(5);
            CountDownLatch latch = new CountDownLatch(5);

            pool.execute(() -> {
                try { queryOverpassFast(lat, lng, results, seen); } finally { latch.countDown(); }
            });
            pool.execute(() -> {
                try { queryPhotonCategory(lat, lng, "hospital", "hospital", "hospital", "🏥", "Emergency Hospital", "108", results, seen); }
                finally { latch.countDown(); }
            });
            pool.execute(() -> {
                try { queryPhotonCategory(lat, lng, "police", "police", "police_station", "🚓", "Police Station", "112", results, seen); }
                finally { latch.countDown(); }
            });
            pool.execute(() -> {
                try { queryPhotonCategory(lat, lng, "fire", "fire_station", "fire_station", "🚒", "Fire Station", "101", results, seen); }
                finally { latch.countDown(); }
            });
            pool.execute(() -> {
                try { queryPhotonCategory(lat, lng, "pharmacy", "pharmacy", "pharmacy", "💊", "Medical Pharmacy", "108", results, seen); }
                finally { latch.countDown(); }
            });

            try {
                latch.await(6, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {}
            pool.shutdownNow();

            // Check if key categories are missing and query Nominatim bounded as backup
            Set<String> presentTypes = new HashSet<>();
            synchronized (results) {
                for (CivicAmenity a : results) presentTypes.add(a.type);
            }
            if (!presentTypes.contains("hospital")) {
                queryNominatimBoundedCategory(lat, lng, "hospital", "hospital", "🏥", "Emergency Hospital", "108", results, seen);
            }
            if (!presentTypes.contains("police_station")) {
                queryNominatimBoundedCategory(lat, lng, "police station", "police_station", "🚓", "Police Station", "112", results, seen);
            }
            if (!presentTypes.contains("fire_station")) {
                queryNominatimBoundedCategory(lat, lng, "fire station", "fire_station", "🚒", "Fire Station", "101", results, seen);
            }

            List<CivicAmenity> finalSorted;
            synchronized (results) {
                finalSorted = new ArrayList<>(results);
            }
            Collections.sort(finalSorted, (a, b) -> Double.compare(
                    haversineKm(lat, lng, a.latitude, a.longitude),
                    haversineKm(lat, lng, b.latitude, b.longitude)));

            callback.onResults(finalSorted);
        }).start();
    }
}
