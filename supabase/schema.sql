-- ============================================================================
-- AI 學習知識庫 (ai-learning-knowledge-hub)
-- Supabase PostgreSQL Schema & Row Level Security (RLS)
-- 安全原則：
--   1. 前端僅使用公開 Publishable Key，絕不暴露 service_role key
--   2. 存取金鑰僅以 Salted SHA-256 雜湊存於後端，並強制每 60 天輪替一次
--   3. ai_learn_access_keys / ai_learn_portal_config / ai_learn_audit_logs
--      全面啟用 RLS DENY ALL，僅允許 Edge Function (ai-learn-admin) 存取
--   4. ai_learn_notes / ai_learn_bookmarks 透過 app_metadata 授權 claims 控管
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_learn_access_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  key_hint text NOT NULL,
  key_salt text NOT NULL,
  key_hash text NOT NULL,
  scope text NOT NULL DEFAULT 'member'
    CHECK (scope = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text, 'viewer'::text])),
  department text NOT NULL DEFAULT 'AI 學習共學團隊',
  can_export boolean NOT NULL DEFAULT true,
  can_edit boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT true,
  enforce_expiry boolean NOT NULL DEFAULT true,
  rotated_from uuid REFERENCES public.ai_learn_access_keys(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 days'),
  usage_count integer NOT NULL DEFAULT 0,
  last_used_at timestamptz,
  created_by text NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_learn_access_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_learn_keys_deny_all" ON public.ai_learn_access_keys
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE IF NOT EXISTS public.ai_learn_portal_config (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by text NOT NULL DEFAULT 'system',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_learn_portal_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_learn_config_deny_all" ON public.ai_learn_portal_config
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE IF NOT EXISTS public.ai_learn_audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_label text NOT NULL,
  action text NOT NULL,
  target text,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_learn_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_learn_logs_deny_all" ON public.ai_learn_audit_logs
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE IF NOT EXISTS public.ai_learn_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_slug text NOT NULL DEFAULT 'ai-learning-assistant',
  slide_ref text NOT NULL DEFAULT '全書總覽',
  note_type text NOT NULL DEFAULT 'insight'
    CHECK (note_type = ANY (ARRAY['insight'::text, 'action'::text, 'prompt_exp'::text, 'question'::text])),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  author_label text NOT NULL DEFAULT '團隊成員',
  status text NOT NULL DEFAULT 'open'
    CHECK (status = ANY (ARRAY['open'::text, 'applied'::text, 'archived'::text])),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_learn_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_learn_notes_select" ON public.ai_learn_notes
  FOR SELECT TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true');
CREATE POLICY "ai_learn_notes_insert" ON public.ai_learn_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_can_edit') = 'true'
  );
CREATE POLICY "ai_learn_notes_update" ON public.ai_learn_notes
  FOR UPDATE TO authenticated
  USING (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_can_edit') = 'true'
  )
  WITH CHECK (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_can_edit') = 'true'
  );
CREATE POLICY "ai_learn_notes_delete" ON public.ai_learn_notes
  FOR DELETE TO authenticated
  USING (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_role') = 'admin'
  );

CREATE TABLE IF NOT EXISTS public.ai_learn_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_slug text NOT NULL DEFAULT 'ai-learning-assistant',
  item_key text NOT NULL,
  item_type text NOT NULL DEFAULT 'prompt'
    CHECK (item_type = ANY (ARRAY['prompt'::text, 'slide'::text, 'svg'::text])),
  item_title text NOT NULL,
  author_label text NOT NULL DEFAULT '團隊成員',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_slug, item_key, author_label)
);
ALTER TABLE public.ai_learn_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_learn_bookmarks_select" ON public.ai_learn_bookmarks
  FOR SELECT TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true');
CREATE POLICY "ai_learn_bookmarks_insert" ON public.ai_learn_bookmarks
  FOR INSERT TO authenticated
  WITH CHECK (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_can_edit') = 'true'
  );
CREATE POLICY "ai_learn_bookmarks_delete" ON public.ai_learn_bookmarks
  FOR DELETE TO authenticated
  USING (
    ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_authorized') = 'true'
    AND ((select auth.jwt()) -> 'app_metadata' ->> 'ai_learn_can_edit') = 'true'
  );
