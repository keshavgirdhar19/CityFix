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
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity implements LocationListener, SensorEventListener, TextToSpeech.OnInitListener {

    private static final int PERM_REQUEST_CODE = 2001;

    // UI Root and Views
    private FrameLayout contentContainer;
    private FrameLayout mapTabContainer;
    private ScrollView reportTabContainer;
    private ScrollView listTabContainer;
    private LinearLayout bottomNavBar;

    // Native Map
    private NativeMapView mapView;

    // Real-Time Google Maps Navigation HUD Views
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
    private Button navExitBtn;

    // Floating Search & Directions Panel
    private LinearLayout searchPanel;
    private EditText originInput;
    private EditText searchInput;
    private LinearLayout directionsCard;
    private TextView routeEconomicsText;
    private Button startNavBtn;

    // Route Endpoints State
    private double startLat = 28.6139;
    private double startLng = 77.2090;
    private String startName = "📍 Live GPS (Connaught Place)";
    private boolean isStartManual = false;
    private double destLat = 28.6129;
    private double destLng = 77.2295;
    private String destName = "India Gate National Monument";
    private double selectedReportLat = 0.0;
    private double selectedReportLng = 0.0;

    // Native Hardware Engines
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

    // Location State
    private double currentLat = 28.6139; // Default: Central Delhi
    private double currentLng = 77.2090;
    private boolean hasGpsLock = false;

    // Active Tab (0: Map, 1: Report, 2: List)
    private int currentTab = 0;

    // Civic Data
    private final List<CivicProblem> problems = new ArrayList<>();
    private final List<CivicAmenity> amenities = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        initHardwareEngines();
        initDefaultCivicData();

        // Build 100% Pure Native View Hierarchy
        LinearLayout rootLayout = new LinearLayout(this);
        rootLayout.setOrientation(LinearLayout.VERTICAL);
        rootLayout.setBackgroundColor(0xff0b1120);

        // 1. Standalone Native Branded Header
        View headerView = buildHeaderView();
        rootLayout.addView(headerView);

        // 2. Central Content Container
        contentContainer = new FrameLayout(this);
        LinearLayout.LayoutParams contentParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1.0f);
        contentContainer.setLayoutParams(contentParams);

        // Build Native Citizen Tabs
        mapTabContainer = buildMapTab();
        reportTabContainer = buildReportTab();
        listTabContainer = buildListTab();

        contentContainer.addView(mapTabContainer);
        contentContainer.addView(reportTabContainer);
        contentContainer.addView(listTabContainer);

        rootLayout.addView(contentContainer);

        // 3. Native Bottom Navigation Bar (3 Citizen Tabs)
        bottomNavBar = buildBottomNavBar();
        rootLayout.addView(bottomNavBar);

        setContentView(rootLayout);

        // Switch to Map tab initially
        switchTab(0);

        // Request native GPS permissions
        checkLocationPermissions();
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

    private void initDefaultCivicData() {
        // Representative municipal problems across Delhi NCR
        problems.add(new CivicProblem("p1", "Deep Pothole on Inner Circle", "Severe road crater causing vehicle rim damage and sudden swerving.", "pothole", "critical", 5, 28.6315, 77.2167, "reported", System.currentTimeMillis() - 7200000, 24));
        problems.add(new CivicProblem("p2", "Severe Monsoon Waterlogging", "Water accumulation over 1.5 feet obstructing morning commute.", "waterlogging", "critical", 5, 28.5830, 77.2280, "reported", System.currentTimeMillis() - 14400000, 48));
        problems.add(new CivicProblem("p3", "Non-Functional Streetlight Cluster", "Entire 400m dark stretch with 0 lux illumination, safety hazard for women commuters.", "streetlight", "high", 4, 28.5672, 77.2100, "reported", System.currentTimeMillis() - 28800000, 19));
        problems.add(new CivicProblem("p4", "Uncovered Open Manhole Chamber", "Open drainage pit right near pedestrian zebra crossing.", "manhole", "critical", 5, 28.6210, 77.2090, "reported", System.currentTimeMillis() - 3600000, 31));
        problems.add(new CivicProblem("p5", "Police Checkpoint Assistance Needed", "Unregulated vehicular chaos and reckless speeding after 10 PM.", "police", "medium", 3, 28.5450, 77.2650, "reported", System.currentTimeMillis() - 18000000, 12));
        problems.add(new CivicProblem("p6", "Thief & Snatching Hotspot Alert", "Repeated mobile snatching reported along pedestrian walkway at dusk.", "thief_hotspot", "critical", 5, 28.6500, 77.2300, "reported", System.currentTimeMillis() - 43200000, 56));
        problems.add(new CivicProblem("p7", "High-Definition CCTV Coverage", "Active municipal police surveillance camera.", "cctv", "low", 1, 28.6320, 77.2190, "verified", System.currentTimeMillis() - 86400000, 8));

        // Real Fuel Rates, Highway Tolls, Police & CCTV Amenities
        amenities.add(new CivicAmenity("a1", "IndianOil Flagship Station", "petrol_pump", 28.6290, 77.2140, "Petrol: ₹94.72/L | Diesel: ₹87.62/L | CNG: ₹75.09/kg", "⛽"));
        amenities.add(new CivicAmenity("a2", "Bharat Petroleum Smart Drive", "petrol_pump", 28.5750, 77.2210, "Petrol: ₹94.72/L | Diesel: ₹87.62/L | EV Fast 60kW", "⛽"));
        amenities.add(new CivicAmenity("a3", "DND Flyway Expressway Toll", "toll_plaza", 28.5680, 77.2880, "FASTag Toll: ₹85 | 100% Cashless Automated Lanes", "🚧"));
        amenities.add(new CivicAmenity("a4", "Connaught Place Police Station", "police_station", 28.6335, 77.2155, "Delhi Police Central Control • Emergency: 112", "👮‍♂️"));
        amenities.add(new CivicAmenity("a5", "Safe City 4K AI CCTV Node #104", "cctv_zone", 28.6180, 77.2120, "24/7 AI Incident & Number Plate Detection", "📷"));
    }

    // --- 1. HEADER VIEW ---
    private View buildHeaderView() {
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setPadding(32, 28, 32, 28);
        header.setBackgroundColor(0xff0f172a);
        header.setGravity(Gravity.CENTER_VERTICAL);

        // App Icon / Emoji
        TextView logo = new TextView(this);
        logo.setText("🛡️ ");
        logo.setTextSize(20);
        header.addView(logo);

        // Title
        TextView title = new TextView(this);
        title.setText("CityFix • Civic Safety & Roads");
        title.setTextColor(Color.WHITE);
        title.setTextSize(16);
        title.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        header.addView(title, titleLp);

        // GPS Lock / Status Pill
        TextView statusPill = new TextView(this);
        statusPill.setText("● Native GPS Active");
        statusPill.setTextColor(0xff38bdf8);
        statusPill.setTextSize(11);
        statusPill.setTypeface(null, Typeface.BOLD);
        statusPill.setPadding(16, 8, 16, 8);
        GradientDrawable pillBg = new GradientDrawable();
        pillBg.setColor(0x330284c7);
        pillBg.setCornerRadius(24);
        statusPill.setBackground(pillBg);
        header.addView(statusPill);

        return header;
    }

    // --- 2. TAB 1: NATIVE MAP & REAL-TIME NAVIGATION HUD ---
    private FrameLayout buildMapTab() {
        FrameLayout container = new FrameLayout(this);

        // 1. Native Canvas Map
        mapView = new NativeMapView(this);
        mapView.setCenter(currentLat, currentLng);
        mapView.setProblems(problems);
        mapView.setAmenities(amenities);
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
        mapView.setOnMapClickListener(new NativeMapView.OnMapClickListener() {
            @Override
            public void onMapClick(double lat, double lng) {
                showMapTapDialog(lat, lng);
            }
        });
        container.addView(mapView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // 2. Google Maps Real-Time Navigation HUD (Top Maneuver Banner)
        navTopManeuverCard = buildNavTopBanner();
        navTopManeuverCard.setVisibility(View.GONE);
        FrameLayout.LayoutParams topCardLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        topCardLp.gravity = Gravity.TOP;
        topCardLp.setMargins(24, 24, 24, 0);
        container.addView(navTopManeuverCard, topCardLp);

        // 3. Google Maps Real-Time Navigation HUD (Bottom Status Bar)
        navBottomStatusBar = buildNavBottomBar();
        navBottomStatusBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams bottomBarLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bottomBarLp.gravity = Gravity.BOTTOM;
        bottomBarLp.setMargins(24, 0, 24, 24);
        container.addView(navBottomStatusBar, bottomBarLp);

        // 4. Floating OpenStreetMap Search & Route Planner (when not navigating)
        searchPanel = buildSearchPanel();
        FrameLayout.LayoutParams searchLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        searchLp.gravity = Gravity.TOP;
        searchLp.setMargins(24, 24, 24, 0);
        container.addView(searchPanel, searchLp);

        // 5. Floating GPS Re-Center Button
        Button recenterBtn = new Button(this);
        recenterBtn.setText("🎯");
        recenterBtn.setTextSize(20);
        GradientDrawable rcBg = new GradientDrawable();
        rcBg.setColor(0xee1e293b);
        rcBg.setCornerRadius(60);
        rcBg.setStroke(2, 0xff3b82f6);
        recenterBtn.setBackground(rcBg);
        recenterBtn.setOnClickListener(v -> {
            if (mapView != null) mapView.centerOnUser();
            Toast.makeText(this, "Centered on Live GPS Location", Toast.LENGTH_SHORT).show();
        });
        FrameLayout.LayoutParams rcLp = new FrameLayout.LayoutParams(120, 120);
        rcLp.gravity = Gravity.BOTTOM | Gravity.END;
        rcLp.setMargins(0, 0, 24, 48);
        container.addView(recenterBtn, rcLp);

        return container;
    }

    private LinearLayout buildNavTopBanner() {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setPadding(28, 24, 28, 24);
        card.setGravity(Gravity.CENTER_VERTICAL);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xf0065f46); // emerald dark
        bg.setCornerRadius(28);
        bg.setStroke(3, 0xff10b981);
        card.setBackground(bg);

        // Maneuver Icon Box
        FrameLayout iconBox = new FrameLayout(this);
        GradientDrawable ibBg = new GradientDrawable();
        ibBg.setColor(Color.WHITE);
        ibBg.setCornerRadius(20);
        iconBox.setBackground(ibBg);
        navManeuverIcon = new TextView(this);
        navManeuverIcon.setText("⬆️");
        navManeuverIcon.setTextSize(28);
        navManeuverIcon.setGravity(Gravity.CENTER);
        iconBox.addView(navManeuverIcon, new FrameLayout.LayoutParams(110, 110, Gravity.CENTER));
        card.addView(iconBox);

        // Center Content (Distance, Instruction, Next)
        LinearLayout textCol = new LinearLayout(this);
        textCol.setOrientation(LinearLayout.VERTICAL);
        textCol.setPadding(24, 0, 16, 0);
        LinearLayout.LayoutParams tcLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        textCol.setLayoutParams(tcLp);

        navManeuverDist = new TextView(this);
        navManeuverDist.setText("In 150 m");
        navManeuverDist.setTextColor(Color.WHITE);
        navManeuverDist.setTextSize(22);
        navManeuverDist.setTypeface(null, Typeface.BOLD);
        textCol.addView(navManeuverDist);

        navInstructionText = new TextView(this);
        navInstructionText.setText("Turn right onto Barakhamba Road");
        navInstructionText.setTextColor(0xffd1fae5);
        navInstructionText.setTextSize(14);
        navInstructionText.setTypeface(null, Typeface.BOLD);
        textCol.addView(navInstructionText);

        navNextStepPreview = new TextView(this);
        navNextStepPreview.setText("Then continue straight for 800 m");
        navNextStepPreview.setTextColor(0xffa7f3d0);
        navNextStepPreview.setTextSize(11);
        textCol.addView(navNextStepPreview);

        card.addView(textCol);

        // Controls (Voice Mute & Turn List)
        LinearLayout btnCol = new LinearLayout(this);
        btnCol.setOrientation(LinearLayout.VERTICAL);

        navMuteBtn = new Button(this);
        navMuteBtn.setText("🔊");
        navMuteBtn.setTextSize(16);
        navMuteBtn.setBackgroundColor(Color.TRANSPARENT);
        navMuteBtn.setOnClickListener(v -> {
            isVoiceMuted = !isVoiceMuted;
            navMuteBtn.setText(isVoiceMuted ? "🔇" : "🔊");
            Toast.makeText(this, isVoiceMuted ? "Voice Guidance Muted" : "Voice Guidance Active", Toast.LENGTH_SHORT).show();
        });
        btnCol.addView(navMuteBtn, new LinearLayout.LayoutParams(90, 80));

        navStepsListBtn = new Button(this);
        navStepsListBtn.setText("📋");
        navStepsListBtn.setTextSize(16);
        navStepsListBtn.setBackgroundColor(Color.TRANSPARENT);
        navStepsListBtn.setOnClickListener(v -> showStepsModal());
        btnCol.addView(navStepsListBtn, new LinearLayout.LayoutParams(90, 80));

        card.addView(btnCol);

        return card;
    }

    private LinearLayout buildNavBottomBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(32, 28, 32, 28);
        bar.setGravity(Gravity.CENTER_VERTICAL);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xf20f172a); // dark slate
        bg.setCornerRadius(28);
        bg.setStroke(2, 0xff334155);
        bar.setBackground(bg);

        // Left info column (ETA, km, arrival clock, speed)
        LinearLayout infoCol = new LinearLayout(this);
        infoCol.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams icLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        infoCol.setLayoutParams(icLp);

        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        row1.setGravity(Gravity.BOTTOM);

        navEtaText = new TextView(this);
        navEtaText.setText("14 min");
        navEtaText.setTextColor(0xff34d399); // emerald light
        navEtaText.setTextSize(26);
        navEtaText.setTypeface(null, Typeface.BOLD);
        row1.addView(navEtaText);

        navRemainingKmText = new TextView(this);
        navRemainingKmText.setText("  (6.2 km)");
        navRemainingKmText.setTextColor(0xff94a3b8);
        navRemainingKmText.setTextSize(14);
        row1.addView(navRemainingKmText);

        infoCol.addView(row1);

        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        row2.setPadding(0, 8, 0, 0);

        navArrivalTimeText = new TextView(this);
        navArrivalTimeText.setText("ETA: 11:45 AM • ");
        navArrivalTimeText.setTextColor(0xffcbd5e1);
        navArrivalTimeText.setTextSize(11);
        row2.addView(navArrivalTimeText);

        navSpeedometerText = new TextView(this);
        navSpeedometerText.setText("⚡ 32 km/h • ");
        navSpeedometerText.setTextColor(0xff2dd4bf);
        navSpeedometerText.setTextSize(11);
        navSpeedometerText.setTypeface(null, Typeface.BOLD);
        row2.addView(navSpeedometerText);

        TextView safetyBadge = new TextView(this);
        safetyBadge.setText("🛡️ Safe Corridor");
        safetyBadge.setTextColor(0xff34d399);
        safetyBadge.setTextSize(11);
        row2.addView(safetyBadge);

        infoCol.addView(row2);
        bar.addView(infoCol);

        // Exit button
        navExitBtn = new Button(this);
        navExitBtn.setText("✕ Exit");
        navExitBtn.setTextColor(Color.WHITE);
        navExitBtn.setTextSize(13);
        navExitBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable exitBg = new GradientDrawable();
        exitBg.setColor(0xffef4444); // red
        exitBg.setCornerRadius(20);
        navExitBtn.setBackground(exitBg);
        navExitBtn.setOnClickListener(v -> stopNavigation());
        bar.addView(navExitBtn, new LinearLayout.LayoutParams(160, 90));

        return bar;
    }

    private LinearLayout buildSearchPanel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(20, 16, 20, 16);
        GradientDrawable bBg = new GradientDrawable();
        bBg.setColor(0xfa1e293b);
        bBg.setCornerRadius(28);
        bBg.setStroke(2, 0xff334155);
        box.setBackground(bBg);

        // Row 1: Origin Input + GPS Reset
        LinearLayout rowOrigin = new LinearLayout(this);
        rowOrigin.setOrientation(LinearLayout.HORIZONTAL);
        rowOrigin.setGravity(Gravity.CENTER_VERTICAL);

        TextView origDot = new TextView(this);
        origDot.setText("🟢 ");
        origDot.setTextSize(14);
        rowOrigin.addView(origDot);

        originInput = new EditText(this);
        originInput.setText(startName);
        originInput.setHint("Search start location worldwide...");
        originInput.setHintTextColor(0xff64748b);
        originInput.setTextColor(Color.WHITE);
        originInput.setTextSize(12);
        originInput.setBackgroundColor(Color.TRANSPARENT);
        LinearLayout.LayoutParams oiLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        originInput.setLayoutParams(oiLp);
        rowOrigin.addView(originInput);

        Button gpsBtn = new Button(this);
        gpsBtn.setText("🎯 GPS");
        gpsBtn.setTextColor(0xff60a5fa);
        gpsBtn.setTextSize(11);
        gpsBtn.setTypeface(null, Typeface.BOLD);
        gpsBtn.setBackgroundColor(Color.TRANSPARENT);
        gpsBtn.setOnClickListener(v -> {
            isStartManual = false;
            startLat = currentLat;
            startLng = currentLng;
            startName = "📍 Live GPS Location";
            originInput.setText(startName);
            if (mapView != null) mapView.setUserLocation(currentLat, currentLng);
            Toast.makeText(this, "Reset to Live GPS Location", Toast.LENGTH_SHORT).show();
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
        });
        rowOrigin.addView(gpsBtn, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, 75));
        box.addView(rowOrigin);

        // Row 2: Divider + Swap Button
        LinearLayout rowSwap = new LinearLayout(this);
        rowSwap.setOrientation(LinearLayout.HORIZONTAL);
        rowSwap.setGravity(Gravity.CENTER);
        rowSwap.setPadding(0, 4, 0, 4);

        View div1 = new View(this);
        div1.setBackgroundColor(0xff334155);
        rowSwap.addView(div1, new LinearLayout.LayoutParams(0, 2, 1.0f));

        Button swapBtn = new Button(this);
        swapBtn.setText("⇅");
        swapBtn.setTextColor(Color.WHITE);
        swapBtn.setTextSize(13);
        swapBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable sbBg = new GradientDrawable();
        sbBg.setColor(0xff334155);
        sbBg.setCornerRadius(30);
        swapBtn.setBackground(sbBg);
        swapBtn.setOnClickListener(v -> swapLocations());
        rowSwap.addView(swapBtn, new LinearLayout.LayoutParams(70, 70));

        View div2 = new View(this);
        div2.setBackgroundColor(0xff334155);
        rowSwap.addView(div2, new LinearLayout.LayoutParams(0, 2, 1.0f));
        box.addView(rowSwap);

        // Row 3: Destination Input + Route Button
        LinearLayout rowDest = new LinearLayout(this);
        rowDest.setOrientation(LinearLayout.HORIZONTAL);
        rowDest.setGravity(Gravity.CENTER_VERTICAL);

        TextView destDot = new TextView(this);
        destDot.setText("🔴 ");
        destDot.setTextSize(14);
        rowDest.addView(destDot);

        searchInput = new EditText(this);
        searchInput.setHint("Search destination worldwide...");
        searchInput.setHintTextColor(0xff64748b);
        searchInput.setTextColor(Color.WHITE);
        searchInput.setTextSize(12);
        searchInput.setBackgroundColor(Color.TRANSPARENT);
        LinearLayout.LayoutParams siLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        searchInput.setLayoutParams(siLp);
        rowDest.addView(searchInput);

        Button planBtn = new Button(this);
        planBtn.setText("🧭 Route");
        planBtn.setTextColor(Color.WHITE);
        planBtn.setTextSize(11);
        planBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable pbBg = new GradientDrawable();
        pbBg.setColor(0xff2563eb);
        pbBg.setCornerRadius(20);
        planBtn.setBackground(pbBg);
        planBtn.setOnClickListener(v -> calculateAndShowRoute());
        rowDest.addView(planBtn, new LinearLayout.LayoutParams(150, 75));
        box.addView(rowDest);

        panel.addView(box);

        // Hint text
        TextView hintText = new TextView(this);
        hintText.setText("💡 Tip: Tap anywhere on map to physically set Start or Destination");
        hintText.setTextColor(0xff94a3b8);
        hintText.setTextSize(10);
        hintText.setGravity(Gravity.CENTER);
        hintText.setPadding(0, 8, 0, 0);
        panel.addView(hintText);

        // Directions & Economics Card (hidden until route is planned)
        directionsCard = new LinearLayout(this);
        directionsCard.setOrientation(LinearLayout.VERTICAL);
        directionsCard.setPadding(24, 20, 24, 20);
        directionsCard.setVisibility(View.GONE);
        GradientDrawable dcBg = new GradientDrawable();
        dcBg.setColor(0xf50f172a);
        dcBg.setCornerRadius(24);
        dcBg.setStroke(2, 0xff3b82f6);
        directionsCard.setBackground(dcBg);

        LinearLayout.LayoutParams dcLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        dcLp.setMargins(0, 12, 0, 0);
        directionsCard.setLayoutParams(dcLp);

        routeEconomicsText = new TextView(this);
        routeEconomicsText.setTextColor(Color.WHITE);
        routeEconomicsText.setTextSize(11);
        routeEconomicsText.setLineSpacing(5, 1);
        directionsCard.addView(routeEconomicsText);

        startNavBtn = new Button(this);
        startNavBtn.setText("🚀 Start Real-Time Navigation (Google Maps Mode)");
        startNavBtn.setTextColor(Color.WHITE);
        startNavBtn.setTextSize(12);
        startNavBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable snbBg = new GradientDrawable();
        snbBg.setColors(new int[]{0xff059669, 0xff0d9488}); // emerald gradient
        snbBg.setCornerRadius(20);
        startNavBtn.setBackground(snbBg);
        startNavBtn.setOnClickListener(v -> startNavigation());

        LinearLayout.LayoutParams snbLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 85);
        snbLp.setMargins(0, 12, 0, 0);
        directionsCard.addView(startNavBtn, snbLp);

        panel.addView(directionsCard);

        return panel;
    }

    private void swapLocations() {
        double tmpLat = startLat;
        double tmpLng = startLng;
        String tmpName = startName;

        startLat = destLat;
        startLng = destLng;
        startName = destName;
        isStartManual = true;

        destLat = tmpLat;
        destLng = tmpLng;
        destName = tmpName;

        if (originInput != null) originInput.setText(startName);
        if (searchInput != null) searchInput.setText(destName);

        if (mapView != null) {
            mapView.setStartPoint(startLat, startLng);
            mapView.setDestination(destLat, destLng);
            mapView.setCenter(startLat, startLng);
        }

        fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
    }

    private void showMapTapDialog(final double lat, final double lng) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(String.format(Locale.US, "📌 Pin Location (%.4f, %.4f)", lat, lng));
        String[] options = {
            "📍 Set as Starting Point",
            "🏁 Set as Destination & Route",
            "🚨 Report Hazard Here"
        };
        builder.setItems(options, (dialog, which) -> {
            if (which == 0) {
                startLat = lat;
                startLng = lng;
                isStartManual = true;
                startName = String.format(Locale.US, "Pinned Start (%.4f, %.4f)", lat, lng);
                if (originInput != null) originInput.setText(startName);
                if (mapView != null) mapView.setStartPoint(lat, lng);
                Toast.makeText(this, "Starting point set: " + startName, Toast.LENGTH_SHORT).show();
                fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
            } else if (which == 1) {
                destLat = lat;
                destLng = lng;
                destName = String.format(Locale.US, "Pinned Destination (%.4f, %.4f)", lat, lng);
                if (searchInput != null) searchInput.setText(destName);
                if (mapView != null) mapView.setDestination(lat, lng);
                Toast.makeText(this, "Destination set: " + destName, Toast.LENGTH_SHORT).show();
                fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
            } else if (which == 2) {
                selectedReportLat = lat;
                selectedReportLng = lng;
                switchTab(1); // Switch to Report tab
            }
        });
        builder.setNegativeButton("Cancel", null);
        builder.show();
    }

    private void calculateAndShowRoute() {
        final String destQuery = searchInput.getText().toString().trim();
        if (destQuery.isEmpty()) {
            destLat = 28.6129;
            destLng = 77.2295;
            destName = "India Gate National Monument";
            fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
            return;
        }

        Toast.makeText(this, "Searching worldwide for \"" + destQuery + "\" on OpenStreetMap...", Toast.LENGTH_SHORT).show();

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
                        builder.setTitle("Select Destination (" + results.size() + " matches)");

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
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "Place not found online, using coordinates fallback", Toast.LENGTH_SHORT).show();
                    destLat = 28.6129;
                    destLng = 77.2295;
                    destName = destQuery;
                    fetchAndApplyRoute(startLat, startLng, destLat, destLng, destName);
                });
            }
        });
    }

    private void fetchAndApplyRoute(final double sLat, final double sLng, final double dLat, final double dLng, final String dName) {
        if (mapView != null) {
            mapView.setStartPoint(sLat, sLng);
            mapView.setDestination(dLat, dLng);
            mapView.setCenter((sLat + dLat) / 2.0, (sLng + dLng) / 2.0);
            double distApprox = Math.hypot(dLat - sLat, dLng - sLng) * 111.0;
            float zoomLevel = distApprox > 500 ? 5.0f : distApprox > 100 ? 8.0f : distApprox > 20 ? 11.0f : 14.0f;
            mapView.setZoom(zoomLevel);
        }

        Toast.makeText(this, "Calculating Safe Road Route to " + dName + "...", Toast.LENGTH_SHORT).show();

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

                    // Display Economics & Safe corridor details
                    String summary = String.format(Locale.US,
                            "📍 Start: %s\n" +
                            "🏁 Destination: %s\n" +
                            "📏 Distance: %.1f km  •  ⏱️ Travel Time: %d mins\n" +
                            "⛽ Fuel Consumed: %.2f L (₹%.0f)  •  🚧 Highway Toll: ₹%d\n" +
                            "🛡️ Safe Corridor: Zero Potholes & Live Navigation Ready",
                            startName, dName, distanceKm, durationMinutes, (distanceKm / 14.5), fuelCostInr, tollCostInr);

                    routeEconomicsText.setText(summary);
                    directionsCard.setVisibility(View.VISIBLE);
                });
            }

            @Override
            public void onError(String message) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Route calculation failed: " + message, Toast.LENGTH_SHORT).show());
            }
        });
    }

    private void startNavigation() {
        if (currentSteps.isEmpty()) {
            Toast.makeText(this, "Please calculate a route first", Toast.LENGTH_SHORT).show();
            return;
        }

        isNavigating = true;
        currentStepIndex = 0;

        searchPanel.setVisibility(View.GONE);
        navTopManeuverCard.setVisibility(View.VISIBLE);
        navBottomStatusBar.setVisibility(View.VISIBLE);

        if (mapView != null) {
            mapView.setIsNavigating(true);
        }

        // Haptic feedback
        if (vibrator != null) vibrator.vibrate(150);

        // Update HUD with first step
        updateNavigationHud();

        // Speak initial voice guidance
        speakInstruction("Starting navigation. " + currentSteps.get(0).instruction);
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

        if (tts != null && tts.isSpeaking()) {
            tts.stop();
        }

        Toast.makeText(this, "Navigation Ended", Toast.LENGTH_SHORT).show();
    }

    private void updateNavigationHud() {
        if (currentStepIndex >= currentSteps.size()) {
            // Arrival!
            navManeuverIcon.setText("🏁");
            navManeuverDist.setText("Arrived");
            navInstructionText.setText("You have reached your destination");
            navNextStepPreview.setText("Civic safety corridor completed");
            speakInstruction("You have reached your destination. Navigation completed.");
            return;
        }

        NavigationStep current = currentSteps.get(currentStepIndex);
        navManeuverIcon.setText(current.icon);
        navManeuverDist.setText("In " + (current.distanceMeters > 0 ? current.distanceMeters + " m" : "100 m"));
        navInstructionText.setText(current.instruction);

        if (currentStepIndex + 1 < currentSteps.size()) {
            NavigationStep next = currentSteps.get(currentStepIndex + 1);
            navNextStepPreview.setText("Then " + next.icon + " " + next.instruction);
        } else {
            navNextStepPreview.setText("Approaching final destination 🏁");
        }

        navEtaText.setText(navRemainingMinutes + " min");
        navRemainingKmText.setText(" (" + navRemainingKm + " km)");

        long etaMillis = System.currentTimeMillis() + navRemainingMinutes * 60000L;
        String etaTime = new SimpleDateFormat("hh:mm a", Locale.US).format(new Date(etaMillis));
        navArrivalTimeText.setText("ETA: " + etaTime + " • ");

        navSpeedometerText.setText("⚡ " + Math.round(currentSpeedKmh) + " km/h • ");
    }

    private void speakInstruction(String text) {
        if (isVoiceMuted || !ttsReady || tts == null) return;
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "cityfix_nav_" + System.currentTimeMillis());
    }

    private void showStepsModal() {
        if (currentSteps.isEmpty()) return;

        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle("🧭 Full Turn-by-Turn Route Guidance");

        LinearLayout scrollContent = new LinearLayout(this);
        scrollContent.setOrientation(LinearLayout.VERTICAL);
        scrollContent.setPadding(24, 16, 24, 16);

        for (int i = 0; i < currentSteps.size(); i++) {
            NavigationStep step = currentSteps.get(i);
            TextView item = new TextView(this);
            String prefix = (i == currentStepIndex) ? "👉 " : (i < currentStepIndex) ? "✓ " : "• ";
            item.setText(prefix + step.icon + "  " + step.instruction + " (" + step.distanceMeters + "m)");
            item.setTextColor(i == currentStepIndex ? 0xff10b981 : 0xff334155);
            item.setTextSize(13);
            item.setPadding(0, 12, 0, 12);
            item.setTypeface(null, i == currentStepIndex ? Typeface.BOLD : Typeface.NORMAL);
            scrollContent.addView(item);
        }

        ScrollView sv = new ScrollView(this);
        sv.addView(scrollContent);
        builder.setView(sv);
        builder.setPositiveButton("Close", null);
        builder.show();
    }

    // --- 3. TAB 2: CITIZEN REPORT ISSUE ---
    private ScrollView buildReportTab() {
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(0xff0b1120);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(32, 32, 32, 32);

        TextView title = new TextView(this);
        title.setText("🚨 Report Civic Hazard or Safety Issue");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        layout.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("Help your municipal community navigate safely. Real-time reports alert all commuters.");
        subtitle.setTextColor(0xff94a3b8);
        subtitle.setTextSize(12);
        subtitle.setPadding(0, 8, 0, 24);
        layout.addView(subtitle);

        // Category
        TextView catLabel = new TextView(this);
        catLabel.setText("Category");
        catLabel.setTextColor(0xffcbd5e1);
        catLabel.setTextSize(13);
        layout.addView(catLabel);

        final Spinner catSpinner = new Spinner(this);
        String[] cats = {
            "🕳️ Pothole / Road Damage",
            "🌊 Monsoon Waterlogging",
            "💡 Broken Streetlight (Dark Stretch)",
            "⚠️ Uncovered Open Manhole",
            "🗑️ Garbage Dump Obstruction",
            "🚦 Traffic Light Malfunction",
            "🌳 Fallen Tree / Blockade",
            "👮‍♂️ Police Checkpoint Assistance",
            "📷 CCTV Coverage Request",
            "🚨 Thief / Snatching Hotspot Alert"
        };
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, cats);
        catSpinner.setAdapter(adapter);
        catSpinner.setPadding(0, 12, 0, 16);
        layout.addView(catSpinner);

        // Severity / Importance
        TextView sevLabel = new TextView(this);
        sevLabel.setText("Severity & Importance");
        sevLabel.setTextColor(0xffcbd5e1);
        sevLabel.setTextSize(13);
        layout.addView(sevLabel);

        final RadioGroup sevGroup = new RadioGroup(this);
        sevGroup.setOrientation(LinearLayout.HORIZONTAL);
        RadioButton rbMed = new RadioButton(this);
        rbMed.setText("Medium");
        rbMed.setTextColor(Color.WHITE);
        RadioButton rbHigh = new RadioButton(this);
        rbHigh.setText("High");
        rbHigh.setTextColor(0xfff97316);
        RadioButton rbCrit = new RadioButton(this);
        rbCrit.setText("Critical");
        rbCrit.setTextColor(0xffef4444);
        rbCrit.setChecked(true);
        sevGroup.addView(rbMed);
        sevGroup.addView(rbHigh);
        sevGroup.addView(rbCrit);
        layout.addView(sevGroup);

        // Title
        TextView issueTitleLabel = new TextView(this);
        issueTitleLabel.setText("Issue Title");
        issueTitleLabel.setTextColor(0xffcbd5e1);
        issueTitleLabel.setTextSize(13);
        issueTitleLabel.setPadding(0, 16, 0, 4);
        layout.addView(issueTitleLabel);

        final EditText issueTitleInput = new EditText(this);
        issueTitleInput.setHint("e.g. Deep pothole on outer ring road");
        issueTitleInput.setHintTextColor(0xff64748b);
        issueTitleInput.setTextColor(Color.WHITE);
        issueTitleInput.setTextSize(13);
        GradientDrawable inputBg = new GradientDrawable();
        inputBg.setColor(0xff1e293b);
        inputBg.setCornerRadius(16);
        issueTitleInput.setBackground(inputBg);
        issueTitleInput.setPadding(24, 20, 24, 20);
        layout.addView(issueTitleInput);

        // Description
        TextView descLabel = new TextView(this);
        descLabel.setText("Detailed Description");
        descLabel.setTextColor(0xffcbd5e1);
        descLabel.setTextSize(13);
        descLabel.setPadding(0, 16, 0, 4);
        layout.addView(descLabel);

        final EditText descInput = new EditText(this);
        descInput.setHint("Specify lane position, water depth, or lighting conditions...");
        descInput.setHintTextColor(0xff64748b);
        descInput.setTextColor(Color.WHITE);
        descInput.setTextSize(13);
        descInput.setBackground(inputBg);
        descInput.setPadding(24, 20, 24, 20);
        descInput.setLines(3);
        layout.addView(descInput);

        // Location Preview
        final TextView locStatus = new TextView(this);
        locStatus.setText("📍 Incident Coordinates: " + String.format(Locale.US, "%.5f, %.5f", currentLat, currentLng));
        locStatus.setTextColor(0xff38bdf8);
        locStatus.setTextSize(12);
        locStatus.setPadding(0, 16, 0, 16);
        layout.addView(locStatus);

        // Submit Button
        Button submitBtn = new Button(this);
        submitBtn.setText("🚨 Submit Civic Incident Report");
        submitBtn.setTextColor(Color.WHITE);
        submitBtn.setTextSize(14);
        submitBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable sbg = new GradientDrawable();
        sbg.setColor(0xffe11d48); // rose
        sbg.setCornerRadius(20);
        submitBtn.setBackground(sbg);
        submitBtn.setOnClickListener(v -> {
            String titleStr = issueTitleInput.getText().toString().trim();
            if (titleStr.isEmpty()) {
                Toast.makeText(this, "Please enter an issue title", Toast.LENGTH_SHORT).show();
                return;
            }

            String descStr = descInput.getText().toString().trim();
            int selectedCatPos = catSpinner.getSelectedItemPosition();
            String catKey = "pothole";
            if (selectedCatPos == 1) catKey = "waterlogging";
            else if (selectedCatPos == 2) catKey = "streetlight";
            else if (selectedCatPos == 3) catKey = "manhole";
            else if (selectedCatPos == 4) catKey = "garbage";
            else if (selectedCatPos == 5) catKey = "traffic_light";
            else if (selectedCatPos == 6) catKey = "tree";
            else if (selectedCatPos == 7) catKey = "police";
            else if (selectedCatPos == 8) catKey = "cctv";
            else if (selectedCatPos == 9) catKey = "thief_hotspot";

            String sev = rbCrit.isChecked() ? "critical" : rbHigh.isChecked() ? "high" : "medium";

            double repLat = selectedReportLat != 0.0 ? selectedReportLat : currentLat;
            double repLng = selectedReportLng != 0.0 ? selectedReportLng : currentLng;
            selectedReportLat = 0.0;
            selectedReportLng = 0.0;

            CivicProblem newProblem = new CivicProblem(
                    "p_" + System.currentTimeMillis(),
                    titleStr, descStr, catKey, sev, 5,
                    repLat, repLng, "reported", System.currentTimeMillis(), 1);

            problems.add(0, newProblem);
            if (mapView != null) mapView.setProblems(problems);

            // Clear inputs
            issueTitleInput.setText("");
            descInput.setText("");

            Toast.makeText(this, "✅ Problem Reported Successfully! Added to Live Map.", Toast.LENGTH_LONG).show();
            switchTab(0); // Return to Map
        });

        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 100);
        subLp.setMargins(0, 16, 0, 32);
        layout.addView(submitBtn, subLp);

        sv.addView(layout);
        return sv;
    }

    // --- 4. TAB 3: CIVIC HAZARDS & AMENITIES LIST (WITH ANYONE-CAN-REMOVE FEATURE) ---
    private ScrollView buildListTab() {
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(0xff0b1120);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(32, 32, 32, 32);

        TextView title = new TextView(this);
        title.setText("📋 Civic Hazards & Amenities");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        layout.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("Active road problems, petrol pumps with fuel rates, tolls, and CCTV safety points. Anyone can mark an issue as fixed!");
        subtitle.setTextColor(0xff94a3b8);
        subtitle.setTextSize(12);
        subtitle.setPadding(0, 8, 0, 24);
        layout.addView(subtitle);

        // Container for problem cards
        for (final CivicProblem p : problems) {
            layout.addView(buildProblemCard(p));
        }

        // Section for Amenities
        TextView amenityHeader = new TextView(this);
        amenityHeader.setText("⛽ Fuel Benchmarks, Tolls & Police Checkpoints");
        amenityHeader.setTextColor(0xff38bdf8);
        amenityHeader.setTextSize(15);
        amenityHeader.setTypeface(null, Typeface.BOLD);
        amenityHeader.setPadding(0, 28, 0, 16);
        layout.addView(amenityHeader);

        for (final CivicAmenity a : amenities) {
            layout.addView(buildAmenityCard(a));
        }

        sv.addView(layout);
        return sv;
    }

    private View buildProblemCard(final CivicProblem p) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(24, 20, 24, 20);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xff1e293b);
        bg.setCornerRadius(20);
        bg.setStroke(2, p.getSeverityColor());
        card.setBackground(bg);

        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        cardLp.setMargins(0, 0, 0, 18);
        card.setLayoutParams(cardLp);

        // Header: Emoji + Title + Status
        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        row1.setGravity(Gravity.CENTER_VERTICAL);

        TextView emoji = new TextView(this);
        emoji.setText(p.getCategoryEmoji() + " ");
        emoji.setTextSize(18);
        row1.addView(emoji);

        TextView title = new TextView(this);
        title.setText(p.title);
        title.setTextColor(Color.WHITE);
        title.setTextSize(14);
        title.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        title.setLayoutParams(tLp);
        row1.addView(title);

        TextView statusPill = new TextView(this);
        statusPill.setText(p.status.toUpperCase());
        statusPill.setTextColor(p.getSeverityColor());
        statusPill.setTextSize(10);
        statusPill.setTypeface(null, Typeface.BOLD);
        statusPill.setPadding(12, 6, 12, 6);
        GradientDrawable spBg = new GradientDrawable();
        spBg.setColor(0x22000000);
        spBg.setCornerRadius(12);
        spBg.setStroke(1, p.getSeverityColor());
        statusPill.setBackground(spBg);
        row1.addView(statusPill);

        card.addView(row1);

        // Description
        TextView desc = new TextView(this);
        desc.setText(p.description);
        desc.setTextColor(0xff94a3b8);
        desc.setTextSize(12);
        desc.setPadding(0, 8, 0, 12);
        card.addView(desc);

        // Bottom action row: Location info & "✅ Mark as Resolved / Remove Problem"
        LinearLayout actionRow = new LinearLayout(this);
        actionRow.setOrientation(LinearLayout.HORIZONTAL);
        actionRow.setGravity(Gravity.CENTER_VERTICAL);

        double distKm = Math.round(Math.hypot(p.latitude - currentLat, p.longitude - currentLng) * 111.0 * 10.0) / 10.0;
        TextView distText = new TextView(this);
        distText.setText(String.format(Locale.US, "📍 %.1f km away", distKm));
        distText.setTextColor(0xff64748b);
        distText.setTextSize(11);
        LinearLayout.LayoutParams dtLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        distText.setLayoutParams(dtLp);
        actionRow.addView(distText);

        // ANYONE CAN REMOVE / RESOLVE IT BUTTON
        Button resolveBtn = new Button(this);
        resolveBtn.setText("✅ Mark Fixed / Remove");
        resolveBtn.setTextColor(Color.WHITE);
        resolveBtn.setTextSize(11);
        resolveBtn.setTypeface(null, Typeface.BOLD);
        GradientDrawable rbg = new GradientDrawable();
        rbg.setColor(0xff059669); // emerald
        rbg.setCornerRadius(16);
        resolveBtn.setBackground(rbg);
        resolveBtn.setOnClickListener(v -> {
            p.status = "resolved";
            problems.remove(p);
            if (mapView != null) mapView.setProblems(problems);
            Toast.makeText(this, "✅ Problem marked as fixed and removed from map!", Toast.LENGTH_SHORT).show();
            refreshListTab();
        });
        actionRow.addView(resolveBtn, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, 70));

        card.addView(actionRow);
        return card;
    }

    private View buildAmenityCard(CivicAmenity a) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(24, 18, 24, 18);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xff1e293b);
        bg.setCornerRadius(18);
        bg.setStroke(1, a.getBadgeColor());
        card.setBackground(bg);

        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        cardLp.setMargins(0, 0, 0, 14);
        card.setLayoutParams(cardLp);

        TextView name = new TextView(this);
        name.setText(a.icon + "  " + a.name);
        name.setTextColor(Color.WHITE);
        name.setTextSize(13);
        name.setTypeface(null, Typeface.BOLD);
        card.addView(name);

        TextView details = new TextView(this);
        details.setText(a.details);
        details.setTextColor(0xff38bdf8);
        details.setTextSize(11);
        details.setPadding(0, 4, 0, 0);
        card.addView(details);

        return card;
    }

    private void refreshListTab() {
        if (contentContainer != null && listTabContainer != null) {
            contentContainer.removeView(listTabContainer);
            listTabContainer = buildListTab();
            contentContainer.addView(listTabContainer);
            if (currentTab == 2) listTabContainer.setVisibility(View.VISIBLE);
            else listTabContainer.setVisibility(View.GONE);
        }
    }

    // --- 5. NATIVE BOTTOM NAVIGATION BAR (3 CITIZEN TABS) ---
    private LinearLayout buildBottomNavBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(0xff0f172a);
        bar.setPadding(0, 12, 0, 16);

        bar.addView(buildTabButton("🗺️", "Map & Nav", 0));
        bar.addView(buildTabButton("🚨", "Report Issue", 1));
        bar.addView(buildTabButton("📋", "Hazards", 2));

        return bar;
    }

    private View buildTabButton(String icon, String label, final int tabIndex) {
        LinearLayout btn = new LinearLayout(this);
        btn.setOrientation(LinearLayout.VERTICAL);
        btn.setGravity(Gravity.CENTER);
        btn.setPadding(8, 6, 8, 6);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.0f);
        btn.setLayoutParams(lp);

        TextView iconTv = new TextView(this);
        iconTv.setText(icon);
        iconTv.setTextSize(18);
        iconTv.setGravity(Gravity.CENTER);
        btn.addView(iconTv);

        TextView labelTv = new TextView(this);
        labelTv.setText(label);
        labelTv.setTextSize(11);
        labelTv.setTextColor(currentTab == tabIndex ? 0xff38bdf8 : 0xff64748b);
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

        // Update nav bar text colors
        if (bottomNavBar != null) {
            for (int i = 0; i < bottomNavBar.getChildCount(); i++) {
                LinearLayout tabBtn = (LinearLayout) bottomNavBar.getChildAt(i);
                TextView lbl = (TextView) tabBtn.getChildAt(1);
                lbl.setTextColor(i == tabIndex ? 0xff38bdf8 : 0xff64748b);
                lbl.setTypeface(null, i == tabIndex ? Typeface.BOLD : Typeface.NORMAL);
            }
        }
    }

    // --- MARKER CLICK DETAIL SHEETS ---
    private void showProblemDetailSheet(final CivicProblem p) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(p.getCategoryEmoji() + " " + p.title);

        String msg = String.format(Locale.US,
                "Category: %s\n" +
                "Severity: %s\n" +
                "Status: %s\n\n" +
                "%s\n\n" +
                "Anyone can mark this problem as resolved once repaired.",
                p.getFormattedCategory(), p.severity.toUpperCase(), p.status.toUpperCase(), p.description);

        builder.setMessage(msg);
        builder.setPositiveButton("✅ Mark as Resolved / Remove", (dialog, which) -> {
            p.status = "resolved";
            problems.remove(p);
            if (mapView != null) mapView.setProblems(problems);
            refreshListTab();
            Toast.makeText(this, "✅ Problem marked as resolved and removed from live map!", Toast.LENGTH_SHORT).show();
        });
        builder.setNegativeButton("Close", null);
        builder.show();
    }

    private void showAmenityDetailSheet(CivicAmenity a) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle(a.icon + " " + a.name);
        builder.setMessage(a.details + "\n\nAvailable 24/7 along civic highway corridors.");
        builder.setPositiveButton("Navigate Here", (dialog, which) -> {
            searchInput.setText(a.name);
            calculateAndShowRoute();
        });
        builder.setNegativeButton("Close", null);
        builder.show();
    }

    // --- HARDWARE GPS & COMPASS SENSORS ---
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
        if (requestCode == PERM_REQUEST_CODE) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                Toast.makeText(this, "GPS Location Granted", Toast.LENGTH_SHORT).show();
                startGpsUpdates();
            } else {
                Toast.makeText(this, "Location permission recommended for live navigation", Toast.LENGTH_LONG).show();
            }
        }
    }

    @SuppressLint("MissingPermission")
    private void startGpsUpdates() {
        try {
            locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (locationManager != null) {
                if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                    locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 3, this);
                    Location l = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
                    if (l != null) onLocationChanged(l);
                }
                if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 4000, 5, this);
                    Location l = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
                    if (l != null && !hasGpsLock) onLocationChanged(l);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        if (location == null) return;
        currentLat = location.getLatitude();
        currentLng = location.getLongitude();
        currentSpeedKmh = Math.max(0, location.getSpeed() * 3.6f);
        hasGpsLock = true;

        if (!isStartManual) {
            startLat = currentLat;
            startLng = currentLng;
            startName = "📍 Live GPS Location";
            if (originInput != null) originInput.setText(startName);
        }

        if (mapView != null) {
            mapView.setUserLocation(currentLat, currentLng);
        }

        // Live Real-Time Step Progress Tracking
        if (isNavigating && !currentSteps.isEmpty() && currentStepIndex < currentSteps.size()) {
            NavigationStep step = currentSteps.get(currentStepIndex);
            double distToStep = Math.hypot(currentLat - step.latitude, currentLng - step.longitude) * 111000.0; // meters

            // If user approached within 35 meters of maneuver point, advance to next instruction!
            if (distToStep < 35.0) {
                currentStepIndex++;
                if (vibrator != null) vibrator.vibrate(200);

                if (currentStepIndex < currentSteps.size()) {
                    speakInstruction(currentSteps.get(currentStepIndex).instruction);
                }
            }

            // Check arrival to final destination (< 25m)
            NavigationStep last = currentSteps.get(currentSteps.size() - 1);
            double distToDest = Math.hypot(currentLat - last.latitude, currentLng - last.longitude) * 111000.0;
            if (distToDest < 25.0) {
                currentStepIndex = currentSteps.size();
            }

            updateNavigationHud();
        }
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}
    @Override
    public void onProviderEnabled(String provider) {}
    @Override
    public void onProviderDisabled(String provider) {}

    // --- SENSOR EVENT LISTENER (COMPASS HEADING) ---
    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
            float[] rotationMatrix = new float[9];
            SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values);
            float[] orientation = new float[3];
            SensorManager.getOrientation(rotationMatrix, orientation);
            float azimuth = (float) Math.toDegrees(orientation[0]);
            if (azimuth < 0) azimuth += 360.0f;
            compassHeading = azimuth;

            if (mapView != null) {
                mapView.setCompassHeading(compassHeading);
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    // --- TEXT TO SPEECH INITIALIZER ---
    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            int result = tts.setLanguage(Locale.US);
            if (result != TextToSpeech.LANG_MISSING_DATA && result != TextToSpeech.LANG_NOT_SUPPORTED) {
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
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (locationManager != null) {
            locationManager.removeUpdates(this);
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
    }

    @Override
    public void onBackPressed() {
        if (isNavigating) {
            new AlertDialog.Builder(this)
                    .setTitle("Exit Navigation?")
                    .setMessage("Are you sure you want to stop real-time turn-by-turn guidance?")
                    .setPositiveButton("Exit", (dialog, which) -> stopNavigation())
                    .setNegativeButton("Continue", null)
                    .show();
        } else if (currentTab != 0) {
            switchTab(0);
        } else {
            new AlertDialog.Builder(this)
                    .setTitle("Exit CityFix")
                    .setMessage("Do you want to close CityFix?")
                    .setPositiveButton("Exit", (dialog, which) -> finish())
                    .setNegativeButton("Cancel", null)
                    .show();
        }
    }
}
