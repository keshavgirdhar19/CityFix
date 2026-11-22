-- =========================================================================
-- CITYFIX: Complete PostgreSQL & Supabase Database Schema
-- Version: 1.0.0
-- Tagline: Your City. Your Voice. Your Impact.
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USER PROFILES TABLE (Mirrored from Supabase auth.users or standalone)
CREATE TABLE IF NOT EXISTS public.users_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin', 'officer')),
    phone TEXT,
    avatar_url TEXT,
    ward TEXT DEFAULT 'Ward 101',
    points INTEGER DEFAULT 50 CHECK (points >= 0),
    badges JSONB DEFAULT '["first_responder"]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. MUNICIPAL DEPARTMENTS TABLE
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    head_officer TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    active_issues INTEGER DEFAULT 0,
    resolved_issues INTEGER DEFAULT 0,
    avg_resolution_hours NUMERIC(6, 2) DEFAULT 24.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. COMPLAINTS (PRIMARY CIVIC ISSUES) TABLE
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tracking_id TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES public.users_profile(id) ON DELETE SET NULL,
    user_name TEXT,
    user_avatar TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'pothole', 'garbage', 'streetlight', 'water_leakage', 'drainage',
        'traffic', 'damaged_road', 'accessibility', 'infrastructure', 'public_safety'
    )),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'in_progress', 'resolved', 'rejected')),
    lat NUMERIC(10, 7) NOT NULL,
    lng NUMERIC(10, 7) NOT NULL,
    address TEXT NOT NULL,
    ward TEXT NOT NULL,
    landmark TEXT,
    image_urls JSONB DEFAULT '[]'::jsonb,
    ai_analysis JSONB DEFAULT NULL,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    department_name TEXT,
    assigned_to UUID REFERENCES public.users_profile(id) ON DELETE SET NULL,
    assigned_officer_name TEXT,
    upvotes INTEGER DEFAULT 0,
    resolution_notes TEXT,
    resolution_images JSONB DEFAULT '[]'::jsonb,
    citizen_feedback_rating INTEGER CHECK (citizen_feedback_rating BETWEEN 1 AND 5),
    citizen_feedback_comment TEXT,
    is_duplicate BOOLEAN DEFAULT FALSE,
    duplicate_of_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 4. COMPLAINT PROGRESS & ACTIVITY TIMELINE
CREATE TABLE IF NOT EXISTS public.complaint_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users_profile(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL DEFAULT 'citizen',
    previous_status TEXT,
    new_status TEXT,
    comment TEXT NOT NULL,
    attachments JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. COMPLAINT UPVOTES (Preventing duplicate endorsements)
CREATE TABLE IF NOT EXISTS public.complaint_upvotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users_profile(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(complaint_id, user_id)
);

-- 6. COMMUNITY INITIATIVES & CLEANUP DRIVES
CREATE TABLE IF NOT EXISTS public.community_initiatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    ward TEXT NOT NULL,
    location_name TEXT NOT NULL,
    event_date TIMESTAMPTZ NOT NULL,
    target_volunteers INTEGER NOT NULL DEFAULT 20,
    registered_volunteers INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')),
    organizer_id UUID REFERENCES public.users_profile(id) ON DELETE SET NULL,
    organizer_name TEXT NOT NULL,
    image_url TEXT,
    points_reward INTEGER DEFAULT 150,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. VOLUNTEER REGISTRATIONS
CREATE TABLE IF NOT EXISTS public.initiative_volunteers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    initiative_id UUID NOT NULL REFERENCES public.community_initiatives(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users_profile(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    attended BOOLEAN DEFAULT FALSE,
    UNIQUE(initiative_id, user_id)
);

-- 8. AUDIT LOGS FOR ADMINISTRATIVE ACTIONS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users_profile(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. USER NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users_profile(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'status_change',
    link TEXT,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. INDEXES FOR HIGH-THROUGHPUT PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_complaints_tracking_id ON public.complaints(tracking_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status_ward ON public.complaints(status, ward);
CREATE INDEX IF NOT EXISTS idx_complaints_category_severity ON public.complaints(category, severity);
CREATE INDEX IF NOT EXISTS idx_complaints_coordinates ON public.complaints(lat, lng);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaint_updates_complaint ON public.complaint_updates(complaint_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- 11. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Read all complaints for transparency
CREATE POLICY "Complaints are viewable by everyone" ON public.complaints
    FOR SELECT USING (true);

-- Authenticated users can insert their complaints
CREATE POLICY "Authenticated users can submit complaints" ON public.complaints
    FOR INSERT WITH CHECK (true);

-- Users can update their own complaints if pending, or admins can update any
CREATE POLICY "Admins or owners can update complaints" ON public.complaints
    FOR UPDATE USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.users_profile WHERE id = auth.uid() AND role IN ('admin', 'officer'))
    );

-- Notifications viewable by recipient
CREATE POLICY "Users view own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

-- Audit logs only viewable by admins
CREATE POLICY "Admins view audit logs" ON public.audit_logs
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.users_profile WHERE id = auth.uid() AND role = 'admin')
    );

-- 12. INITIAL SEED DEPARTMENTS
INSERT INTO public.departments (name, code, description, head_officer, contact_email, contact_phone, active_issues, resolved_issues)
VALUES
    ('Road Maintenance & Infrastructure', 'RMI', 'Pothole remediation, road paving, sidewalk maintenance', 'Er. Rajesh Sharma', 'roads@cityfix.org', '+91 11 2345 6701', 42, 380),
    ('Sanitation & Solid Waste Management', 'SWM', 'Garbage collection, dumpster clearance, litter prevention', 'Dr. Sunita Varma', 'sanitation@cityfix.org', '+91 11 2345 6702', 28, 510),
    ('Electrical & Street Lighting Department', 'ESL', 'Streetlight repairs, dark spot mitigation, pole stabilization', 'Er. Amit Khurana', 'electric@cityfix.org', '+91 11 2345 6703', 19, 290),
    ('Jal Board / Water Supply Division', 'WSD', 'Pipeline leak detection, water pressure, contamination checks', 'Er. Neha Kapoor', 'water@cityfix.org', '+91 11 2345 6704', 15, 340),
    ('Drainage & Sewerage Board', 'DSB', 'Storm drain clearance, manhole repairs, monsoon desilting', 'Er. Vikram Malhotra', 'drainage@cityfix.org', '+91 11 2345 6705', 22, 215),
    ('Disaster Management & Civic Safety', 'DCS', 'Emergency hazards, tree falls, exposed wires', 'Col. R. S. Rathore', 'safety@cityfix.org', '+91 11 2345 6706', 7, 185)
ON CONFLICT (code) DO NOTHING;
