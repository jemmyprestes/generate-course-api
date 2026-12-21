-- ISOLATED TEST PROJECT ONLY. Schema copied without users or application data.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
CREATE TABLE public.certificates (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, course_id uuid NOT NULL, student_name text NOT NULL, certificate_code text NOT NULL, score integer NOT NULL, issued_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.course_generation_jobs (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, course_id uuid, topic text NOT NULL, status text DEFAULT 'pending'::text NOT NULL, total_modules integer DEFAULT 0 NOT NULL, completed_modules integer DEFAULT 0 NOT NULL, current_step text, error_message text, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, request_data jsonb, course_plan jsonb, generated_modules jsonb DEFAULT '[]'::jsonb NOT NULL, processing_started_at timestamp with time zone, completed_at timestamp with time zone, processing_module integer, module_started_at timestamp with time zone, processing_token uuid, planning_token uuid, planning_started_at timestamp with time zone);
CREATE TABLE public.course_progress (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, course_id uuid NOT NULL, completed_modules jsonb DEFAULT '[]'::jsonb NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.course_test_keys (id uuid DEFAULT gen_random_uuid() NOT NULL, test_id text NOT NULL, answers jsonb NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.course_tests (id uuid DEFAULT gen_random_uuid() NOT NULL, test_id text NOT NULL, course_topic text NOT NULL, questions jsonb, answers jsonb NOT NULL, total_questions integer DEFAULT 10 NOT NULL, passing_score integer DEFAULT 70 NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, course_id uuid, user_id uuid, score integer, passed boolean DEFAULT false NOT NULL, passed_at timestamp with time zone, attempts integer DEFAULT 0);
CREATE TABLE public.courses (id uuid DEFAULT gen_random_uuid() NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, user_id uuid NOT NULL, title text NOT NULL, description text, content jsonb NOT NULL, status text DEFAULT 'draft'::text NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.profiles (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, full_name text, phone_country_code text, phone text, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_certificate_code_key UNIQUE (certificate_code);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_pkey PRIMARY KEY (id);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_user_course_unique UNIQUE (user_id, course_id);
ALTER TABLE public.course_generation_jobs ADD CONSTRAINT course_generation_jobs_pkey PRIMARY KEY (id);
ALTER TABLE public.course_generation_jobs ADD CONSTRAINT course_generation_jobs_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'planning'::text, 'generating'::text, 'processing'::text, 'completed'::text, 'failed'::text])));
ALTER TABLE public.course_progress ADD CONSTRAINT course_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.course_test_keys ADD CONSTRAINT "Name: course_test_keys_pkey" PRIMARY KEY (id);
ALTER TABLE public.course_tests ADD CONSTRAINT course_tests_pkey PRIMARY KEY (id);
ALTER TABLE public.course_tests ADD CONSTRAINT course_tests_test_id_key UNIQUE (test_id);
ALTER TABLE public.courses ADD CONSTRAINT courses_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.certificates ADD CONSTRAINT certificates_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.course_generation_jobs ADD CONSTRAINT course_generation_jobs_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE public.course_generation_jobs ADD CONSTRAINT course_generation_jobs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.course_progress ADD CONSTRAINT course_progress_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.course_progress ADD CONSTRAINT course_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.courses ADD CONSTRAINT courses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX course_generation_jobs_user_created_idx ON public.course_generation_jobs USING btree (user_id, created_at);
CREATE OR REPLACE FUNCTION public.claim_course_generation_job(p_job_id uuid, p_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  v_claimed boolean := false;
BEGIN
  UPDATE public.course_generation_jobs
  SET
    status = 'processing',
    processing_started_at = now(),
    updated_at = now(),
    current_step = 'A iniciar geração'
  WHERE id = p_job_id
    AND user_id = p_user_id
    AND status = 'pending'
  RETURNING true INTO v_claimed;

  RETURN COALESCE(v_claimed, false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_course_plan(p_job_id uuid, p_user_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_token uuid;
begin
  update public.course_generation_jobs as j
  set
    planning_token = pg_catalog.gen_random_uuid(),
    planning_started_at = now(),
    updated_at = now(),
    current_step = 'A planear o curso'
  where j.id = p_job_id
    and j.user_id = p_user_id
    and j.status = 'processing'
    and j.course_plan is null
    and j.completed_modules = 0
    and j.processing_module is null
    and (
      j.planning_token is null
      or j.planning_started_at is null
      or j.planning_started_at < now() - interval '5 minutes'
    )
  returning j.planning_token into v_token;

  return v_token;
end;
$function$;

CREATE OR REPLACE FUNCTION public.claim_next_course_module(p_job_id uuid, p_user_id uuid)
 RETURNS TABLE(module_number integer, claim_token uuid)
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  RETURN QUERY
  UPDATE public.course_generation_jobs AS j
  SET
    processing_module = j.completed_modules + 1,
    processing_token = gen_random_uuid(),
    module_started_at = now(),
    updated_at = now(),
    current_step = 'A gerar módulo ' || (j.completed_modules + 1)
  WHERE j.id = p_job_id
    AND j.user_id = p_user_id
    AND j.status = 'processing'
    AND j.course_plan IS NOT NULL
    AND j.completed_modules < j.total_modules
    AND (
      j.processing_module IS NULL
      OR (
        j.module_started_at IS NOT NULL
        AND j.module_started_at < now() - interval '5 minutes'
      )
    )
  RETURNING
    j.processing_module,
    j.processing_token;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_course_module(p_job_id uuid, p_user_id uuid, p_module_number integer, p_module_data jsonb, p_claim_token uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  v_saved boolean := false;
BEGIN
  UPDATE public.course_generation_jobs AS j
  SET
    generated_modules =
      COALESCE(j.generated_modules, '[]'::jsonb)
      || jsonb_build_array(p_module_data),
    completed_modules = j.completed_modules + 1,
    processing_module = NULL,
    processing_token = NULL,
    module_started_at = NULL,
    current_step = 'Módulo ' || p_module_number || ' concluído',
    updated_at = now()
  WHERE j.id = p_job_id
    AND j.user_id = p_user_id
    AND j.status = 'processing'
    AND j.processing_module = p_module_number
    AND j.processing_token = p_claim_token
    AND p_claim_token IS NOT NULL
    AND j.completed_modules = p_module_number - 1
    AND p_module_data IS NOT NULL
    AND jsonb_typeof(p_module_data) = 'object'
  RETURNING true INTO v_saved;

  RETURN COALESCE(v_saved, false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_course_plan(p_job_id uuid, p_user_id uuid, p_claim_token uuid, p_plan jsonb, p_total_modules integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_saved boolean := false;
  v_module jsonb;
begin
  if p_claim_token is null
    or p_total_modules is null
    or p_total_modules not in (4, 6, 8, 10, 12)
    or p_plan is null
    or jsonb_typeof(p_plan) is distinct from 'object'
  then
    raise exception 'Parâmetros do plano inválidos';
  end if;

  if jsonb_typeof(p_plan->'modules') is distinct from 'array' then
    raise exception 'Plano sem lista de módulos';
  end if;

  if jsonb_array_length(p_plan->'modules') <> p_total_modules then
    raise exception 'Quantidade de módulos incorreta';
  end if;

  for v_module in
    select value from jsonb_array_elements(p_plan->'modules')
  loop
    if jsonb_typeof(v_module) is distinct from 'object'
      or jsonb_typeof(v_module->'lessons') is distinct from 'array'
    then
      raise exception 'Estrutura de módulo inválida';
    end if;

    if jsonb_array_length(v_module->'lessons') <> 3 then
      raise exception 'Cada módulo deve ter exatamente três aulas';
    end if;
  end loop;

  update public.course_generation_jobs as j
  set
    course_plan = p_plan,
    total_modules = p_total_modules,
    planning_token = null,
    planning_started_at = null,
    error_message = null,
    current_step = 'Plano concluído',
    updated_at = now()
  where j.id = p_job_id
    and j.user_id = p_user_id
    and j.status = 'processing'
    and j.course_plan is null
    and j.completed_modules = 0
    and j.processing_module is null
    and j.planning_token = p_claim_token
    and j.planning_started_at >= now() - interval '5 minutes'
  returning true into v_saved;

  return coalesce(v_saved, false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.course_request_identity(p_request jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'topic', lower(regexp_replace(btrim(coalesce(p_request->>'topic', '')), '\s+', ' ', 'g')),
    'level', coalesce(p_request->>'level', 'iniciante'),
    'modules', coalesce(p_request->>'modules', '6'),
    'goal', lower(regexp_replace(btrim(coalesce(p_request->>'goal', '')), '\s+', ' ', 'g')),
    'audience', lower(regexp_replace(btrim(coalesce(p_request->>'audience', '')), '\s+', ' ', 'g')),
    'style', coalesce(p_request->>'style', 'profissional')
  );
$function$;

CREATE OR REPLACE FUNCTION public.fail_course_generation_step(p_job_id uuid, p_user_id uuid, p_claim_token uuid, p_step text, p_error_message text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_saved boolean := false;
begin
  if p_claim_token is null
    or p_step is null
    or p_step not in ('planning', 'module')
  then
    return false;
  end if;

  update public.course_generation_jobs as j
  set
    status = 'failed',
    error_message = left(
      coalesce(p_error_message, 'Erro na geração'), 1000
    ),
    current_step = 'Geração interrompida; pode ser retomada',
    planning_token = null,
    planning_started_at = null,
    processing_module = null,
    processing_token = null,
    module_started_at = null,
    updated_at = now()
  where j.id = p_job_id
    and j.user_id = p_user_id
    and j.status = 'processing'
    and (
      (
        p_step = 'planning'
        and j.course_plan is null
        and j.planning_token = p_claim_token
        and j.planning_started_at >= now() - interval '5 minutes'
      )
      or
      (
        p_step = 'module'
        and j.processing_module is not null
        and j.processing_token = p_claim_token
        and j.module_started_at >= now() - interval '5 minutes'
      )
    )
  returning true into v_saved;

  return coalesce(v_saved, false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.finalize_course_generation_job(p_job_id uuid, p_user_id uuid, p_content jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_job public.course_generation_jobs%rowtype;
  v_course_id uuid;
  v_module jsonb;
begin
  select j.*
  into v_job
  from public.course_generation_jobs as j
  where j.id = p_job_id
    and j.user_id = p_user_id
  for update;

  if not found then
    raise exception 'Trabalho não encontrado';
  end if;

  if v_job.status = 'completed' then
    if v_job.course_id is null then
      raise exception 'Curso finalizado sem referência; verificar trabalho';
    end if;

    return v_job.course_id;
  end if;

  if v_job.status <> 'processing'
    or v_job.course_id is not null
    or v_job.planning_token is not null
    or v_job.processing_token is not null
    or v_job.processing_module is not null
  then
    raise exception 'Trabalho indisponível para finalização';
  end if;

  if v_job.course_plan is null
    or v_job.total_modules not in (4, 6, 8, 10, 12)
    or v_job.completed_modules <> v_job.total_modules
  then
    raise exception 'Geração ainda incompleta';
  end if;

  if jsonb_typeof(v_job.course_plan->'modules')
       is distinct from 'array'
    or jsonb_typeof(v_job.generated_modules)
       is distinct from 'array'
  then
    raise exception 'Estrutura dos módulos inválida';
  end if;

  if jsonb_array_length(v_job.course_plan->'modules')
       <> v_job.total_modules
    or jsonb_array_length(v_job.generated_modules)
       <> v_job.total_modules
  then
    raise exception 'Quantidade de módulos inconsistente';
  end if;

  for v_module in
    select value
    from jsonb_array_elements(v_job.generated_modules)
  loop
    if jsonb_typeof(v_module->'lessons') is distinct from 'array' then
      raise exception 'Módulo sem aulas';
    end if;

    if jsonb_array_length(v_module->'lessons') <> 3 then
      raise exception 'Módulo com quantidade incorreta de aulas';
    end if;
  end loop;

  if nullif(btrim(v_job.course_plan->>'title'), '') is null then
    raise exception 'Título do curso inválido';
  end if;

  if p_content is null
    or p_content = 'null'::jsonb
    or jsonb_typeof(p_content) not in ('object', 'string')
    or p_content in ('{}'::jsonb, '""'::jsonb)
  then
    raise exception 'Conteúdo final inválido';
  end if;

  insert into public.courses (
    user_id,
    title,
    description,
    content,
    status
  )
  values (
    v_job.user_id,
    v_job.course_plan->>'title',
    v_job.course_plan->>'description',
    p_content,
    'draft'
  )
  returning id into v_course_id;

  update public.course_generation_jobs
  set
    course_id = v_course_id,
    status = 'completed',
    current_step = 'Curso concluído',
    error_message = null,
    completed_at = now(),
    updated_at = now()
  where id = v_job.id;

  return v_course_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.resume_course_generation_job(p_job_id uuid, p_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_resumed boolean := false;
begin
  update public.course_generation_jobs as j
  set
    status = 'processing',
    error_message = null,
    planning_token = null,
    planning_started_at = null,
    processing_module = null,
    processing_token = null,
    module_started_at = null,
    processing_started_at = now(),
    current_step = 'A retomar geração',
    updated_at = now()
  where j.id = p_job_id
    and j.user_id = p_user_id
    and j.status = 'failed'
    and j.course_id is null
  returning true into v_resumed;

  return coalesce(v_resumed, false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.start_or_resume_course_generation(p_user_id uuid, p_request_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_job public.course_generation_jobs%rowtype;
  v_created boolean := false;
  v_identity jsonb;
begin
  if p_user_id is null
    or jsonb_typeof(p_request_data) is distinct from 'object'
    or nullif(btrim(p_request_data->>'topic'), '') is null
    or coalesce(p_request_data->>'modules', '') not in ('4','6','8','10','12')
  then
    raise exception 'Pedido de geração inválido';
  end if;

  -- Todas as chamadas desta função para o mesmo utilizador são serializadas.
  -- A segunda chamada espera pela transação da primeira e vê o trabalho criado.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 0)
  );

  v_identity := public.course_request_identity(p_request_data);

  select j.* into v_job
  from public.course_generation_jobs as j
  where j.user_id = p_user_id
    and j.request_data is not null
    and public.course_request_identity(j.request_data) = v_identity
    and (
      j.status in ('pending','processing','failed','planning','generating')
      or (
        j.status = 'completed'
        and exists (
          select 1 from public.courses as c
          where c.id = j.course_id and c.user_id = p_user_id
        )
      )
    )
  order by (j.status = 'completed') desc,
           j.completed_modules desc, j.created_at asc, j.id asc
  limit 1
  for update of j;

  if not found then
    insert into public.course_generation_jobs (
      user_id, topic, status, total_modules, completed_modules,
      current_step, request_data
    ) values (
      p_user_id, p_request_data->>'topic', 'pending',
      (p_request_data->>'modules')::integer, 0,
      'A aguardar planeamento', p_request_data
    ) returning * into v_job;
    v_created := true;
  end if;

  return jsonb_build_object(
    'success', true,
    'created', v_created,
    'reused', not v_created,
    'jobId', v_job.id,
    'courseId', v_job.course_id,
    'status', v_job.status,
    'totalModules', v_job.total_modules,
    'completedModules', v_job.completed_modules
  );
end;
$function$;


CREATE POLICY "Users can create own courses" ON public."courses" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete own courses" ON public."courses" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own courses" ON public."courses" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own courses" ON public."courses" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can create own progress" ON public."course_progress" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete own progress" ON public."course_progress" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own progress" ON public."course_progress" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own progress" ON public."course_progress" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can create own tests" ON public."course_tests" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete own tests" ON public."course_tests" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own tests" ON public."course_tests" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own tests" ON public."course_tests" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can create own certificates" ON public."certificates" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete own certificates" ON public."certificates" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own certificates" ON public."certificates" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own certificates" ON public."certificates" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can delete own profile" ON public."profiles" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can insert own profile" ON public."profiles" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can update own profile" ON public."profiles" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own profile" ON public."profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
CREATE POLICY "Users can view own generation jobs" ON public."course_generation_jobs" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.certificates FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.certificates TO service_role;
ALTER TABLE public.course_generation_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.course_generation_jobs FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.course_generation_jobs TO service_role;
ALTER TABLE public.course_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.course_progress FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.course_progress TO service_role;
ALTER TABLE public.course_test_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.course_test_keys FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.course_test_keys TO service_role;
ALTER TABLE public.course_tests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.course_tests FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.course_tests TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.courses FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.courses, public.course_generation_jobs, public.course_tests, public.certificates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.course_progress TO authenticated;
DO $$ DECLARE f record; BEGIN FOR f IN SELECT p.oid::regprocedure sig FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' LOOP EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated',f.sig); EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role',f.sig); END LOOP; END $$;
COMMIT;

