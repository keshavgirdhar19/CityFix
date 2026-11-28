package org.cityfix.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity implements LocationListener, SensorEventListener, TextToSpeech.OnInitListener {

    private static final int PERM_REQUEST_CODE = 2001;

    // Shared Server API Client (Problems DB + Separate Auth DB)
    private ServerApiClient serverClient;

    // Root Containers & 4 Clean Material Tabs
    private FrameLayout contentContainer;
    private FrameLayout mapTabContainer;
    private ScrollView reportTabContainer;
    private ScrollView listTabContainer;
    private ScrollView accountTabContainer;
    private LinearLayout bottomNavBar;

    // Native Map View
    private NativeMapView mapView;
    private TextView serverBadgeView;
    private TextView gpsBadgeView;

    // Real-Time Turn-by-Turn Navigation HUD
    private LinearLayout navTopManeuverCard;
    private TextView navManeuverIcon;
    private TextView navManeuverDist;
    private TextView navInstructionText;
    private TextView navNextStepPreview;
    private Button navMuteBtn;
    private Button navStepsListBtn;

    private LinearLayout navBottomStatusBar;
    private TextView navEtaText;
    private TextView navRemainingKmText;
    private TextView navArrivalTimeText;
    private TextView navSpeedometerText;

    // Map Floating Search & Directions Panel
    private LinearLayout searchPanel;
    private LinearLayout directionsExpandPanel;
    private Button toggleDirectionsBtn;
    private EditText originInput;
    private EditText searchInput;
    private LinearLayout directionsCard;
    private TextView routeEconomicsText;
    private Button startNavBtn;

    // Route & Reporting State
    private double startLat = 28.6139;
    private double startLng = 77.2090;
    private String startName = "Live GPS Location";
    private boolean isStartManual = false;
    private double destLat = 28.6129;
    private double destLng = 77.2295;
    private String destName = "Destination";
    private double selectedReportLat = 0.0;
    private double selectedReportLng = 0.0;
    private TextView reportCoordLabel;

    // Hardware Engines
    private LocationManager locationManager;
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Vibrator vibrator;
    private TextToSpeech tts;
    private boolean ttsReady = false;

    // Navigation State
    private boolean isNavigating = false;
    private boolean isVoiceMuted = false;
    private List<NavigationStep> currentSteps = new ArrayList<>();
    private int currentStepIndex = 0;
    private double navRemainingKm = 0.0;
    private int navRemainingMinutes = 0;
    private float currentSpeedKmh = 0.0f;
    private float compassHeading = 0.0f;

    // Current User Coordinates & Emergency Query Anchor
    private double currentLat = 28.6139;
    private double currentLng = 77.2090;
    private double lastEmergencyLat = 0.0;
    private double lastEmergencyLng = 0.0;
    private boolean hasGpsLock = false;

    // Active Tab (0: Map, 1: Report, 2: Issues & Emergency, 3: Sign Up / Account)
    private int currentTab = 0;

    // Persisted Data Lists (ZERO demo problems!)
    private List<CivicProblem> problems = new ArrayList<>();
    private List<CivicAmenity> emergencyServices = new ArrayList<>();

    // Citizen User Session State (Optional - stored in separate Server Auth DB)
    private ServerApiClient.CitizenProfile activeUser = null;

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private Button makeButton(String text, int bgColor, int textColor, int cornerDp, float textSp) {
        Button btn = new Button(this);
        btn.setText(text);
        btn.setTextColor(textColor);
        btn.setTextSize(textSp);
        btn.setTypeface(null, Typeface.BOLD);
        btn.setAllCaps(false);
        btn.setMinHeight(0);
        btn.setMinimumHeight(0);
        btn.setMinWidth(0);
        btn.setMinimumWidth(0);
        btn.setIncludeFontPadding(true);
        btn.setPadding(dp(12), dp(8), dp(12), dp(8));
        btn.setGravity(Gravity.CENTER);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(bgColor);
        bg.setCornerRadius(dp(cornerDp));
        btn.setBackground(bg);
        return btn;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        serverClient = new ServerApiClient(this);
        problems = new ArrayList<>(); // Loaded from Shared Server Problems DB

        initHardwareEngines();

        // Root Material Container (Respects system bars cleanly)
        LinearLayout rootLayout = new LinearLayout(this);
        rootLayout.setOrientation(LinearLayout.VERTICAL);
        rootLayout.setBackgroundColor(0xfff1f5f9);
        rootLayout.setFitsSystemWindows(true);

        // 1. Clean Top Header Bar
        rootLayout.addView(buildHeaderView(), new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(56)));

        // 2. Central Viewport Container
        contentContainer = new FrameLayout(this);
        LinearLayout.LayoutParams contentParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1.0f);
        contentContainer.setLayoutParams(contentParams);

        mapTabContainer = buildMapTab();
        reportTabContainer = buildReportTab();
        listTabContainer = buildListTab();
        accountTabContainer = buildAccountTab();

        contentContainer.addView(mapTabContainer, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        contentContainer.addView(reportTabContainer, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        contentContainer.addView(listTabContainer, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        contentContainer.addView(accountTabContainer, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        rootLayout.addView(contentContainer);

        // 3. Hairline Divider + Material Bottom Navigation Bar
        View divider = new View(this);
        divider.setBackgroundColor(0xffcbd5e1);
        rootLayout.addView(divider, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));

        bottomNavBar = buildBottomNavBar();
        rootLayout.addView(bottomNavBar, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        setContentView(rootLayout);
        switchTab(0);
        checkLocationPermissions();
        serverClient.locateApprox(new ServerApiClient.LocateCallback() {
            @Override
            public void onLocated(double lat, double lng, String label) {
                runOnUiThread(() -> {
                    if (hasGpsLock) return;
                    currentLat = lat;
                    currentLng = lng;
                    if (!isStartManual) {
                        startLat = lat;
                        startLng = lng;
                        startName = label;
                        if (originInput != null) originInput.setText(startName);
                    }
                    if (mapView != null) {
                        mapView.setUserLocation(currentLat, currentLng);
                        mapView.setCenter(currentLat, currentLng);
                    }
                    refreshNearbyEmergencyServices(currentLat, currentLng, false, null);
                });
            }

            @Override
            public void onUnavailable() {
                runOnUiThread(() -> {
                    if (!hasGpsLock && emergencyServices.isEmpty()) {
                        refreshNearbyEmergencyServices(currentLat, currentLng, false, null);
                    }
                });
            }
        });
        syncProblemsFromServer();
    }

    private void initHardwareEngines() {
        try {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager != null) {
                rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
            }
            tts = new TextToSpeech(this, this);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    // --- 1. TOP APP HEADER ---
    private View buildHeaderView() {
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setPadding(dp(16), dp(8), dp(16), dp(8));
        header.setBackgroundColor(0xff0f172a);
        header.setGravity(Gravity.CENTER_VERTICAL);

        TextView logo = new TextView(this);
        logo.setText("🛡️ ");
        logo.setTextSize(19);
        header.addView(logo);

        TextView title = new TextView(this);
        title.setText("CityFix");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        header.addView(title, titleLp);

        serverBadgeView = new TextView(this);
        serverBadgeView.setText("☁️ Server");
        serverBadgeView.setTextColor(0xff94a3b8);
        serverBadgeView.setTextSize(11);
        serverBadgeView.setTypeface(null, Typeface.BOLD);
        serverBadgeView.setPadding(dp(8), dp(5), dp(8), dp(5));
        GradientDrawable srvBg = new GradientDrawable();
        srvBg.setColor(0x33475569);
        srvBg.setCornerRadius(dp(16));
        serverBadgeView.setBackground(srvBg);
        serverBadgeView.setOnClickListener(v -> showServerConfigDialog());
        LinearLayout.LayoutParams srvLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        srvLp.setMargins(0, 0, dp(6), 0);
        header.addView(serverBadgeView, srvLp);

        gpsBadgeView = new TextView(this);
        gpsBadgeView.setText("● GPS Ready");
        gpsBadgeView.setTextColor(0xff38bdf8);
        gpsBadgeView.setTextSize(11);
        gpsBadgeView.setTypeface(null, Typeface.BOLD);
        gpsBadgeView.setPadding(dp(10), dp(5), dp(10), dp(5));
        GradientDrawable pillBg = new GradientDrawable();
        pillBg.setColor(0x330284c7);
        pillBg.setCornerRadius(dp(16));
        gpsBadgeView.setBackground(pillBg);
        header.addView(gpsBadgeView);

        return header;
    }

    // --- 2. TAB 0: NATIVE MAP, SEARCH, EMERGENCY REDIRECT & NAVIGATION ---
    private FrameLayout buildMapTab() {
        FrameLayout container = new FrameLayout(this);

        mapView = new NativeMapView(this);
        mapView.setCenter(currentLat, currentLng);
        mapView.setProblems(problems);
        mapView.setAmenities(emergencyServices);
        mapView.setMarkerClickListener(new NativeMapView.OnMarkerClickListener() {
            @Override
            public void onProblemClick(CivicProblem problem) {
                showProblemDetailSheet(problem);
            }

            @Override
            public void onAmenityClick(CivicAmenity amenity) {
                showAmenityDetailSheet(amenity);
            }
        });
        mapView.setOnMapClickListener(this::showMapTapDialog);
        container.addView(mapView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Navigation HUD (Top Maneuver Card)
        navTopManeuverCard = buildNavTopBanner();
        navTopManeuverCard.setVisibility(View.GONE);
        FrameLayout.LayoutParams topCardLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        topCardLp.gravity = Gravity.TOP;
        topCardLp.setMargins(dp(12), dp(12), dp(12), 0);
        container.addView(navTopManeuverCard, topCardLp);

        // Navigation HUD (Bottom ETA Card)
        navBottomStatusBar = buildNavBottomBar();
        navBottomStatusBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams bottomBarLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bottomBarLp.gravity = Gravity.BOTTOM;
        bottomBarLp.setMargins(dp(12), 0, dp(12), dp(12));
        container.addView(navBottomStatusBar, bottomBarLp);

        // Floating Search & Emergency Overlay
        searchPanel = buildSearchPanel();
        FrameLayout.LayoutParams searchLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        searchLp.gravity = Gravity.TOP;
        searchLp.setMargins(dp(12), dp(12), dp(12), 0);
        container.addView(searchPanel, searchLp);

        // Bottom-Right Floating Map Controls (Zoom +, -, GPS 🎯, Report 🚨)
        LinearLayout fabCol = new LinearLayout(this);
        fabCol.setOrientation(LinearLayout.VERTICAL);
        fabCol.setGravity(Gravity.END);

        Button zoomInBtn = makeFloatingFab("+", 0xffffffff, 0xff0f172a);
        zoomInBtn.setOnClickListener(v -> { if (mapView != null) mapView.zoomIn(); });
        fabCol.addView(zoomInBtn, makeFabLp());

        Button zoomOutBtn = makeFloatingFab("−", 0xffffffff, 0xff0f172a);
        zoomOutBtn.setOnClickListener(v -> { if (mapView != null) mapView.zoomOut(); });
        fabCol.addView(zoomOutBtn, makeFabLp());

        Button recenterBtn = makeFloatingFab("🎯", 0xff2563eb, Color.WHITE);
        recenterBtn.setOnClickListener(v -> {
            if (mapView != null) mapView.centerOnUser();
            Toast.makeText(this, "Centered on Current Location", Toast.LENGTH_SHORT).show();
        });
        fabCol.addView(recenterBtn, makeFabLp());

        Button quickReportBtn = makeButton("🚨 Pin Problem", 0xffe11d48, Color.WHITE, 24, 12);
        quickReportBtn.setPadding(dp(14), dp(10), dp(14), dp(10));
        quickReportBtn.setElevation(dp(4));
        quickReportBtn.setOnClickListener(v -> {
            selectedReportLat = currentLat;
            selectedReportLng = currentLng;
            if (reportCoordLabel != null) {
                reportCoordLabel.setText(String.format(Locale.US, "📍 Coordinates: %.5f, %.5f", currentLat, currentLng));
            }
            switchTab(1);
        });
        LinearLayout.LayoutParams qrLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        qrLp.setMargins(0, dp(4), 0, 0);
        fabCol.addView(quickReportBtn, qrLp);

        FrameLayout.LayoutParams fabColLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        fabColLp.gravity = Gravity.BOTTOM | Gravity.END;
        fabColLp.setMargins(0, 0, dp(12), dp(14));
        container.addView(fabCol, fabColLp);

        return container;
    }

    private Button makeFloatingFab(String label, int bgColor, int txtColor) {
        Button b = makeButton(label, bgColor, txtColor, 22, 16);
        b.setPadding(0, 0, 0, 0);
        b.setElevation(dp(4));
        return b;
    }

    private LinearLayout.LayoutParams makeFabLp() {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(44), dp(44));
        lp.setMargins(0, 0, 0, dp(8));
        return lp;
    }

    private LinearLayout buildNavTopBanner() {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setPadding(dp(14), dp(12), dp(14), dp(12));
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setElevation(dp(6));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xff065f46);
        bg.setCornerRadius(dp(16));
        card.setBackground(bg);

        FrameLayout iconBox = new FrameLayout(this);
        GradientDrawable ibBg = new GradientDrawable();
        ibBg.setColor(Color.WHITE);
        ibBg.setCornerRadius(dp(12));
        iconBox.setBackground(ibBg);
        navManeuverIcon = new TextView(this);
        navManeuverIcon.setText("⬆️");
        navManeuverIcon.setTextSize(22);
        navManeuverIcon.setGravity(Gravity.CENTER);
        iconBox.addView(navManeuverIcon, new FrameLayout.LayoutParams(dp(46), dp(46), Gravity.CENTER));
        card.addView(iconBox);

        LinearLayout textCol = new LinearLayout(this);
        textCol.setOrientation(LinearLayout.VERTICAL);
        textCol.setPadding(dp(12), 0, dp(8), 0);
        textCol.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));

        navManeuverDist = new TextView(this);
        navManeuverDist.setText("In 150 m");
        navManeuverDist.setTextColor(Color.WHITE);
        navManeuverDist.setTextSize(18);
        navManeuverDist.setTypeface(null, Typeface.BOLD);
        textCol.addView(navManeuverDist);

        navInstructionText = new TextView(this);
        navInstructionText.setText("Continue on route");
        navInstructionText.setTextColor(0xffd1fae5);
        navInstructionText.setTextSize(13);
        navInstructionText.setTypeface(null, Typeface.BOLD);
        textCol.addView(navInstructionText);

        navNextStepPreview = new TextView(this);
        navNextStepPreview.setText("");
        navNextStepPreview.setTextColor(0xffa7f3d0);
        navNextStepPreview.setTextSize(11);
        textCol.addView(navNextStepPreview);

        card.addView(textCol);

        LinearLayout btnCol = new LinearLayout(this);
        btnCol.setOrientation(LinearLayout.VERTICAL);

        navMuteBtn = makeButton("🔊", 0x33ffffff, Color.WHITE, 10, 14);
        navMuteBtn.setOnClickListener(v -> {
            isVoiceMuted = !isVoiceMuted;
            navMuteBtn.setText(isVoiceMuted ? "🔇" : "🔊");
        });
        LinearLayout.LayoutParams mbLp = new LinearLayout.LayoutParams(dp(40), dp(36));
        mbLp.setMargins(0, 0, 0, dp(6));
        btnCol.addView(navMuteBtn, mbLp);

        navStepsListBtn = makeButton("📋", 0x33ffffff, Color.WHITE, 10, 14);
        navStepsListBtn.setOnClickListener(v -> showStepsModal());
        btnCol.addView(navStepsListBtn, new LinearLayout.LayoutParams(dp(40), dp(36)));

        card.addView(btnCol);
        return card;
    }

    private LinearLayout buildNavBottomBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(dp(16), dp(12), dp(16), dp(12));
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setElevation(dp(6));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xff0f172a);
        bg.setCornerRadius(dp(16));
        bar.setBackground(bg);

        LinearLayout infoCol = new LinearLayout(this);
        infoCol.setOrientation(LinearLayout.VERTICAL);
        infoCol.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));

        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        navEtaText = new TextView(this);
        navEtaText.setText("10 min");
        navEtaText.setTextColor(0xff34d399);
        navEtaText.setTextSize(20);
        navEtaText.setTypeface(null, Typeface.BOLD);
        row1.addView(navEtaText);

        navRemainingKmText = new TextView(this);
        navRemainingKmText.setText("  (3.5 km)");
        navRemainingKmText.setTextColor(0xffcbd5e1);
        navRemainingKmText.setTextSize(13);
        row1.addView(navRemainingKmText);
        infoCol.addView(row1);

        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        row2.setPadding(0, dp(4), 0, 0);

        navArrivalTimeText = new TextView(this);
        navArrivalTimeText.setText("ETA: --:-- • ");
        navArrivalTimeText.setTextColor(0xff94a3b8);
        navArrivalTimeText.setTextSize(11);
        row2.addView(navArrivalTimeText);

        navSpeedometerText = new TextView(this);
        navSpeedometerText.setText("0 km/h");
        navSpeedometerText.setTextColor(0xff38bdf8);
        navSpeedometerText.setTextSize(11);
        navSpeedometerText.setTypeface(null, Typeface.BOLD);
        row2.addView(navSpeedometerText);
        infoCol.addView(row2);

        bar.addView(infoCol);

        Button exitBtn = makeButton("Exit", 0xffef4444, Color.WHITE, 10, 13);
        exitBtn.setPadding(dp(16), dp(10), dp(16), dp(10));
        exitBtn.setOnClickListener(v -> stopNavigation());
        bar.addView(exitBtn);

        return bar;
    }

    private LinearLayout buildSearchPanel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);

        // Main Elevated White Search Card
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(12), dp(10), dp(12), dp(10));
        box.setElevation(dp(6));

        GradientDrawable bBg = new GradientDrawable();
        bBg.setColor(0xfaffffff);
        bBg.setCornerRadius(dp(16));
        bBg.setStroke(dp(1), 0xffcbd5e1);
        box.setBackground(bBg);

        // Primary Search Row (Destination + Route button + Directions toggle)
        LinearLayout searchRow = new LinearLayout(this);
        searchRow.setOrientation(LinearLayout.HORIZONTAL);
        searchRow.setGravity(Gravity.CENTER_VERTICAL);

        searchInput = new EditText(this);
        searchInput.setHint("Search any place worldwide...");
        searchInput.setHintTextColor(0xff64748b);
        searchInput.setTextColor(0xff0f172a);
        searchInput.setTextSize(13);
        searchInput.setSingleLine(true);
        GradientDrawable inputBg = new GradientDrawable();
        inputBg.setColor(0xfff1f5f9);
        inputBg.setCornerRadius(dp(10));
        searchInput.setBackground(inputBg);
        searchInput.setPadding(dp(10), dp(9), dp(10), dp(9));
        LinearLayout.LayoutParams siLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        siLp.setMargins(0, 0, dp(6), 0);
        searchRow.addView(searchInput, siLp);

        Button routeBtn = makeButton("Route", 0xff2563eb, Color.WHITE, 10, 12);
        routeBtn.setOnClickListener(v -> calculateAndShowRoute());
        LinearLayout.LayoutParams rbLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rbLp.setMargins(0, 0, dp(6), 0);
        searchRow.addView(routeBtn, rbLp);

        toggleDirectionsBtn = makeButton("⇅", 0xffe2e8f0, 0xff0f172a, 10, 13);
        toggleDirectionsBtn.setOnClickListener(v -> {
            boolean show = directionsExpandPanel.getVisibility() != View.VISIBLE;
            directionsExpandPanel.setVisibility(show ? View.VISIBLE : View.GONE);
        });
        searchRow.addView(toggleDirectionsBtn, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        box.addView(searchRow);

        // Expandable Origin Row (Hidden by default so map stays uncluttered!)
        directionsExpandPanel = new LinearLayout(this);
        directionsExpandPanel.setOrientation(LinearLayout.HORIZONTAL);
        directionsExpandPanel.setGravity(Gravity.CENTER_VERTICAL);
        directionsExpandPanel.setVisibility(View.GONE);
        LinearLayout.LayoutParams depLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        depLp.setMargins(0, dp(8), 0, 0);
        directionsExpandPanel.setLayoutParams(depLp);

        originInput = new EditText(this);
        originInput.setText(startName);
        originInput.setHint("Starting point...");
        originInput.setHintTextColor(0xff64748b);
        originInput.setTextColor(0xff0f172a);
        originInput.setTextSize(12);
        originInput.setSingleLine(true);
        originInput.setBackground(inputBg);
        originInput.setPadding(dp(10), dp(8), dp(10), dp(8));
        LinearLayout.LayoutParams oiLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        oiLp.setMargins(0, 0, dp(6), 0);
        directionsExpandPanel.addView(originInput, oiLp);

        Button gpsResetBtn = makeButton("Use GPS", 0xff059669, Color.WHITE, 10, 11);
        gpsResetBtn.setOnClickListener(v -> {
            isStartManual = false;
            startLat = currentLat;
            startLng = currentLng;
            startName = "Live GPS Location";
            originInput.setText(startName);
            Toast.makeText(this, "Origin reset to Live GPS", Toast.LENGTH_SHORT).show();
        });
        directionsExpandPanel.addView(gpsResetBtn);

        box.addView(directionsExpandPanel);

        // Emergency Services 1-Tap Quick Redirect Strip
        LinearLayout emgRow = new LinearLayout(this);
        emgRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams erLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        erLp.setMargins(0, dp(8), 0, 0);
        emgRow.setLayoutParams(erLp);

        Button bHosp = makeButton("🏥 Hospital", 0xfffee2e2, 0xffb91c1c, 8, 11);
        bHosp.setPadding(dp(4), dp(7), dp(4), dp(7));
        bHosp.setOnClickListener(v -> redirectToNearestEmergency("hospital"));

        Button bPol = makeButton("🚓 Police", 0xffdbeafe, 0xff1d4ed8, 8, 11);
        bPol.setPadding(dp(4), dp(7), dp(4), dp(7));
        bPol.setOnClickListener(v -> redirectToNearestEmergency("police_station"));

        Button bFire = makeButton("🚒 Fire", 0xffffedd5, 0xffc2410c, 8, 11);
        bFire.setPadding(dp(4), dp(7), dp(4), dp(7));
        bFire.setOnClickListener(v -> redirectToNearestEmergency("fire_station"));

        Button bAllEmg = makeButton("🆘 All Near", 0xfff1f5f9, 0xff0f172a, 8, 11);
        bAllEmg.setPadding(dp(4), dp(7), dp(4), dp(7));
        bAllEmg.setOnClickListener(v -> showAllEmergencyDialog());

        LinearLayout.LayoutParams chipLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        chipLp.setMargins(dp(2), 0, dp(2), 0);
        emgRow.addView(bHosp, chipLp);
        emgRow.addView(bPol, chipLp);
        emgRow.addView(bFire, chipLp);
        emgRow.addView(bAllEmg, chipLp);

        box.addView(emgRow);
        panel.addView(box);

        // Route Summary Card (Shown cleanly when route is computed)
        directionsCard = new LinearLayout(this);
        directionsCard.setOrientation(LinearLayout.VERTICAL);
        directionsCard.setPadding(dp(14), dp(12), dp(14), dp(12));
        directionsCard.setVisibility(View.GONE);
        directionsCard.setElevation(dp(6));
        GradientDrawable dcBg = new GradientDrawable();
        dcBg.setColor(0xf80f172a);
        dcBg.setCornerRadius(dp(14));
        dcBg.setStroke(dp(1), 0xff3b82f6);
        directionsCard.setBackground(dcBg);

        LinearLayout.LayoutParams dcLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        dcLp.setMargins(0, dp(8), 0, 0);
        directionsCard.setLayoutParams(dcLp);

        routeEconomicsText = new TextView(this);
        routeEconomicsText.setTextColor(Color.WHITE);
        routeEconomicsText.setTextSize(12);
        routeEconomicsText.setLineSpacing(dp(3), 1.0f);
        directionsCard.addView(routeEconomicsText);

        LinearLayout routeBtnRow = new LinearLayout(this);
        routeBtnRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams rbrLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rbrLp.setMargins(0, dp(10), 0, 0);

        startNavBtn = makeButton("🚀 Start Navigation", 0xff059669, Color.WHITE, 10, 12);
        startNavBtn.setOnClickListener(v -> startNavigation());
        LinearLayout.LayoutParams snLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        snLp.setMargins(0, 0, dp(8), 0);
        routeBtnRow.addView(startNavBtn, snLp);

        Button dismissRouteBtn = makeButton("Close", 0xff334155, Color.WHITE, 10, 12);
        dismissRouteBtn.setOnClickListener(v -> directionsCard.setVisibility(View.GONE));
        routeBtnRow.addView(dismissRouteBtn);

        directionsCard.addView(routeBtnRow, rbrLp);
        panel.addView(directionsCard);

        return panel;
    }

    private void refreshNearbyEmergencyServices(double lat, double lng, final boolean openListOnReady, final String redirectType) {
        lastEmergencyLat = lat;
        lastEmergencyLng = lng;
        EmergencyEngine.fetchNearby(lat, lng, list -> runOnUiThread(() -> {
            emergencyServices = list;
            if (mapView != null) {
                mapView.setAmenities(emergencyServices);
            }
            if (currentTab == 2) {
                refreshListTab();
            }
            if (redirectType != null) {
                performEmergencyRedirect(redirectType);
            } else if (openListOnReady) {
                showAllEmergencyDialog();
            }
        }));
    }

    private void redirectToNearestEmergency(String type) {
        Toast.makeText(this, "Finding nearest emergency service...", Toast.LENGTH_SHORT).show();
        double staleKm = (lastEmergencyLat == 0.0 && lastEmergencyLng == 0.0)
                ? 999.0
                : EmergencyEngine.haversineKm(lastEmergencyLat, lastEmergencyLng, currentLat, currentLng);
        if (emergencyServices.isEmpty() || staleKm > 1.0) {
            refreshNearbyEmergencyServices(currentLat, currentLng, false, type);
            return;
        }
        performEmergencyRedirect(type);
    }

    private void performEmergencyRedirect(String type) {
        CivicAmenity best = null;
        double bestDist = Double.MAX_VALUE;
        for (CivicAmenity a : emergencyServices) {
            if (type == null || type.equalsIgnoreCase(a.type)) {
                double d = EmergencyEngine.haversineKm(currentLat, currentLng, a.latitude, a.longitude);
                if (d < bestDist) {
                    bestDist = d;
                    best = a;
                }
            }
        }
        if (best == null && !emergencyServices.isEmpty()) {
            best = emergencyServices.get(0);
        }
        if (best == null) {
            Toast.makeText(this, "No emergency service found near your live location", Toast.LENGTH_SHORT).show();
            return;
        }
        destLat = best.latitude;
        destLng = best.longitude;
        destName = best.icon + " " + best.name;
        if (searchInput != null) searchInput.setText(best.name);
        fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
    }

    private void showAllEmergencyDialog() {
        double staleKm = (lastEmergencyLat == 0.0 && lastEmergencyLng == 0.0)
                ? 999.0
                : EmergencyEngine.haversineKm(lastEmergencyLat, lastEmergencyLng, currentLat, currentLng);
        if (emergencyServices.isEmpty() || staleKm > 1.0) {
            refreshNearbyEmergencyServices(currentLat, currentLng, true, null);
            return;
        }
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle("🆘 Nearest Emergency Services (" + emergencyServices.size() + ")");
        String[] items = new String[emergencyServices.size()];
        for (int i = 0; i < emergencyServices.size(); i++) {
            CivicAmenity a = emergencyServices.get(i);
            items[i] = a.icon + " " + a.name + "\n" + a.details;
        }
        builder.setItems(items, (d, which) -> {
            CivicAmenity chosen = emergencyServices.get(which);
            destLat = chosen.latitude;
            destLng = chosen.longitude;
            destName = chosen.icon + " " + chosen.name;
            if (searchInput != null) searchInput.setText(chosen.name);
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        builder.setNegativeButton("Close", null);
        builder.show();
    }

    private void showMapTapDialog(final double lat, final double lng) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(String.format(Locale.US, "📌 Location (%.4f, %.4f)", lat, lng));
        String[] options = {
            "🚨 Report & Pin Problem Here",
            "🏁 Set as Destination & Route",
            "📍 Set as Starting Point"
        };
        builder.setItems(options, (dialog, which) -> {
            if (which == 0) {
                selectedReportLat = lat;
                selectedReportLng = lng;
                if (reportCoordLabel != null) {
                    reportCoordLabel.setText(String.format(Locale.US, "📍 Selected Pin: %.5f, %.5f", lat, lng));
                }
                switchTab(1);
            } else if (which == 1) {
                destLat = lat;
                destLng = lng;
                destName = String.format(Locale.US, "Pinned Point (%.4f, %.4f)", lat, lng);
                if (searchInput != null) searchInput.setText(destName);
                fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
            } else if (which == 2) {
                startLat = lat;
                startLng = lng;
                isStartManual = true;
                startName = String.format(Locale.US, "Pinned Start (%.4f, %.4f)", lat, lng);
                if (originInput != null) originInput.setText(startName);
                if (mapView != null) mapView.setStartPoint(lat, lng);
            }
        });
        builder.setNegativeButton("Cancel", null);
        builder.show();
    }

    private void calculateAndShowRoute() {
        final String destQuery = searchInput.getText().toString().trim();
        if (destQuery.isEmpty()) {
            Toast.makeText(this, "Enter a place name or tap the map", Toast.LENGTH_SHORT).show();
            return;
        }

        Toast.makeText(this, "Searching \"" + destQuery + "\"...", Toast.LENGTH_SHORT).show();
        GeocodingEngine.search(destQuery, new GeocodingEngine.GeocodeCallback() {
            @Override
            public void onResults(final List<GeocodingEngine.GeocodeResult> results) {
                runOnUiThread(() -> {
                    if (results.size() == 1) {
                        GeocodingEngine.GeocodeResult top = results.get(0);
                        destLat = top.latitude;
                        destLng = top.longitude;
                        destName = top.name;
                        fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
                    } else {
                        AlertDialog.Builder builder = new AlertDialog.Builder(MainActivity.this);
                        builder.setTitle("Select Place (" + results.size() + ")");
                        String[] names = new String[results.size()];
                        for (int i = 0; i < results.size(); i++) {
                            names[i] = results.get(i).name + "\n" + results.get(i).address;
                        }
                        builder.setItems(names, (dialog, which) -> {
                            GeocodingEngine.GeocodeResult chosen = results.get(which);
                            destLat = chosen.latitude;
                            destLng = chosen.longitude;
                            destName = chosen.name;
                            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
                        });
                        builder.setNegativeButton("Cancel", null);
                        builder.show();
                    }
                });
            }

            @Override
            public void onError(final String error) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, error, Toast.LENGTH_SHORT).show());
            }
        });
    }

    private void fetchAndApplyRoute(final double sLat, final double sLng, final double dLat, final double dLng, final String dName) {
        if (mapView != null) {
            mapView.setStartPoint(sLat, sLng);
            mapView.setDestination(dLat, dLng);
            mapView.setCenter((sLat + dLat) / 2.0, (sLng + dLng) / 2.0);
            double distApprox = Math.hypot(dLat - sLat, dLng - sLng) * 111.0;
            float zoomLevel = distApprox > 500 ? 5.5f : distApprox > 50 ? 9.5f : distApprox > 10 ? 12.2f : 14.2f;
            mapView.setZoom(zoomLevel);
        }

        RoutingEngine.fetchRoute(sLat, sLng, dLat, dLng, new RoutingEngine.RouteCallback() {
            @Override
            public void onRouteReady(List<double[]> coordinates, List<NavigationStep> steps,
                                     double distanceKm, int durationMinutes, double fuelCostInr, int tollCostInr) {
                runOnUiThread(() -> {
                    currentSteps = steps;
                    navRemainingKm = distanceKm;
                    navRemainingMinutes = durationMinutes;

                    if (mapView != null) {
                        mapView.setRoute(coordinates);
                    }

                    String summary = String.format(Locale.US,
                            "🏁 %s\n📏 %.1f km  •  ⏱️ %d mins  •  ⛽ ₹%.0f fuel",
                            dName, distanceKm, durationMinutes, fuelCostInr);
                    routeEconomicsText.setText(summary);
                    directionsCard.setVisibility(View.VISIBLE);
                });
            }

            @Override
            public void onError(String message) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Route failed: " + message, Toast.LENGTH_SHORT).show());
            }
        });
    }

    private void startNavigation() {
        if (currentSteps.isEmpty()) return;
        isNavigating = true;
        currentStepIndex = 0;

        searchPanel.setVisibility(View.GONE);
        navTopManeuverCard.setVisibility(View.VISIBLE);
        navBottomStatusBar.setVisibility(View.VISIBLE);

        if (mapView != null) mapView.setIsNavigating(true);
        if (vibrator != null) vibrator.vibrate(150);

        updateNavigationHud();
        speakInstruction("Starting navigation to " + destName + ". " + currentSteps.get(0).instruction);
    }

    private void stopNavigation() {
        isNavigating = false;
        navTopManeuverCard.setVisibility(View.GONE);
        navBottomStatusBar.setVisibility(View.GONE);
        searchPanel.setVisibility(View.VISIBLE);
        if (mapView != null) {
            mapView.setIsNavigating(false);
            mapView.clearDestination();
        }
        if (tts != null && tts.isSpeaking()) tts.stop();
    }

    private void updateNavigationHud() {
        if (currentStepIndex >= currentSteps.size()) {
            navManeuverIcon.setText("🏁");
            navManeuverDist.setText("Arrived");
            navInstructionText.setText("You have reached " + destName);
            navNextStepPreview.setText("");
            speakInstruction("You have arrived at your destination.");
            return;
        }
        NavigationStep current = currentSteps.get(currentStepIndex);
        navManeuverIcon.setText(current.icon);
        navManeuverDist.setText("In " + Math.max(20, current.distanceMeters) + " m");
        navInstructionText.setText(current.instruction);
        if (currentStepIndex + 1 < currentSteps.size()) {
            NavigationStep next = currentSteps.get(currentStepIndex + 1);
            navNextStepPreview.setText("Then " + next.icon + " " + next.instruction);
        } else {
            navNextStepPreview.setText("Approaching destination 🏁");
        }
        navEtaText.setText(navRemainingMinutes + " min");
        navRemainingKmText.setText(" (" + navRemainingKm + " km)");
        long etaMillis = System.currentTimeMillis() + navRemainingMinutes * 60000L;
        navArrivalTimeText.setText("ETA: " + new SimpleDateFormat("hh:mm a", Locale.US).format(new Date(etaMillis)) + " • ");
        navSpeedometerText.setText(Math.round(currentSpeedKmh) + " km/h");
    }

    private void speakInstruction(String text) {
        if (isVoiceMuted || !ttsReady || tts == null) return;
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "cityfix_" + System.currentTimeMillis());
    }

    private void showStepsModal() {
        if (currentSteps.isEmpty()) return;
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle("🧭 Turn-by-Turn Steps");
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(16), dp(12), dp(16), dp(12));
        for (int i = 0; i < currentSteps.size(); i++) {
            NavigationStep s = currentSteps.get(i);
            TextView tv = new TextView(this);
            tv.setText(s.icon + "  " + s.instruction + " (" + s.distanceMeters + "m)");
            tv.setTextSize(13);
            tv.setTextColor(0xff0f172a);
            tv.setPadding(0, dp(6), 0, dp(6));
            col.addView(tv);
        }
        ScrollView sv = new ScrollView(this);
        sv.addView(col);
        builder.setView(sv);
        builder.setPositiveButton("Close", null);
        builder.show();
    }

    // --- 3. TAB 1: CITIZEN PROBLEM REPORTING FORM (SAVED TO SQLITE) ---
    private ScrollView buildReportTab() {
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(0xfff1f5f9);

        LinearLayout outer = new LinearLayout(this);
        outer.setOrientation(LinearLayout.VERTICAL);
        outer.setPadding(dp(16), dp(16), dp(16), dp(24));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        card.setElevation(dp(3));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.WHITE);
        cardBg.setCornerRadius(dp(16));
        cardBg.setStroke(dp(1), 0xffe2e8f0);
        card.setBackground(cardBg);

        TextView title = new TextView(this);
        title.setText("🚨 Report & Pin Problem");
        title.setTextColor(0xff0f172a);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        card.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("Pinned problems are saved persistently in the local database until manually removed.");
        subtitle.setTextColor(0xff64748b);
        subtitle.setTextSize(12);
        subtitle.setPadding(0, dp(4), 0, dp(14));
        card.addView(subtitle);

        reportCoordLabel = new TextView(this);
        double dispLat = selectedReportLat != 0.0 ? selectedReportLat : currentLat;
        double dispLng = selectedReportLng != 0.0 ? selectedReportLng : currentLng;
        reportCoordLabel.setText(String.format(Locale.US, "📍 Pin Location: %.5f, %.5f", dispLat, dispLng));
        reportCoordLabel.setTextColor(0xff0369a1);
        reportCoordLabel.setTextSize(12);
        reportCoordLabel.setTypeface(null, Typeface.BOLD);
        reportCoordLabel.setPadding(dp(10), dp(8), dp(10), dp(8));
        GradientDrawable coordBg = new GradientDrawable();
        coordBg.setColor(0xffe0f2fe);
        coordBg.setCornerRadius(dp(10));
        reportCoordLabel.setBackground(coordBg);
        card.addView(reportCoordLabel);

        TextView catLabel = makeFormLabel("Issue Category");
        card.addView(catLabel);

        final Spinner catSpinner = new Spinner(this);
        String[] cats = {
            "🕳️ Pothole / Road Damage",
            "🌊 Waterlogging / Drain Clog",
            "💡 Broken Streetlight",
            "⚠️ Open Manhole Hazard",
            "🗑️ Garbage Dump",
            "🚦 Traffic Signal Fault",
            "🌳 Fallen Tree / Blockade",
            "👮‍♂️ Police Assistance Needed",
            "📷 CCTV Needed / Broken",
            "🚨 Theft / Safety Hotspot"
        };
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, cats);
        catSpinner.setAdapter(adapter);
        GradientDrawable spBg = new GradientDrawable();
        spBg.setColor(0xfff8fafc);
        spBg.setCornerRadius(dp(10));
        spBg.setStroke(dp(1), 0xffcbd5e1);
        catSpinner.setBackground(spBg);
        catSpinner.setPadding(dp(8), dp(6), dp(8), dp(6));
        card.addView(catSpinner, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(46)));

        card.addView(makeFormLabel("Severity Level"));
        final RadioGroup sevGroup = new RadioGroup(this);
        sevGroup.setOrientation(LinearLayout.HORIZONTAL);
        RadioButton rbMed = new RadioButton(this);
        rbMed.setText("Medium");
        rbMed.setTextColor(0xff0f172a);
        RadioButton rbHigh = new RadioButton(this);
        rbHigh.setText("High");
        rbHigh.setTextColor(0xffc2410c);
        rbHigh.setChecked(true);
        RadioButton rbCrit = new RadioButton(this);
        rbCrit.setText("Critical");
        rbCrit.setTextColor(0xffdc2626);
        sevGroup.addView(rbMed);
        sevGroup.addView(rbHigh);
        sevGroup.addView(rbCrit);
        card.addView(sevGroup);

        card.addView(makeFormLabel("Problem Title *"));
        final EditText titleInput = makeFormInput("e.g. Deep pothole on Main Road");
        card.addView(titleInput);

        card.addView(makeFormLabel("Description"));
        final EditText descInput = makeFormInput("Optional details or landmark...");
        descInput.setMinLines(3);
        descInput.setGravity(Gravity.TOP | Gravity.START);
        card.addView(descInput);

        Button submitBtn = makeButton("🚨 Pin Problem to Map Database", 0xffe11d48, Color.WHITE, 12, 14);
        submitBtn.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        subLp.setMargins(0, dp(18), 0, 0);
        submitBtn.setOnClickListener(v -> {
            String titleStr = titleInput.getText().toString().trim();
            if (titleStr.isEmpty()) {
                Toast.makeText(this, "Please enter a problem title", Toast.LENGTH_SHORT).show();
                return;
            }
            String descStr = descInput.getText().toString().trim();
            int pos = catSpinner.getSelectedItemPosition();
            String[] keys = {"pothole", "waterlogging", "streetlight", "manhole", "garbage",
                             "traffic_light", "tree", "police", "cctv", "thief_hotspot"};
            String catKey = pos >= 0 && pos < keys.length ? keys[pos] : "pothole";
            String sev = rbCrit.isChecked() ? "critical" : rbHigh.isChecked() ? "high" : "medium";

            double repLat = selectedReportLat != 0.0 ? selectedReportLat : currentLat;
            double repLng = selectedReportLng != 0.0 ? selectedReportLng : currentLng;
            selectedReportLat = 0.0;
            selectedReportLng = 0.0;

            CivicProblem p = new CivicProblem(
                "cf_" + System.currentTimeMillis(),
                titleStr,
                descStr.isEmpty() ? "Citizen report pinned on map." : descStr,
                catKey, sev, "critical".equals(sev) ? 5 : 4,
                repLat, repLng, "submitted", System.currentTimeMillis(), 1
            );

            submitBtn.setEnabled(false);
            submitBtn.setText("⏳ Saving to Server DB...");
            final String reporter = activeUser != null ? activeUser.username : "Android Citizen";
            serverClient.createComplaint(p, reporter, new ServerApiClient.MutationCallback() {
                @Override
                public void onSuccess(String message) {
                    runOnUiThread(() -> {
                        submitBtn.setEnabled(true);
                        submitBtn.setText("📍 Pin Problem & Save Permanently");
                        titleInput.setText("");
                        descInput.setText("");
                        if (mapView != null) {
                            mapView.setCenter(repLat, repLng);
                        }
                        syncProblemsFromServer();
                        Toast.makeText(MainActivity.this, "✅ Pinned to Shared Server Database!", Toast.LENGTH_LONG).show();
                        switchTab(0);
                    });
                }

                @Override
                public void onError(String message) {
                    runOnUiThread(() -> {
                        submitBtn.setEnabled(true);
                        submitBtn.setText("📍 Pin Problem & Save Permanently");
                        Toast.makeText(MainActivity.this, "❌ " + message, Toast.LENGTH_LONG).show();
                    });
                }
            });
        });
        card.addView(submitBtn, subLp);

        outer.addView(card);
        sv.addView(outer);
        return sv;
    }

    private TextView makeFormLabel(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(0xff334155);
        tv.setTextSize(13);
        tv.setTypeface(null, Typeface.BOLD);
        tv.setPadding(0, dp(14), 0, dp(6));
        return tv;
    }

    private EditText makeFormInput(String hint) {
        EditText et = new EditText(this);
        et.setHint(hint);
        et.setHintTextColor(0xff94a3b8);
        et.setTextColor(0xff0f172a);
        et.setTextSize(13);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xfff8fafc);
        bg.setCornerRadius(dp(10));
        bg.setStroke(dp(1), 0xffcbd5e1);
        et.setBackground(bg);
        et.setPadding(dp(12), dp(12), dp(12), dp(12));
        return et;
    }

    // --- 4. TAB 2: PERSISTED PROBLEMS LIST & NEAREST EMERGENCY SERVICES ---
    private ScrollView buildListTab() {
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(0xfff1f5f9);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(dp(16), dp(16), dp(16), dp(24));

        TextView title = new TextView(this);
        title.setText("📋 Pinned Map Problems (" + problems.size() + ")");
        title.setTextColor(0xff0f172a);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        layout.addView(title);

        TextView sub = new TextView(this);
        sub.setText("Saved persistently in database. Anyone can select a fixed issue and remove it.");
        sub.setTextColor(0xff64748b);
        sub.setTextSize(12);
        sub.setPadding(0, dp(4), 0, dp(14));
        layout.addView(sub);

        if (problems.isEmpty()) {
            LinearLayout emptyCard = new LinearLayout(this);
            emptyCard.setOrientation(LinearLayout.VERTICAL);
            emptyCard.setGravity(Gravity.CENTER);
            emptyCard.setPadding(dp(20), dp(24), dp(20), dp(24));
            GradientDrawable ebg = new GradientDrawable();
            ebg.setColor(Color.WHITE);
            ebg.setCornerRadius(dp(14));
            ebg.setStroke(dp(1), 0xffe2e8f0);
            emptyCard.setBackground(ebg);

            TextView et1 = new TextView(this);
            et1.setText("🗺️ No Active Problems Pinned");
            et1.setTextColor(0xff0f172a);
            et1.setTextSize(15);
            et1.setTypeface(null, Typeface.BOLD);
            emptyCard.addView(et1);

            TextView et2 = new TextView(this);
            et2.setText("Tap anywhere on the map or use the Report tab to pin an issue.");
            et2.setTextColor(0xff64748b);
            et2.setTextSize(12);
            et2.setGravity(Gravity.CENTER);
            et2.setPadding(0, dp(6), 0, dp(12));
            emptyCard.addView(et2);

            Button goRep = makeButton("🚨 Report First Issue", 0xffe11d48, Color.WHITE, 10, 12);
            goRep.setOnClickListener(v -> switchTab(1));
            emptyCard.addView(goRep);

            layout.addView(emptyCard);
        } else {
            for (CivicProblem p : problems) {
                layout.addView(buildProblemCard(p));
            }
        }

        TextView emgHeader = new TextView(this);
        emgHeader.setText("🆘 Nearest Emergency Services (" + emergencyServices.size() + ")");
        emgHeader.setTextColor(0xff0f172a);
        emgHeader.setTextSize(17);
        emgHeader.setTypeface(null, Typeface.BOLD);
        emgHeader.setPadding(0, dp(22), 0, dp(10));
        layout.addView(emgHeader);

        for (CivicAmenity a : emergencyServices) {
            layout.addView(buildAmenityCard(a));
        }

        sv.addView(layout);
        return sv;
    }

    private View buildProblemCard(final CivicProblem p) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(14), dp(14), dp(14));
        card.setElevation(dp(2));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), 0xffe2e8f0);
        card.setBackground(bg);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(10));
        card.setLayoutParams(lp);

        TextView tvTitle = new TextView(this);
        tvTitle.setText(p.getCategoryEmoji() + " " + p.title);
        tvTitle.setTextColor(0xff0f172a);
        tvTitle.setTextSize(15);
        tvTitle.setTypeface(null, Typeface.BOLD);
        card.addView(tvTitle);

        TextView tvMeta = new TextView(this);
        double dist = EmergencyEngine.haversineKm(currentLat, currentLng, p.latitude, p.longitude);
        tvMeta.setText(String.format(Locale.US, "%s • Severity: %s • %.2f km away",
                p.getFormattedCategory(), p.severity.toUpperCase(), dist));
        tvMeta.setTextColor(0xff475569);
        tvMeta.setTextSize(11);
        tvMeta.setPadding(0, dp(4), 0, dp(4));
        card.addView(tvMeta);

        if (p.description != null && !p.description.isEmpty()) {
            TextView tvDesc = new TextView(this);
            tvDesc.setText(p.description);
            tvDesc.setTextColor(0xff64748b);
            tvDesc.setTextSize(12);
            tvDesc.setPadding(0, 0, 0, dp(10));
            card.addView(tvDesc);
        }

        LinearLayout actionRow = new LinearLayout(this);
        actionRow.setOrientation(LinearLayout.HORIZONTAL);

        Button navBtn = makeButton("🧭 Route Here", 0xff2563eb, Color.WHITE, 10, 12);
        navBtn.setOnClickListener(v -> {
            destLat = p.latitude;
            destLng = p.longitude;
            destName = p.title;
            switchTab(0);
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        LinearLayout.LayoutParams b1Lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        b1Lp.setMargins(0, 0, dp(8), 0);
        actionRow.addView(navBtn, b1Lp);

        Button removeBtn = makeButton("🗑️ Remove Fixed", 0xff059669, Color.WHITE, 10, 12);
        removeBtn.setOnClickListener(v -> removeProblemWithConfirm(p));
        LinearLayout.LayoutParams b2Lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        actionRow.addView(removeBtn, b2Lp);

        card.addView(actionRow);
        return card;
    }

    private View buildAmenityCard(final CivicAmenity a) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setPadding(dp(14), dp(12), dp(14), dp(12));
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setElevation(dp(2));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(dp(12));
        bg.setStroke(dp(1), 0xffe2e8f0);
        card.setBackground(bg);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(8));
        card.setLayoutParams(lp);

        LinearLayout info = new LinearLayout(this);
        info.setOrientation(LinearLayout.VERTICAL);
        info.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));
        info.setPadding(0, 0, dp(8), 0);

        TextView tvName = new TextView(this);
        tvName.setText(a.icon + " " + a.name);
        tvName.setTextColor(0xff0f172a);
        tvName.setTextSize(14);
        tvName.setTypeface(null, Typeface.BOLD);
        info.addView(tvName);

        TextView tvDet = new TextView(this);
        tvDet.setText(a.details);
        tvDet.setTextColor(0xff475569);
        tvDet.setTextSize(11);
        tvDet.setPadding(0, dp(3), 0, 0);
        info.addView(tvDet);

        card.addView(info);

        Button goBtn = makeButton("🧭 Redirect", a.getBadgeColor(), Color.WHITE, 10, 11);
        goBtn.setOnClickListener(v -> {
            destLat = a.latitude;
            destLng = a.longitude;
            destName = a.icon + " " + a.name;
            if (searchInput != null) searchInput.setText(a.name);
            switchTab(0);
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        card.addView(goBtn);

        return card;
    }

    // --- 5. TAB 3: CITIZEN SIGN UP & ACCOUNT (STRICTLY CITIZEN, ZERO ADMIN) ---
    private ScrollView buildAccountTab() {
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(0xfff1f5f9);

        LinearLayout outer = new LinearLayout(this);
        outer.setOrientation(LinearLayout.VERTICAL);
        outer.setPadding(dp(16), dp(16), dp(16), dp(24));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        card.setElevation(dp(3));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.WHITE);
        cardBg.setCornerRadius(dp(16));
        cardBg.setStroke(dp(1), 0xffe2e8f0);
        card.setBackground(cardBg);

        if (activeUser != null) {
            TextView tvTitle = new TextView(this);
            tvTitle.setText("👤 @" + activeUser.username);
            tvTitle.setTextColor(0xff0f172a);
            tvTitle.setTextSize(19);
            tvTitle.setTypeface(null, Typeface.BOLD);
            card.addView(tvTitle);

            TextView tvInfo = new TextView(this);
            tvInfo.setText(activeUser.email + "\nKarma: " + activeUser.points + " pts");
            tvInfo.setTextColor(0xff475569);
            tvInfo.setTextSize(13);
            tvInfo.setPadding(0, dp(8), 0, dp(16));
            card.addView(tvInfo);

            Button signOutBtn = makeButton("Log Out", 0xff475569, Color.WHITE, 10, 13);
            signOutBtn.setOnClickListener(v -> {
                activeUser = null;
                refreshAccountTab();
            });
            card.addView(signOutBtn);
        } else {
            TextView title = new TextView(this);
            title.setText("✨ Citizen Sign Up & Account");
            title.setTextColor(0xff0f172a);
            title.setTextSize(18);
            title.setTypeface(null, Typeface.BOLD);
            card.addView(title);

            TextView sub = new TextView(this);
            sub.setText("Create or sign in with your Email, Username, and Password (shared across Web, Desktop & Android).");
            sub.setTextColor(0xff64748b);
            sub.setTextSize(12);
            sub.setPadding(0, dp(4), 0, dp(12));
            card.addView(sub);

            card.addView(makeFormLabel("Email (required for Sign Up)"));
            final EditText emailInput = makeFormInput("you@example.com");
            emailInput.setInputType(InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
            card.addView(emailInput);

            card.addView(makeFormLabel("Username * (Sign Up & Log In)"));
            final EditText usernameInput = makeFormInput("choose_username");
            card.addView(usernameInput);

            card.addView(makeFormLabel("Password (min 6 chars) *"));
            final EditText passInput = makeFormInput("Enter password");
            passInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            card.addView(passInput);

            LinearLayout btnRow = new LinearLayout(this);
            btnRow.setOrientation(LinearLayout.HORIZONTAL);
            LinearLayout.LayoutParams brLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            brLp.setMargins(0, dp(16), 0, 0);

            Button signUpBtn = makeButton("Sign Up", 0xff0d9488, Color.WHITE, 10, 13);
            signUpBtn.setPadding(dp(12), dp(12), dp(12), dp(12));
            signUpBtn.setOnClickListener(v -> {
                String em = emailInput.getText().toString().trim();
                String un = usernameInput.getText().toString().trim().toLowerCase();
                String pw = passInput.getText().toString();
                if (!em.contains("@") || un.length() < 3 || un.contains(" ") || pw.length() < 6) {
                    Toast.makeText(this, "Enter valid email, 3+ char username (no spaces), and 6+ char password", Toast.LENGTH_LONG).show();
                    return;
                }
                signUpBtn.setEnabled(false);
                serverClient.signUp(em, un, pw, new ServerApiClient.AuthCallback() {
                    @Override
                    public void onSuccess(ServerApiClient.CitizenProfile user, String message) {
                        runOnUiThread(() -> {
                            signUpBtn.setEnabled(true);
                            activeUser = user;
                            Toast.makeText(MainActivity.this, "✅ " + message, Toast.LENGTH_SHORT).show();
                            refreshAccountTab();
                        });
                    }

                    @Override
                    public void onError(String message) {
                        runOnUiThread(() -> {
                            signUpBtn.setEnabled(true);
                            Toast.makeText(MainActivity.this, "❌ " + message, Toast.LENGTH_LONG).show();
                        });
                    }
                });
            });
            LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
            sLp.setMargins(0, 0, dp(8), 0);
            btnRow.addView(signUpBtn, sLp);

            Button loginBtn = makeButton("Log In", 0xff2563eb, Color.WHITE, 10, 13);
            loginBtn.setPadding(dp(12), dp(12), dp(12), dp(12));
            loginBtn.setOnClickListener(v -> {
                String un = usernameInput.getText().toString().trim();
                String em = emailInput.getText().toString().trim();
                String idOrEmail = !un.isEmpty() ? un : em;
                String pw = passInput.getText().toString();
                if (idOrEmail.isEmpty() || pw.isEmpty()) {
                    Toast.makeText(this, "Enter your Username (or Email) and password", Toast.LENGTH_LONG).show();
                    return;
                }
                loginBtn.setEnabled(false);
                serverClient.login(idOrEmail, pw, new ServerApiClient.AuthCallback() {
                    @Override
                    public void onSuccess(ServerApiClient.CitizenProfile user, String message) {
                        runOnUiThread(() -> {
                            loginBtn.setEnabled(true);
                            activeUser = user;
                            Toast.makeText(MainActivity.this, "✅ Signed in as @" + user.username, Toast.LENGTH_SHORT).show();
                            refreshAccountTab();
                        });
                    }

                    @Override
                    public void onError(String message) {
                        runOnUiThread(() -> {
                            loginBtn.setEnabled(true);
                            Toast.makeText(MainActivity.this, "❌ " + message, Toast.LENGTH_LONG).show();
                        });
                    }
                });
            });
            btnRow.addView(loginBtn, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));

            card.addView(btnRow, brLp);
        }

        outer.addView(card);
        sv.addView(outer);
        return sv;
    }

    private void refreshListTab() {
        if (contentContainer != null && listTabContainer != null) {
            contentContainer.removeView(listTabContainer);
            listTabContainer = buildListTab();
            contentContainer.addView(listTabContainer, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            listTabContainer.setVisibility(currentTab == 2 ? View.VISIBLE : View.GONE);
        }
    }

    private void refreshAccountTab() {
        if (contentContainer != null && accountTabContainer != null) {
            contentContainer.removeView(accountTabContainer);
            accountTabContainer = buildAccountTab();
            contentContainer.addView(accountTabContainer, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            accountTabContainer.setVisibility(currentTab == 3 ? View.VISIBLE : View.GONE);
        }
    }

    // --- 6. CLEAN WHITE MATERIAL BOTTOM NAVIGATION BAR (4 TABS) ---
    private LinearLayout buildBottomNavBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(Color.WHITE);
        bar.setPadding(0, dp(8), 0, dp(10));

        bar.addView(buildTabButton("🗺️", "Map", 0));
        bar.addView(buildTabButton("🚨", "Report", 1));
        bar.addView(buildTabButton("📋", "Issues", 2));
        bar.addView(buildTabButton("👤", "Sign Up", 3));
        return bar;
    }

    private View buildTabButton(String icon, String label, final int tabIndex) {
        LinearLayout btn = new LinearLayout(this);
        btn.setOrientation(LinearLayout.VERTICAL);
        btn.setGravity(Gravity.CENTER);
        btn.setPadding(dp(4), dp(4), dp(4), dp(4));
        btn.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f));

        TextView iconTv = new TextView(this);
        iconTv.setText(icon);
        iconTv.setTextSize(19);
        iconTv.setGravity(Gravity.CENTER);
        btn.addView(iconTv);

        TextView labelTv = new TextView(this);
        labelTv.setText(label);
        labelTv.setTextSize(11);
        labelTv.setTextColor(currentTab == tabIndex ? 0xff0d9488 : 0xff64748b);
        labelTv.setTypeface(null, currentTab == tabIndex ? Typeface.BOLD : Typeface.NORMAL);
        labelTv.setGravity(Gravity.CENTER);
        btn.addView(labelTv);

        btn.setOnClickListener(v -> switchTab(tabIndex));
        return btn;
    }

    private void switchTab(int tabIndex) {
        currentTab = tabIndex;
        mapTabContainer.setVisibility(tabIndex == 0 ? View.VISIBLE : View.GONE);
        reportTabContainer.setVisibility(tabIndex == 1 ? View.VISIBLE : View.GONE);
        listTabContainer.setVisibility(tabIndex == 2 ? View.VISIBLE : View.GONE);
        accountTabContainer.setVisibility(tabIndex == 3 ? View.VISIBLE : View.GONE);

        if (tabIndex == 0 || tabIndex == 2) syncProblemsFromServer();
        if (tabIndex == 2) refreshListTab();

        if (bottomNavBar != null) {
            for (int i = 0; i < bottomNavBar.getChildCount(); i++) {
                LinearLayout tabBtn = (LinearLayout) bottomNavBar.getChildAt(i);
                TextView lbl = (TextView) tabBtn.getChildAt(1);
                lbl.setTextColor(i == tabIndex ? 0xff0d9488 : 0xff64748b);
                lbl.setTypeface(null, i == tabIndex ? Typeface.BOLD : Typeface.NORMAL);
            }
        }
    }

    private void removeProblemWithConfirm(final CivicProblem p) {
        new AlertDialog.Builder(this)
            .setTitle("Remove Problem?")
            .setMessage("Mark \"" + p.title + "\" as fixed and permanently remove it from the Shared Server Database?")
            .setPositiveButton("🗑️ Remove Problem", (d, w) -> {
                serverClient.deleteComplaint(p.id, new ServerApiClient.MutationCallback() {
                    @Override
                    public void onSuccess(String message) {
                        runOnUiThread(() -> {
                            syncProblemsFromServer();
                            Toast.makeText(MainActivity.this, "✅ " + message, Toast.LENGTH_SHORT).show();
                        });
                    }

                    @Override
                    public void onError(String message) {
                        runOnUiThread(() ->
                            Toast.makeText(MainActivity.this, "❌ " + message, Toast.LENGTH_LONG).show()
                        );
                    }
                });
            })
            .setNegativeButton("Cancel", null)
            .show();
    }

    private void showProblemDetailSheet(final CivicProblem p) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(p.getCategoryEmoji() + " " + p.title);
        String msg = String.format(Locale.US,
                "Category: %s\nSeverity: %s\nCoordinates: %.5f, %.5f\n\n%s",
                p.getFormattedCategory(), p.severity.toUpperCase(), p.latitude, p.longitude, p.description);
        builder.setMessage(msg);
        builder.setPositiveButton("🗑️ Remove Problem", (dialog, which) -> {
            serverClient.deleteComplaint(p.id, new ServerApiClient.MutationCallback() {
                @Override
                public void onSuccess(String message) {
                    runOnUiThread(() -> {
                        syncProblemsFromServer();
                        Toast.makeText(MainActivity.this, "✅ " + message, Toast.LENGTH_SHORT).show();
                    });
                }

                @Override
                public void onError(String message) {
                    runOnUiThread(() ->
                        Toast.makeText(MainActivity.this, "❌ " + message, Toast.LENGTH_LONG).show()
                    );
                }
            });
        });
        builder.setNeutralButton("🧭 Route Here", (dialog, which) -> {
            destLat = p.latitude;
            destLng = p.longitude;
            destName = p.title;
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        builder.setNegativeButton("Close", null);
        builder.show();
    }

    private void showAmenityDetailSheet(final CivicAmenity a) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(a.icon + " " + a.name);
        builder.setMessage(a.details);
        builder.setPositiveButton("🆘 Redirect Here", (dialog, which) -> {
            destLat = a.latitude;
            destLng = a.longitude;
            destName = a.icon + " " + a.name;
            if (searchInput != null) searchInput.setText(a.name);
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        builder.setNegativeButton("Close", null);
        builder.show();
    }

    private void syncProblemsFromServer() {
        if (serverClient == null) return;
        serverClient.fetchComplaints(new ServerApiClient.ProblemsCallback() {
            @Override
            public void onSuccess(List<CivicProblem> remoteProblems, String connectedServerUrl) {
                runOnUiThread(() -> {
                    problems = remoteProblems;
                    if (mapView != null) mapView.setProblems(problems);
                    if (currentTab == 2) refreshListTab();
                    if (serverBadgeView != null) {
                        serverBadgeView.setText("☁️ Synced (" + problems.size() + ")");
                        serverBadgeView.setTextColor(0xff10b981);
                    }
                });
            }

            @Override
            public void onError(String message) {
                runOnUiThread(() -> {
                    if (serverBadgeView != null) {
                        serverBadgeView.setText("⚠️ Server");
                        serverBadgeView.setTextColor(0xfff59e0b);
                    }
                });
            }
        });
    }

    private void showServerConfigDialog() {
        final EditText input = makeFormInput("https://cityfix-civic.vercel.app");
        input.setText(serverClient.getServerUrl());
        new AlertDialog.Builder(this)
            .setTitle("🌐 Shared Server Database URL")
            .setMessage("Connected server used by Map Problems DB and separate Auth DB (Vercel default: https://cityfix-civic.vercel.app, or local LAN/USB URL):")
            .setView(input)
            .setPositiveButton("Save & Sync", (d, w) -> {
                String val = input.getText().toString().trim();
                if (!val.isEmpty()) {
                    serverClient.setServerUrl(val);
                    syncProblemsFromServer();
                    Toast.makeText(this, "🔄 Syncing with " + serverClient.getServerUrl(), Toast.LENGTH_SHORT).show();
                }
            })
            .setNegativeButton("Cancel", null)
            .show();
    }

    // --- HARDWARE GPS & SENSORS ---
    private void checkLocationPermissions() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            }, PERM_REQUEST_CODE);
        } else {
            startGpsUpdates();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERM_REQUEST_CODE && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            startGpsUpdates();
        }
    }

    @SuppressLint("MissingPermission")
    private void startGpsUpdates() {
        try {
            locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (locationManager != null) {
                Location bestLast = null;
                String[] providers = {
                    LocationManager.GPS_PROVIDER,
                    LocationManager.NETWORK_PROVIDER,
                    LocationManager.PASSIVE_PROVIDER
                };
                for (String prov : providers) {
                    try {
                        if (locationManager.isProviderEnabled(prov)) {
                            locationManager.requestLocationUpdates(prov, 2000, 3, this);
                        }
                        Location l = locationManager.getLastKnownLocation(prov);
                        if (l != null && (bestLast == null || l.getTime() > bestLast.getTime())) {
                            bestLast = l;
                        }
                    } catch (Exception ignored) {}
                }
                if (bestLast != null) {
                    onLocationChanged(bestLast);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        if (location == null) return;
        boolean firstLock = !hasGpsLock;
        currentLat = location.getLatitude();
        currentLng = location.getLongitude();
        currentSpeedKmh = Math.max(0, location.getSpeed() * 3.6f);
        hasGpsLock = true;

        if (gpsBadgeView != null) gpsBadgeView.setText("● Live GPS");
        if (!isStartManual) {
            startLat = currentLat;
            startLng = currentLng;
            startName = "Live GPS Location";
            if (originInput != null) originInput.setText(startName);
        }

        if (mapView != null) {
            mapView.setUserLocation(currentLat, currentLng);
            if (firstLock && !isNavigating) {
                mapView.centerOnUser();
            }
        }

        double movedKm = (lastEmergencyLat == 0.0 && lastEmergencyLng == 0.0)
                ? 999.0
                : EmergencyEngine.haversineKm(lastEmergencyLat, lastEmergencyLng, currentLat, currentLng);
        if (firstLock || movedKm > 0.5) {
            refreshNearbyEmergencyServices(currentLat, currentLng, false, null);
        }

        if (isNavigating && !currentSteps.isEmpty() && currentStepIndex < currentSteps.size()) {
            NavigationStep step = currentSteps.get(currentStepIndex);
            double distToStep = Math.hypot(currentLat - step.latitude, currentLng - step.longitude) * 111000.0;
            if (distToStep < 35.0) {
                currentStepIndex++;
                if (vibrator != null) vibrator.vibrate(200);
                if (currentStepIndex < currentSteps.size()) {
                    speakInstruction(currentSteps.get(currentStepIndex).instruction);
                }
            }
            NavigationStep last = currentSteps.get(currentSteps.size() - 1);
            if (Math.hypot(currentLat - last.latitude, currentLng - last.longitude) * 111000.0 < 25.0) {
                currentStepIndex = currentSteps.size();
            }
            updateNavigationHud();
        }
    }

    @Override public void onStatusChanged(String p, int s, Bundle e) {}
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
            float[] rm = new float[9];
            SensorManager.getRotationMatrixFromVector(rm, event.values);
            float[] ori = new float[3];
            SensorManager.getOrientation(rm, ori);
            float az = (float) Math.toDegrees(ori[0]);
            if (az < 0) az += 360f;
            compassHeading = az;
            if (mapView != null) mapView.setCompassHeading(compassHeading);
        }
    }

    @Override public void onAccuracyChanged(Sensor s, int a) {}

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            int res = tts.setLanguage(Locale.US);
            if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
                ttsReady = true;
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (sensorManager != null && rotationSensor != null) {
            sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
        }
        syncProblemsFromServer();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (sensorManager != null) sensorManager.unregisterListener(this);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (locationManager != null) locationManager.removeUpdates(this);
        if (tts != null) { tts.stop(); tts.shutdown(); }
    }

    @Override
    public void onBackPressed() {
        if (isNavigating) {
            stopNavigation();
        } else if (currentTab != 0) {
            switchTab(0);
        } else {
            super.onBackPressed();
        }
    }
}
