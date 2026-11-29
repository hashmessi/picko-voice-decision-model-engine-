-- Phase 1: 30-Minute Expiring Street-Truth Moat Schema for Picko (BhashaRoute)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'street_event_type') THEN
    CREATE TYPE public.street_event_type AS ENUM (
      'waterlogging',
      'bus_passed',
      'auto_surge',
      'traffic_jam'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'street_severity') THEN
    CREATE TYPE public.street_severity AS ENUM (
      'low',
      'medium',
      'high'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.street_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_code text NOT NULL CHECK (city_code IN ('MAA', 'BLR')),
  event_type public.street_event_type NOT NULL,
  location_text text NOT NULL CHECK (char_length(location_text) BETWEEN 2 AND 160),
  hub_id text,
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  severity public.street_severity NOT NULL DEFAULT 'medium',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
  CONSTRAINT street_reports_ttl_bounds CHECK (
    expires_at > created_at AND expires_at <= created_at + interval '45 minutes'
  )
);

CREATE INDEX IF NOT EXISTS idx_street_reports_active
  ON public.street_reports (city_code, expires_at DESC);

CREATE INDEX IF NOT EXISTS idx_street_reports_geo
  ON public.street_reports (city_code, lat, lng);

ALTER TABLE public.street_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read of active street reports" ON public.street_reports;
CREATE POLICY "Allow public read of active street reports"
  ON public.street_reports
  FOR SELECT
  USING (expires_at > now());

DROP POLICY IF EXISTS "Allow anonymous bounded street report inserts" ON public.street_reports;
CREATE POLICY "Allow anonymous bounded street report inserts"
  ON public.street_reports
  FOR INSERT
  WITH CHECK (
    city_code IN ('MAA', 'BLR')
    AND expires_at > now()
    AND expires_at <= now() + interval '35 minutes'
  );

CREATE OR REPLACE FUNCTION public.cleanup_expired_street_reports()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.street_reports
  WHERE expires_at <= now();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'street_reports'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.street_reports;
    END IF;
  END IF;
END
$$;
