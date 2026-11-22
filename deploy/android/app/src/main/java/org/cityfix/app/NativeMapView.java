package org.cityfix.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.os.Handler;
import android.os.Looper;
import android.util.AttributeSet;
import android.util.LruCache;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.ScaleGestureDetector;
import android.view.View;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class NativeMapView extends View implements ScaleGestureDetector.OnScaleGestureListener {

    public interface OnMarkerClickListener {
        void onProblemClick(CivicProblem problem);
        void onAmenityClick(CivicAmenity amenity);
    }

    private double centerLat = 28.6139; // Default: Central Delhi
    private double centerLng = 77.2090;
    private float zoom = 14.5f;

    private double userLat = 0.0;
    private double userLng = 0.0;
    private float compassHeading = 0.0f;
    private boolean isNavigating = false;

    private double destLat = 0.0;
    private double destLng = 0.0;
    private boolean hasDestination = false;

    private double startLat = 0.0;
    private double startLng = 0.0;
    private boolean hasStartPoint = false;

    private List<double[]> routeCoordinates = new ArrayList<>();
    private List<CivicProblem> problems = new ArrayList<>();
    private List<CivicAmenity> amenities = new ArrayList<>();

    private OnMarkerClickListener markerClickListener;
    private OnMapClickListener mapClickListener;

    public interface OnMapClickListener {
        void onMapClick(double lat, double lng);
    }

    // Drawing paints
    private final Paint tilePaint = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Paint gridPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint routeOuterPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint routeInnerPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint markerBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint markerBorderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gpsPulsePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gpsCorePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint arrowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

    // Tile management
    private static final int TILE_SIZE = 256;
    private final LruCache<String, Bitmap> tileCache;
    private final Set<String> pendingTiles = Collections.synchronizedSet(new HashSet<>());
    private final ExecutorService tileLoader = Executors.newFixedThreadPool(4);
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private File cacheDir;

    // Gesture handling
    private final ScaleGestureDetector scaleDetector;
    private final GestureDetector gestureDetector;
    private float lastTouchX, lastTouchY;
    private boolean isDragging = false;
    private long pulseStartTime = System.currentTimeMillis();

    public NativeMapView(Context context) {
        this(context, null);
    }

    public NativeMapView(Context context, AttributeSet attrs) {
        super(context, attrs);

        // In-memory tile cache (approx 32MB)
        final int maxMemory = (int) (Runtime.getRuntime().maxMemory() / 1024);
        final int cacheSize = maxMemory / 8;
        tileCache = new LruCache<String, Bitmap>(cacheSize) {
            @Override
            protected int sizeOf(String key, Bitmap bitmap) {
                return bitmap.getByteCount() / 1024;
            }
        };

        try {
            cacheDir = new File(context.getCacheDir(), "osm_tiles");
            if (!cacheDir.exists()) cacheDir.mkdirs();
        } catch (Exception e) {
            e.printStackTrace();
        }

        scaleDetector = new ScaleGestureDetector(context, this);
        gestureDetector = new GestureDetector(context, new GestureDetector.SimpleOnGestureListener() {
            @Override
            public boolean onDoubleTap(MotionEvent e) {
                zoom = Math.min(19.0f, zoom + 1.0f);
                invalidate();
                return true;
            }

            @Override
            public boolean onSingleTapConfirmed(MotionEvent e) {
                handleTap(e.getX(), e.getY());
                return true;
            }
        });

        initPaints();
    }

    private void initPaints() {
        gridPaint.setColor(0xff1e293b);
        gridPaint.setStrokeWidth(1.5f);
        gridPaint.setStyle(Paint.Style.STROKE);

        routeOuterPaint.setColor(0x801e40af);
        routeOuterPaint.setStrokeWidth(22f);
        routeOuterPaint.setStyle(Paint.Style.STROKE);
        routeOuterPaint.setStrokeCap(Paint.Cap.ROUND);
        routeOuterPaint.setStrokeJoin(Paint.Join.ROUND);

        routeInnerPaint.setColor(0xff2563eb);
        routeInnerPaint.setStrokeWidth(13f);
        routeInnerPaint.setStyle(Paint.Style.STROKE);
        routeInnerPaint.setStrokeCap(Paint.Cap.ROUND);
        routeInnerPaint.setStrokeJoin(Paint.Join.ROUND);

        markerBgPaint.setStyle(Paint.Style.FILL);
        markerBorderPaint.setStyle(Paint.Style.STROKE);
        markerBorderPaint.setStrokeWidth(3f);

        textPaint.setColor(Color.WHITE);
        textPaint.setTextSize(32f);
        textPaint.setTextAlign(Paint.Align.CENTER);

        gpsPulsePaint.setColor(0x403b82f6);
        gpsPulsePaint.setStyle(Paint.Style.FILL);

        gpsCorePaint.setColor(0xff2563eb);
        gpsCorePaint.setStyle(Paint.Style.FILL);

        arrowPaint.setColor(Color.WHITE);
        arrowPaint.setStyle(Paint.Style.FILL_AND_STROKE);
        arrowPaint.setStrokeWidth(2f);
    }

    public void setMarkerClickListener(OnMarkerClickListener listener) {
        this.markerClickListener = listener;
    }

    public void setCenter(double lat, double lng) {
        this.centerLat = lat;
        this.centerLng = lng;
        invalidate();
    }

    public void setZoom(float zoom) {
        this.zoom = Math.max(3.0f, Math.min(19.0f, zoom));
        invalidate();
    }

    public void setUserLocation(double lat, double lng) {
        this.userLat = lat;
        this.userLng = lng;
        if (isNavigating) {
            this.centerLat = lat;
            this.centerLng = lng;
        }
        invalidate();
    }

    public void setCompassHeading(float degrees) {
        this.compassHeading = degrees;
        if (isNavigating) {
            invalidate();
        }
    }

    public void setIsNavigating(boolean navigating) {
        this.isNavigating = navigating;
        if (navigating) {
            this.zoom = 16.5f;
            if (userLat != 0.0) {
                this.centerLat = userLat;
                this.centerLng = userLng;
            }
        }
        invalidate();
    }

    public void setDestination(double lat, double lng) {
        this.destLat = lat;
        this.destLng = lng;
        this.hasDestination = true;
        invalidate();
    }

    public void clearDestination() {
        this.hasDestination = false;
        this.routeCoordinates.clear();
        invalidate();
    }

    public void setStartPoint(double lat, double lng) {
        this.startLat = lat;
        this.startLng = lng;
        this.hasStartPoint = true;
        invalidate();
    }

    public void clearStartPoint() {
        this.hasStartPoint = false;
        invalidate();
    }

    public void setOnMapClickListener(OnMapClickListener listener) {
        this.mapClickListener = listener;
    }

    public void setRoute(List<double[]> coords) {
        this.routeCoordinates = coords != null ? coords : new ArrayList<>();
        invalidate();
    }

    public void setProblems(List<CivicProblem> list) {
        this.problems = list != null ? list : new ArrayList<>();
        invalidate();
    }

    public void setAmenities(List<CivicAmenity> list) {
        this.amenities = list != null ? list : new ArrayList<>();
        invalidate();
    }

    public void centerOnUser() {
        if (userLat != 0.0 && userLng != 0.0) {
            this.centerLat = userLat;
            this.centerLng = userLng;
            this.zoom = 15.5f;
            invalidate();
        }
    }

    // --- Spherical Mercator Projections ---
    private double lngToTileX(double lng, int z) {
        return (lng + 180.0) / 360.0 * (1 << z);
    }

    private double latToTileY(double lat, int z) {
        double rad = Math.toRadians(lat);
        return (1.0 - Math.log(Math.tan(rad) + 1.0 / Math.cos(rad)) / Math.PI) / 2.0 * (1 << z);
    }

    private float latLngToScreenX(double lng, int width) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double cX = lngToTileX(centerLng, intZoom) * TILE_SIZE * scale;
        double pX = lngToTileX(lng, intZoom) * TILE_SIZE * scale;
        return (float) (width / 2.0 + (pX - cX));
    }

    private float latLngToScreenY(double lat, int height) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double cY = latToTileY(centerLat, intZoom) * TILE_SIZE * scale;
        double pY = latToTileY(lat, intZoom) * TILE_SIZE * scale;
        return (float) (height / 2.0 + (pY - cY));
    }

    private double screenToLng(float screenX, int width) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double cX = lngToTileX(centerLng, intZoom) * TILE_SIZE * scale;
        double pX = cX + (screenX - width / 2.0);
        double tileX = pX / (TILE_SIZE * scale);
        return tileX / (1 << intZoom) * 360.0 - 180.0;
    }

    private double screenToLat(float screenY, int height) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double cY = latToTileY(centerLat, intZoom) * TILE_SIZE * scale;
        double pY = cY + (screenY - height / 2.0);
        double tileY = pY / (TILE_SIZE * scale);
        double n = Math.PI - 2.0 * Math.PI * tileY / (1 << intZoom);
        return Math.toDegrees(Math.atan(Math.sinh(n)));
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);

        int width = getWidth();
        int height = getHeight();
        if (width <= 0 || height <= 0) return;

        // 1. Draw Map Canvas Background (Dark Modern Navy)
        canvas.drawColor(0xff0b1120);

        // 2. Render OpenStreetMap Raster Tiles
        drawTiles(canvas, width, height);

        // 3. Render Route Polylines
        drawRoute(canvas, width, height);

        // 4. Render Destination & Start Pins
        if (hasDestination) {
            float dx = latLngToScreenX(destLng, width);
            float dy = latLngToScreenY(destLat, height);
            drawDestinationPin(canvas, dx, dy);
        }
        if (hasStartPoint) {
            float sx = latLngToScreenX(startLng, width);
            float sy = latLngToScreenY(startLat, height);
            drawStartPin(canvas, sx, sy);
        }

        // 5. Render Civic Problems / Hazard Markers
        drawProblems(canvas, width, height);

        // 6. Render Civic Amenities (Petrol, Tolls, Police, CCTV)
        drawAmenities(canvas, width, height);

        // 7. Render Real-Time GPS User Beacon & Directional Arrow
        if (userLat != 0.0 && userLng != 0.0) {
            float ux = latLngToScreenX(userLng, width);
            float uy = latLngToScreenY(userLat, height);
            drawGpsBeacon(canvas, ux, uy);
        }

        // Pulse animation loop
        long elapsed = System.currentTimeMillis() - pulseStartTime;
        if (elapsed > 1800) pulseStartTime = System.currentTimeMillis();
        postInvalidateDelayed(60);
    }

    private void drawTiles(Canvas canvas, int width, int height) {
        int intZoom = (int) Math.floor(zoom);
        intZoom = Math.max(0, Math.min(19, intZoom));
        double scale = Math.pow(2.0, zoom - intZoom);
        float scaledTileSize = (float) (TILE_SIZE * scale);

        double centerTileX = lngToTileX(centerLng, intZoom);
        double centerTileY = latToTileY(centerLat, intZoom);

        int minTileX = (int) Math.floor(centerTileX - (width / 2.0) / scaledTileSize) - 1;
        int maxTileX = (int) Math.ceil(centerTileX + (width / 2.0) / scaledTileSize) + 1;
        int minTileY = (int) Math.floor(centerTileY - (height / 2.0) / scaledTileSize) - 1;
        int maxTileY = (int) Math.ceil(centerTileY + (height / 2.0) / scaledTileSize) + 1;

        int numTiles = 1 << intZoom;

        for (int tx = minTileX; tx <= maxTileX; tx++) {
            for (int ty = minTileY; ty <= maxTileY; ty++) {
                if (ty < 0 || ty >= numTiles) continue;
                int wrappedX = ((tx % numTiles) + numTiles) % numTiles;

                float left = (float) (width / 2.0 + (tx - centerTileX) * scaledTileSize);
                float top = (float) (height / 2.0 + (ty - centerTileY) * scaledTileSize);
                RectF destRect = new RectF(left, top, left + scaledTileSize, top + scaledTileSize);

                String tileKey = intZoom + "_" + wrappedX + "_" + ty;
                Bitmap bmp = tileCache.get(tileKey);

                if (bmp != null) {
                    canvas.drawBitmap(bmp, null, destRect, tilePaint);
                } else {
                    // Draw subtle grid line
                    canvas.drawRect(destRect, gridPaint);
                    requestTile(intZoom, wrappedX, ty, tileKey);
                }
            }
        }
    }

    private void requestTile(final int z, final int x, final int y, final String key) {
        if (pendingTiles.contains(key)) return;
        pendingTiles.add(key);

        tileLoader.execute(() -> {
            Bitmap bmp = loadTileFromDisk(key);
            if (bmp == null) {
                bmp = downloadTileFromOsm(z, x, y);
                if (bmp != null) saveTileToDisk(key, bmp);
            }

            if (bmp != null) {
                tileCache.put(key, bmp);
                mainHandler.post(this::invalidate);
            }
            pendingTiles.remove(key);
        });
    }

    private Bitmap downloadTileFromOsm(int z, int x, int y) {
        try {
            String urlStr = "https://tile.openstreetmap.org/" + z + "/" + x + "/" + y + ".png";
            URL url = new URL(urlStr);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("User-Agent", "CityFix-Android-Native/1.0 (OpenStreetMap Civic Safety)");
            conn.setConnectTimeout(4000);
            conn.setReadTimeout(4000);
            if (conn.getResponseCode() == 200) {
                InputStream in = conn.getInputStream();
                Bitmap b = BitmapFactory.decodeStream(in);
                in.close();
                return b;
            }
        } catch (Exception ignored) {}
        return null;
    }

    private Bitmap loadTileFromDisk(String key) {
        if (cacheDir == null) return null;
        try {
            File f = new File(cacheDir, key + ".png");
            if (f.exists()) {
                return BitmapFactory.decodeFile(f.getAbsolutePath());
            }
        } catch (Exception ignored) {}
        return null;
    }

    private void saveTileToDisk(String key, Bitmap bmp) {
        if (cacheDir == null || bmp == null) return;
        try {
            File f = new File(cacheDir, key + ".png");
            FileOutputStream out = new FileOutputStream(f);
            bmp.compress(Bitmap.CompressFormat.PNG, 90, out);
            out.flush();
            out.close();
        } catch (Exception ignored) {}
    }

    private void drawRoute(Canvas canvas, int width, int height) {
        if (routeCoordinates == null || routeCoordinates.size() < 2) return;

        Path path = new Path();
        boolean first = true;
        for (double[] pt : routeCoordinates) {
            float px = latLngToScreenX(pt[1], width);
            float py = latLngToScreenY(pt[0], height);
            if (first) {
                path.moveTo(px, py);
                first = false;
            } else {
                path.lineTo(px, py);
            }
        }

        // Draw outer halo and inner vibrant line
        if (isNavigating) {
            routeOuterPaint.setColor(0x80047857); // emerald glow
            routeInnerPaint.setColor(0xff10b981); // emerald green
        } else {
            routeOuterPaint.setColor(0x801e40af); // blue halo
            routeInnerPaint.setColor(0xff2563eb); // electric blue
        }

        canvas.drawPath(path, routeOuterPaint);
        canvas.drawPath(path, routeInnerPaint);
    }

    private void drawDestinationPin(Canvas canvas, float x, float y) {
        Paint pinPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        pinPaint.setColor(0xffea4335); // Google red
        pinPaint.setStyle(Paint.Style.FILL);

        // Pin shadow
        Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        shadowPaint.setColor(0x66000000);
        canvas.drawCircle(x, y + 4, 16f, shadowPaint);

        // Teardrop / Circle
        canvas.drawCircle(x, y - 22, 18f, pinPaint);
        Path pinTail = new Path();
        pinTail.moveTo(x - 14, y - 16);
        pinTail.lineTo(x + 14, y - 16);
        pinTail.lineTo(x, y);
        pinTail.close();
        canvas.drawPath(pinTail, pinPaint);

        // White core dot
        pinPaint.setColor(Color.WHITE);
        canvas.drawCircle(x, y - 22, 7f, pinPaint);
    }

    private void drawStartPin(Canvas canvas, float x, float y) {
        Paint pinPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        pinPaint.setColor(0xff10b981); // Emerald green
        pinPaint.setStyle(Paint.Style.FILL);

        // Pin shadow
        Paint shadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        shadowPaint.setColor(0x66000000);
        canvas.drawCircle(x, y + 4, 16f, shadowPaint);

        // Teardrop / Circle
        canvas.drawCircle(x, y - 22, 18f, pinPaint);
        Path pinTail = new Path();
        pinTail.moveTo(x - 14, y - 16);
        pinTail.lineTo(x + 14, y - 16);
        pinTail.lineTo(x, y);
        pinTail.close();
        canvas.drawPath(pinTail, pinPaint);

        // White core dot
        pinPaint.setColor(Color.WHITE);
        canvas.drawCircle(x, y - 22, 7f, pinPaint);
    }

    private void drawProblems(Canvas canvas, int width, int height) {
        if (problems == null) return;
        for (CivicProblem p : problems) {
            float px = latLngToScreenX(p.longitude, width);
            float py = latLngToScreenY(p.latitude, height);

            if (px < -60 || px > width + 60 || py < -60 || py > height + 60) continue;

            // Background circle
            markerBgPaint.setColor(0xee0f172a); // dark slate
            canvas.drawCircle(px, py, 26f, markerBgPaint);

            // Severity border
            markerBorderPaint.setColor(p.getSeverityColor());
            canvas.drawCircle(px, py, 26f, markerBorderPaint);

            // Category Emoji
            textPaint.setTextSize(26f);
            canvas.drawText(p.getCategoryEmoji(), px, py + 9f, textPaint);
        }
    }

    private void drawAmenities(Canvas canvas, int width, int height) {
        if (amenities == null) return;
        for (CivicAmenity a : amenities) {
            float px = latLngToScreenX(a.longitude, width);
            float py = latLngToScreenY(a.latitude, height);

            if (px < -60 || px > width + 60 || py < -60 || py > height + 60) continue;

            markerBgPaint.setColor(a.getBadgeColor());
            canvas.drawCircle(px, py, 22f, markerBgPaint);

            markerBorderPaint.setColor(Color.WHITE);
            canvas.drawCircle(px, py, 22f, markerBorderPaint);

            textPaint.setTextSize(22f);
            canvas.drawText(a.icon, px, py + 8f, textPaint);
        }
    }

    private void drawGpsBeacon(Canvas canvas, float x, float y) {
        long elapsed = System.currentTimeMillis() - pulseStartTime;
        float progress = (elapsed % 1800) / 1800.0f;
        float pulseRadius = 24f + progress * 55f;
        int alpha = (int) (120 * (1.0f - progress));

        gpsPulsePaint.setColor(0x003b82f6 | (alpha << 24));
        canvas.drawCircle(x, y, pulseRadius, gpsPulsePaint);

        if (isNavigating) {
            // Google Maps Navigation Vehicle Arrow rotating with compass
            canvas.save();
            canvas.rotate(compassHeading, x, y);

            // Green/Emerald rotating navigation cursor
            Paint puckBg = new Paint(Paint.ANTI_ALIAS_FLAG);
            puckBg.setColor(0xff059669); // emerald
            canvas.drawCircle(x, y, 22f, puckBg);

            Paint puckBorder = new Paint(Paint.ANTI_ALIAS_FLAG);
            puckBorder.setColor(Color.WHITE);
            puckBorder.setStyle(Paint.Style.STROKE);
            puckBorder.setStrokeWidth(4f);
            canvas.drawCircle(x, y, 22f, puckBorder);

            // Arrow
            Path arrow = new Path();
            arrow.moveTo(x, y - 14f);
            arrow.lineTo(x + 9f, y + 10f);
            arrow.lineTo(x, y + 5f);
            arrow.lineTo(x - 9f, y + 10f);
            arrow.close();
            canvas.drawPath(arrow, arrowPaint);

            canvas.restore();
        } else {
            // Standard Google Blue GPS dot
            Paint coreBorder = new Paint(Paint.ANTI_ALIAS_FLAG);
            coreBorder.setColor(Color.WHITE);
            canvas.drawCircle(x, y, 16f, coreBorder);

            gpsCorePaint.setColor(0xff2563eb);
            canvas.drawCircle(x, y, 12f, gpsCorePaint);
        }
    }

    private void handleTap(float touchX, float touchY) {
        int width = getWidth();
        int height = getHeight();

        // Check problem markers
        if (problems != null) {
            for (CivicProblem p : problems) {
                float px = latLngToScreenX(p.longitude, width);
                float py = latLngToScreenY(p.latitude, height);
                float dist = (float) Math.hypot(touchX - px, touchY - py);
                if (dist <= 40f) {
                    if (markerClickListener != null) markerClickListener.onProblemClick(p);
                    return;
                }
            }
        }

        // Check amenity markers
        if (amenities != null) {
            for (CivicAmenity a : amenities) {
                float px = latLngToScreenX(a.longitude, width);
                float py = latLngToScreenY(a.latitude, height);
                float dist = (float) Math.hypot(touchX - px, touchY - py);
                if (dist <= 40f) {
                    if (markerClickListener != null) markerClickListener.onAmenityClick(a);
                    return;
                }
            }
        }

        // If not tapping on any marker, trigger map click with physical coordinates
        if (mapClickListener != null) {
            double tapLng = screenToLng(touchX, width);
            double tapLat = screenToLat(touchY, height);
            mapClickListener.onMapClick(tapLat, tapLng);
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        scaleDetector.onTouchEvent(event);
        gestureDetector.onTouchEvent(event);

        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                lastTouchX = event.getX();
                lastTouchY = event.getY();
                isDragging = true;
                break;
            case MotionEvent.ACTION_MOVE:
                if (!scaleDetector.isInProgress() && isDragging) {
                    float dx = event.getX() - lastTouchX;
                    float dy = event.getY() - lastTouchY;

                    int intZoom = (int) Math.floor(zoom);
                    double scale = Math.pow(2.0, zoom - intZoom);
                    double totalWorldSize = (1 << intZoom) * TILE_SIZE * scale;

                    centerLng -= (dx / totalWorldSize) * 360.0;
                    // Latitude mercator delta
                    double radCenter = Math.toRadians(centerLat);
                    double y = latToTileY(centerLat, intZoom) * scale - (dy / TILE_SIZE);
                    double n = Math.PI - 2.0 * Math.PI * (y / scale) / (1 << intZoom);
                    centerLat = Math.toDegrees(Math.atan(Math.sinh(n)));

                    lastTouchX = event.getX();
                    lastTouchY = event.getY();
                    invalidate();
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                isDragging = false;
                break;
        }
        return true;
    }

    @Override
    public boolean onScale(ScaleGestureDetector detector) {
        float factor = detector.getScaleFactor();
        zoom += (factor - 1.0f) * 1.5f;
        zoom = Math.max(3.0f, Math.min(19.0f, zoom));
        invalidate();
        return true;
    }

    @Override
    public boolean onScaleBegin(ScaleGestureDetector detector) {
        return true;
    }

    @Override
    public void onScaleEnd(ScaleGestureDetector detector) {}
}
