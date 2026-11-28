package org.cityfix.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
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

    public interface OnMapClickListener {
        void onMapClick(double lat, double lng);
    }

    private final float density;

    private double centerLat = 28.6139;
    private double centerLng = 77.2090;
    private float zoom = 14.2f;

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

    // Drawing paints
    private final Paint tilePaint = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Paint gridPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint routeOuterPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint routeInnerPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint markerBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint markerBorderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint markerShadowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint labelBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint labelTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gpsPulsePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gpsCorePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint arrowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

    private static final int TILE_SIZE = 256;
    private final LruCache<String, Bitmap> tileCache;
    private final Set<String> pendingTiles = Collections.synchronizedSet(new HashSet<>());
    private final ExecutorService tileLoader = Executors.newFixedThreadPool(4);
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private File cacheDir;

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
        this.density = context.getResources().getDisplayMetrics().density;

        final int maxMemory = (int) (Runtime.getRuntime().maxMemory() / 1024);
        final int cacheSize = Math.max(4096, maxMemory / 8);
        tileCache = new LruCache<String, Bitmap>(cacheSize) {
            @Override
            protected int sizeOf(String key, Bitmap bitmap) {
                return bitmap.getByteCount() / 1024;
            }
        };

        try {
            File oldCartoCache = new File(context.getCacheDir(), "map_tiles_v2");
            if (oldCartoCache.exists()) {
                File[] files = oldCartoCache.listFiles();
                if (files != null) {
                    for (File f : files) f.delete();
                }
                oldCartoCache.delete();
            }
            cacheDir = new File(context.getCacheDir(), "map_tiles_osm_v3");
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

    private float dpF(float dpVal) {
        return dpVal * density;
    }

    private void initPaints() {
        gridPaint.setColor(0xffd8dde6);
        gridPaint.setStrokeWidth(dpF(1f));
        gridPaint.setStyle(Paint.Style.STROKE);

        routeOuterPaint.setColor(0x991e40af);
        routeOuterPaint.setStrokeWidth(dpF(9f));
        routeOuterPaint.setStyle(Paint.Style.STROKE);
        routeOuterPaint.setStrokeCap(Paint.Cap.ROUND);
        routeOuterPaint.setStrokeJoin(Paint.Join.ROUND);

        routeInnerPaint.setColor(0xff2563eb);
        routeInnerPaint.setStrokeWidth(dpF(5.5f));
        routeInnerPaint.setStyle(Paint.Style.STROKE);
        routeInnerPaint.setStrokeCap(Paint.Cap.ROUND);
        routeInnerPaint.setStrokeJoin(Paint.Join.ROUND);

        markerBgPaint.setStyle(Paint.Style.FILL);
        markerBorderPaint.setStyle(Paint.Style.STROKE);
        markerBorderPaint.setStrokeWidth(dpF(2.2f));
        markerShadowPaint.setColor(0x44000000);
        markerShadowPaint.setStyle(Paint.Style.FILL);

        textPaint.setColor(Color.WHITE);
        textPaint.setTextSize(dpF(14f));
        textPaint.setTextAlign(Paint.Align.CENTER);

        labelBgPaint.setColor(0xe60f172a);
        labelBgPaint.setStyle(Paint.Style.FILL);

        labelTextPaint.setColor(Color.WHITE);
        labelTextPaint.setTextSize(dpF(9.5f));
        labelTextPaint.setTextAlign(Paint.Align.CENTER);
        labelTextPaint.setFakeBoldText(true);

        gpsPulsePaint.setColor(0x402563eb);
        gpsPulsePaint.setStyle(Paint.Style.FILL);

        gpsCorePaint.setColor(0xff2563eb);
        gpsCorePaint.setStyle(Paint.Style.FILL);

        arrowPaint.setColor(Color.WHITE);
        arrowPaint.setStyle(Paint.Style.FILL_AND_STROKE);
        arrowPaint.setStrokeWidth(dpF(1.5f));
    }

    public void setMarkerClickListener(OnMarkerClickListener listener) {
        this.markerClickListener = listener;
    }

    public void setOnMapClickListener(OnMapClickListener listener) {
        this.mapClickListener = listener;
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

    public void zoomIn() {
        setZoom(this.zoom + 1.0f);
    }

    public void zoomOut() {
        setZoom(this.zoom - 1.0f);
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
        if (isNavigating) invalidate();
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
            this.zoom = 15.2f;
            invalidate();
        }
    }

    // --- Mercator Projections ---
    private double lngToTileX(double lng, int z) {
        return (lng + 180.0) / 360.0 * (1 << z);
    }

    private double latToTileY(double lat, int z) {
        double rad = Math.toRadians(lat);
        return (1.0 - Math.log(Math.tan(rad) + 1.0 / Math.cos(rad)) / Math.PI) / 2.0 * (1 << z);
    }

    private float getTileDisplayPx() {
        return TILE_SIZE * Math.max(1.2f, density * 0.55f);
    }

    private float latLngToScreenX(double lng, int width) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double tilePx = getTileDisplayPx() * scale;
        double cX = lngToTileX(centerLng, intZoom) * tilePx;
        double pX = lngToTileX(lng, intZoom) * tilePx;
        return (float) (width / 2.0 + (pX - cX));
    }

    private float latLngToScreenY(double lat, int height) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double tilePx = getTileDisplayPx() * scale;
        double cY = latToTileY(centerLat, intZoom) * tilePx;
        double pY = latToTileY(lat, intZoom) * tilePx;
        return (float) (height / 2.0 + (pY - cY));
    }

    private double screenToLng(float screenX, int width) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double tilePx = getTileDisplayPx() * scale;
        double cX = lngToTileX(centerLng, intZoom) * tilePx;
        double pX = cX + (screenX - width / 2.0);
        double tileX = pX / tilePx;
        return tileX / (1 << intZoom) * 360.0 - 180.0;
    }

    private double screenToLat(float screenY, int height) {
        int intZoom = (int) Math.floor(zoom);
        double scale = Math.pow(2.0, zoom - intZoom);
        double tilePx = getTileDisplayPx() * scale;
        double cY = latToTileY(centerLat, intZoom) * tilePx;
        double pY = cY + (screenY - height / 2.0);
        double tileY = pY / tilePx;
        double n = Math.PI - 2.0 * Math.PI * tileY / (1 << intZoom);
        return Math.toDegrees(Math.atan(Math.sinh(n)));
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);

        int width = getWidth();
        int height = getHeight();
        if (width <= 0 || height <= 0) return;

        // Clean bright Google-Maps-style cartographic land background (never pitch-black!)
        canvas.drawColor(0xffedeae2);

        drawTiles(canvas, width, height);
        drawRoute(canvas, width, height);

        if (hasStartPoint) {
            drawPin(canvas, latLngToScreenX(startLng, width), latLngToScreenY(startLat, height), 0xff059669);
        }
        if (hasDestination) {
            drawPin(canvas, latLngToScreenX(destLng, width), latLngToScreenY(destLat, height), 0xffdc2626);
        }

        drawAmenities(canvas, width, height);
        drawProblems(canvas, width, height);

        if (userLat != 0.0 && userLng != 0.0) {
            drawGpsBeacon(canvas, latLngToScreenX(userLng, width), latLngToScreenY(userLat, height));
        }

        long elapsed = System.currentTimeMillis() - pulseStartTime;
        if (elapsed > 1800) pulseStartTime = System.currentTimeMillis();
        postInvalidateDelayed(80);
    }

    private void drawTiles(Canvas canvas, int width, int height) {
        int intZoom = (int) Math.floor(zoom);
        intZoom = Math.max(0, Math.min(19, intZoom));
        double scale = Math.pow(2.0, zoom - intZoom);
        float scaledTileSize = (float) (getTileDisplayPx() * scale);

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
                RectF destRect = new RectF(left, top, left + scaledTileSize + 0.5f, top + scaledTileSize + 0.5f);

                String tileKey = intZoom + "_" + wrappedX + "_" + ty;
                Bitmap bmp = tileCache.get(tileKey);

                if (bmp != null) {
                    canvas.drawBitmap(bmp, null, destRect, tilePaint);
                } else {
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
                bmp = downloadTile(z, x, y);
                if (bmp != null) saveTileToDisk(key, bmp);
            }

            if (bmp != null) {
                tileCache.put(key, bmp);
                mainHandler.post(this::invalidate);
            }
            pendingTiles.remove(key);
        });
    }

    private Bitmap downloadTile(int z, int x, int y) {
        String urlStr = "https://tile.openstreetmap.org/" + z + "/" + x + "/" + y + ".png";
        try {
            URL url = new URL(urlStr);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("User-Agent", "CityFix-Android-Native/1.0 (+https://cityfix-civic.vercel.app)");
            conn.setRequestProperty("Accept", "image/png,image/*");
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            if (conn.getResponseCode() == 200) {
                InputStream in = conn.getInputStream();
                Bitmap b = BitmapFactory.decodeStream(in);
                in.close();
                if (b != null) return b;
            }
        } catch (Exception ignored) {}
        return null;
    }

    private Bitmap loadTileFromDisk(String key) {
        if (cacheDir == null) return null;
        try {
            File f = new File(cacheDir, key + ".png");
            if (f.exists()) return BitmapFactory.decodeFile(f.getAbsolutePath());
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

        if (isNavigating) {
            routeOuterPaint.setColor(0x99065f46);
            routeInnerPaint.setColor(0xff10b981);
        } else {
            routeOuterPaint.setColor(0x991e40af);
            routeInnerPaint.setColor(0xff2563eb);
        }

        canvas.drawPath(path, routeOuterPaint);
        canvas.drawPath(path, routeInnerPaint);
    }

    private void drawPin(Canvas canvas, float x, float y, int color) {
        Paint pinPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        pinPaint.setStyle(Paint.Style.FILL);
        pinPaint.setColor(color);

        canvas.drawCircle(x, y + dpF(2), dpF(8), markerShadowPaint);
        float cy = y - dpF(16);
        float r = dpF(11);
        canvas.drawCircle(x, cy, r, pinPaint);

        Path tail = new Path();
        tail.moveTo(x - dpF(8.5f), cy + dpF(5));
        tail.lineTo(x + dpF(8.5f), cy + dpF(5));
        tail.lineTo(x, y);
        tail.close();
        canvas.drawPath(tail, pinPaint);

        pinPaint.setColor(Color.WHITE);
        canvas.drawCircle(x, cy, dpF(4.2f), pinPaint);
    }

    private void drawProblems(Canvas canvas, int width, int height) {
        if (problems == null) return;
        float r = dpF(16);
        float pad = dpF(40);
        for (CivicProblem p : problems) {
            float px = latLngToScreenX(p.longitude, width);
            float py = latLngToScreenY(p.latitude, height);
            if (px < -pad || px > width + pad || py < -pad || py > height + pad) continue;

            canvas.drawCircle(px, py + dpF(2), r, markerShadowPaint);
            markerBgPaint.setColor(0xff0f172a);
            canvas.drawCircle(px, py, r, markerBgPaint);

            markerBorderPaint.setColor(p.getSeverityColor());
            canvas.drawCircle(px, py, r, markerBorderPaint);

            textPaint.setTextSize(dpF(14));
            canvas.drawText(p.getCategoryEmoji(), px, py + dpF(5), textPaint);
        }
    }

    private void drawAmenities(Canvas canvas, int width, int height) {
        if (amenities == null) return;
        float r = dpF(14);
        float pad = dpF(40);
        for (CivicAmenity a : amenities) {
            float px = latLngToScreenX(a.longitude, width);
            float py = latLngToScreenY(a.latitude, height);
            if (px < -pad || px > width + pad || py < -pad || py > height + pad) continue;

            canvas.drawCircle(px, py + dpF(2), r, markerShadowPaint);
            markerBgPaint.setColor(a.getBadgeColor());
            canvas.drawCircle(px, py, r, markerBgPaint);

            markerBorderPaint.setColor(Color.WHITE);
            canvas.drawCircle(px, py, r, markerBorderPaint);

            textPaint.setTextSize(dpF(12.5f));
            canvas.drawText(a.icon, px, py + dpF(4.5f), textPaint);
        }
    }

    private void drawGpsBeacon(Canvas canvas, float x, float y) {
        long elapsed = System.currentTimeMillis() - pulseStartTime;
        float progress = (elapsed % 1800) / 1800.0f;
        float pulseRadius = dpF(12) + progress * dpF(24);
        int alpha = (int) (110 * (1.0f - progress));

        gpsPulsePaint.setColor(0x002563eb | (alpha << 24));
        canvas.drawCircle(x, y, pulseRadius, gpsPulsePaint);

        if (isNavigating) {
            canvas.save();
            canvas.rotate(compassHeading, x, y);

            Paint puckBg = new Paint(Paint.ANTI_ALIAS_FLAG);
            puckBg.setColor(0xff059669);
            canvas.drawCircle(x, y, dpF(14), puckBg);

            Paint puckBorder = new Paint(Paint.ANTI_ALIAS_FLAG);
            puckBorder.setColor(Color.WHITE);
            puckBorder.setStyle(Paint.Style.STROKE);
            puckBorder.setStrokeWidth(dpF(2.5f));
            canvas.drawCircle(x, y, dpF(14), puckBorder);

            Path arrow = new Path();
            arrow.moveTo(x, y - dpF(8.5f));
            arrow.lineTo(x + dpF(5.5f), y + dpF(6));
            arrow.lineTo(x, y + dpF(3));
            arrow.lineTo(x - dpF(5.5f), y + dpF(6));
            arrow.close();
            canvas.drawPath(arrow, arrowPaint);
            canvas.restore();
        } else {
            Paint coreBorder = new Paint(Paint.ANTI_ALIAS_FLAG);
            coreBorder.setColor(Color.WHITE);
            canvas.drawCircle(x, y, dpF(10), coreBorder);

            gpsCorePaint.setColor(0xff2563eb);
            canvas.drawCircle(x, y, dpF(7.2f), gpsCorePaint);
        }
    }

    private void handleTap(float touchX, float touchY) {
        int width = getWidth();
        int height = getHeight();
        float hitRadius = dpF(28);

        if (problems != null) {
            for (CivicProblem p : problems) {
                float px = latLngToScreenX(p.longitude, width);
                float py = latLngToScreenY(p.latitude, height);
                if (Math.hypot(touchX - px, touchY - py) <= hitRadius) {
                    if (markerClickListener != null) markerClickListener.onProblemClick(p);
                    return;
                }
            }
        }

        if (amenities != null) {
            for (CivicAmenity a : amenities) {
                float px = latLngToScreenX(a.longitude, width);
                float py = latLngToScreenY(a.latitude, height);
                if (Math.hypot(touchX - px, touchY - py) <= hitRadius) {
                    if (markerClickListener != null) markerClickListener.onAmenityClick(a);
                    return;
                }
            }
        }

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
                    double tilePx = getTileDisplayPx() * scale;
                    double totalWorldSize = (1 << intZoom) * tilePx;

                    centerLng -= (dx / totalWorldSize) * 360.0;
                    double y = latToTileY(centerLat, intZoom) * tilePx - dy;
                    double tileY = y / tilePx;
                    double n = Math.PI - 2.0 * Math.PI * tileY / (1 << intZoom);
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
