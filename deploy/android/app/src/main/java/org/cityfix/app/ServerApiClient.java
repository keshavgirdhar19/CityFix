package org.cityfix.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class ServerApiClient {

    private static final String PREFS_NAME = "cityfix_prefs";
    private static final String KEY_SERVER_URL = "server_url";

    // Default auto-discovery order: Live Vercel Production -> Local LAN -> Emulator Host -> USB Loopback
    private static final String[] DEFAULT_CANDIDATES = {
        "https://cityfix-civic.vercel.app",
        "http://10.112.151.33:3000",
        "http://10.0.2.2:3000",
        "http://127.0.0.1:3000"
    };

    public static class CitizenProfile {
        public String id;
        public String username;
        public String email;
        public int points;

        public CitizenProfile(String id, String username, String email, int points) {
            this.id = id;
            this.username = username;
            this.email = email;
            this.points = points;
        }
    }

    public interface ProblemsCallback {
        void onSuccess(List<CivicProblem> problems, String connectedServerUrl);
        void onError(String message);
    }

    public interface MutationCallback {
        void onSuccess(String message);
        void onError(String message);
    }

    public interface AuthCallback {
        void onSuccess(CitizenProfile user, String message);
        void onError(String message);
    }

    public interface LocateCallback {
        void onLocated(double lat, double lng, String label);
        void onUnavailable();
    }

    private final Context context;
    private String activeBaseUrl;

    public ServerApiClient(Context context) {
        this.context = context.getApplicationContext();
        SharedPreferences prefs = this.context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String saved = prefs.getString(KEY_SERVER_URL, "");
        if (saved != null && !saved.trim().isEmpty()) {
            this.activeBaseUrl = normalizeBaseUrl(saved);
        } else {
            this.activeBaseUrl = DEFAULT_CANDIDATES[0];
        }
    }

    public String getServerUrl() {
        return activeBaseUrl;
    }

    public void setServerUrl(String url) {
        String norm = normalizeBaseUrl(url);
        this.activeBaseUrl = norm;
        SharedPreferences prefs = this.context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_SERVER_URL, norm).apply();
    }

    private String normalizeBaseUrl(String raw) {
        String cleaned = raw.trim().replaceAll("/+$", "");
        if (cleaned.endsWith("/api")) {
            cleaned = cleaned.substring(0, cleaned.length() - 4);
        }
        if (!cleaned.startsWith("http://") && !cleaned.startsWith("https://")) {
            cleaned = "https://" + cleaned;
        }
        return cleaned;
    }

    private List<String> getOrderedCandidates() {
        List<String> list = new ArrayList<>();
        if (activeBaseUrl != null && !activeBaseUrl.isEmpty()) {
            list.add(activeBaseUrl);
        }
        for (String c : DEFAULT_CANDIDATES) {
            if (!list.contains(c)) list.add(c);
        }
        return list;
    }

    private String readStream(HttpURLConnection conn, boolean isError) {
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(
                    isError ? conn.getErrorStream() : conn.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            br.close();
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    // --- 1. FETCH ALL PERSISTED PROBLEMS FROM SHARED SERVER PROBLEMS DB ---
    public void fetchComplaints(final ProblemsCallback callback) {
        new Thread(() -> {
            List<String> candidates = getOrderedCandidates();
            String lastErr = "Server unreachable";
            for (String base : candidates) {
                try {
                    URL url = new URL(base + "/api/complaints");
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(4000);
                    conn.setReadTimeout(5000);

                    if (conn.getResponseCode() == 200) {
                        String body = readStream(conn, false);
                        JSONObject root = new JSONObject(body);
                        JSONArray arr = root.optJSONArray("data");
                        List<CivicProblem> problems = new ArrayList<>();
                        if (arr != null) {
                            for (int i = 0; i < arr.length(); i++) {
                                JSONObject obj = arr.getJSONObject(i);
                                JSONObject loc = obj.optJSONObject("location");
                                double lat = loc != null ? loc.optDouble("lat", 28.6139) : 28.6139;
                                double lng = loc != null ? loc.optDouble("lng", 77.2090) : 77.2090;
                                problems.add(new CivicProblem(
                                    obj.optString("id"),
                                    obj.optString("title", "Pinned Issue"),
                                    obj.optString("description", ""),
                                    obj.optString("category", "pothole"),
                                    obj.optString("severity", "high"),
                                    obj.optInt("importanceScore", 75) >= 85 ? 5 : 4,
                                    lat, lng,
                                    obj.optString("status", "submitted"),
                                    System.currentTimeMillis(),
                                    obj.optInt("upvotes", 1)
                                ));
                            }
                        }
                        this.activeBaseUrl = base;
                        callback.onSuccess(problems, base);
                        return;
                    }
                } catch (Exception e) {
                    lastErr = e.getMessage();
                }
            }
            callback.onError("Cannot reach Server DB (" + activeBaseUrl + "). " + lastErr);
        }).start();
    }

    // --- 2. CREATE PROBLEM ON SHARED SERVER PROBLEMS DB ---
    public void createComplaint(final CivicProblem p, final String reporterName, final MutationCallback callback) {
        new Thread(() -> {
            try {
                JSONObject loc = new JSONObject();
                loc.put("lat", p.latitude);
                loc.put("lng", p.longitude);
                loc.put("address", String.format(Locale.US, "Android Pin (%.4f, %.4f)", p.latitude, p.longitude));

                JSONObject payload = new JSONObject();
                payload.put("id", p.id);
                payload.put("title", p.title);
                payload.put("description", p.description);
                payload.put("category", p.category);
                payload.put("severity", p.severity);
                payload.put("user_name", reporterName != null ? reporterName : "Android Citizen");
                payload.put("location", loc);

                URL url = new URL(activeBaseUrl + "/api/complaints");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(6000);

                OutputStream os = conn.getOutputStream();
                os.write(payload.toString().getBytes("UTF-8"));
                os.close();

                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    callback.onSuccess("Saved permanently to shared Server Database!");
                } else {
                    callback.onError("Server error (" + code + "): " + readStream(conn, true));
                }
            } catch (Exception e) {
                callback.onError("Cannot save to Server DB (" + activeBaseUrl + "): " + e.getMessage());
            }
        }).start();
    }

    // --- 3. DELETE PROBLEM FROM SHARED SERVER PROBLEMS DB ---
    public void deleteComplaint(final String id, final MutationCallback callback) {
        new Thread(() -> {
            try {
                String encoded = URLEncoder.encode(id, "UTF-8");
                URL url = new URL(activeBaseUrl + "/api/complaints/" + encoded);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("DELETE");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(6000);

                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    callback.onSuccess("Problem permanently removed from Server Database!");
                } else {
                    callback.onError("Failed to remove problem (" + code + ")");
                }
            } catch (Exception e) {
                callback.onError("Server connection failed: " + e.getMessage());
            }
        }).start();
    }

    // --- 4. CITIZEN SIGN UP (SEPARATE SERVER AUTH DATABASE: EMAIL, USERNAME, PASSWORD) ---
    public void signUp(final String email, final String username, final String password, final AuthCallback callback) {
        new Thread(() -> {
            try {
                JSONObject payload = new JSONObject();
                payload.put("email", email);
                payload.put("username", username);
                payload.put("password", password);

                URL url = new URL(activeBaseUrl + "/api/auth/signup");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(6000);

                OutputStream os = conn.getOutputStream();
                os.write(payload.toString().getBytes("UTF-8"));
                os.close();

                int code = conn.getResponseCode();
                String body = readStream(conn, code >= 400);
                JSONObject json = new JSONObject(body);

                if (code >= 200 && code < 300 && json.optBoolean("success", false)) {
                    JSONObject u = json.getJSONObject("user");
                    CitizenProfile profile = new CitizenProfile(
                        u.optString("id"),
                        u.optString("username", username),
                        u.optString("email", email),
                        u.optInt("points", 50)
                    );
                    callback.onSuccess(profile, "Registered cleanly in Server Auth DB!");
                } else {
                    callback.onError(json.optString("error", "Sign up failed"));
                }
            } catch (Exception e) {
                callback.onError("Cannot reach Auth Server (" + activeBaseUrl + "): " + e.getMessage());
            }
        }).start();
    }

    // --- 5. CITIZEN LOGIN (SEPARATE SERVER AUTH DATABASE: USERNAME OR EMAIL, PASSWORD) ---
    public void login(final String usernameOrEmail, final String password, final AuthCallback callback) {
        new Thread(() -> {
            try {
                JSONObject payload = new JSONObject();
                payload.put("username", usernameOrEmail);
                payload.put("email", usernameOrEmail);
                payload.put("password", password);

                URL url = new URL(activeBaseUrl + "/api/auth/login");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(6000);

                OutputStream os = conn.getOutputStream();
                os.write(payload.toString().getBytes("UTF-8"));
                os.close();

                int code = conn.getResponseCode();
                String body = readStream(conn, code >= 400);
                JSONObject json = new JSONObject(body);

                if (code == 200 && json.optBoolean("success", false)) {
                    JSONObject u = json.getJSONObject("user");
                    CitizenProfile profile = new CitizenProfile(
                        u.optString("id"),
                        u.optString("username", usernameOrEmail),
                        u.optString("email", ""),
                        u.optInt("points", 50)
                    );
                    callback.onSuccess(profile, "Signed in via Server Auth DB!");
                } else {
                    callback.onError(json.optString("error", "Invalid username/email or password"));
                }
            } catch (Exception e) {
                callback.onError("Cannot reach Auth Server (" + activeBaseUrl + "): " + e.getMessage());
            }
        }).start();
    }

    // --- 6. APPROXIMATE LIVE NETWORK LOCATION (VERCEL EDGE IP GEO FALLBACK) ---
    public void locateApprox(final LocateCallback callback) {
        new Thread(() -> {
            try {
                URL url = new URL(activeBaseUrl + "/api/locate");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(4000);
                conn.setReadTimeout(4500);

                if (conn.getResponseCode() == 200) {
                    String body = readStream(conn, false);
                    JSONObject json = new JSONObject(body);
                    if (json.optBoolean("success", false) && json.has("lat") && json.has("lng")) {
                        double lat = json.getDouble("lat");
                        double lng = json.getDouble("lng");
                        String label = json.optString("label", "Live Network Location");
                        callback.onLocated(lat, lng, label);
                        return;
                    }
                }
            } catch (Exception ignored) {}
            callback.onUnavailable();
        }).start();
    }
}
