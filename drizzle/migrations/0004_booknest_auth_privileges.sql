CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_name text; v_requested_provider boolean;
BEGIN
 IF NEW.email IS NULL THEN RETURN NEW; END IF;
 IF EXISTS(SELECT 1 FROM public.legacy_user_map WHERE lower(email)=lower(NEW.email)) OR EXISTS(SELECT 1 FROM public.user_profiles WHERE lower(email)=lower(NEW.email)) THEN RETURN NEW; END IF;
 v_requested_provider:=lower(COALESCE(NEW.raw_user_meta_data->>'requested_role',''))='provider';
 v_name:=COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name',''),NULLIF(NEW.raw_user_meta_data->>'name',''),split_part(NEW.email,'@',1));
 INSERT INTO public.user_profiles(id,email,full_name,status,avatar_url) VALUES(NEW.id,NEW.email,v_name,CASE WHEN v_requested_provider THEN 'Pending Approval'::public.account_status ELSE 'Active'::public.account_status END,COALESCE(NEW.raw_user_meta_data->>'avatar_url',NEW.raw_user_meta_data->>'picture','')) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'customer') ON CONFLICT(user_id) DO NOTHING;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.link_legacy_user(p_auth_user_id uuid,p_email text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer; old_id uuid; old_role public.app_role; profile_status public.account_status; assigned_role public.app_role;
BEGIN
 IF p_auth_user_id IS NULL OR NULLIF(btrim(p_email),'') IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','identity_required'); END IF;
 SELECT count(*) INTO n FROM public.legacy_user_map WHERE lower(email)=lower(btrim(p_email)) AND auth_user_id IS NULL;
 IF n=0 THEN RETURN jsonb_build_object('ok',true,'linked',EXISTS(SELECT 1 FROM public.legacy_user_map WHERE auth_user_id=p_auth_user_id)); END IF;
 IF n<>1 THEN RETURN jsonb_build_object('ok',false,'reason','ambiguous_email'); END IF;
 SELECT legacy_user_id,legacy_role INTO old_id,old_role FROM public.legacy_user_map WHERE lower(email)=lower(btrim(p_email)) AND auth_user_id IS NULL FOR UPDATE;
 SELECT status INTO profile_status FROM public.user_profiles WHERE id=old_id;
 UPDATE public.legacy_user_map SET auth_user_id=p_auth_user_id,linked_at=now() WHERE legacy_user_id=old_id AND auth_user_id IS NULL;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','identity_changed'); END IF;
 assigned_role:=CASE WHEN old_role='provider' AND profile_status='Pending Approval' THEN 'customer'::public.app_role ELSE old_role END;
 INSERT INTO public.user_roles(user_id,role) VALUES(p_auth_user_id,assigned_role) ON CONFLICT(user_id) DO UPDATE SET role=EXCLUDED.role;
 RETURN jsonb_build_object('ok',true,'linked',true);
END $$;
REVOKE ALL ON FUNCTION public.link_legacy_user(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.link_legacy_user(uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.set_user_status(p_user_id uuid,p_status public.account_status,p_is_approval boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE target public.user_profiles%ROWTYPE; auth_user_id uuid; current_role public.app_role;
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF p_status NOT IN ('Active','Suspended') THEN RETURN jsonb_build_object('ok',false,'reason','invalid_status'); END IF;
 SELECT * INTO target FROM public.user_profiles WHERE id=p_user_id FOR UPDATE;
 IF target.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 SELECT COALESCE((SELECT m.auth_user_id FROM public.legacy_user_map m WHERE m.legacy_user_id=p_user_id AND m.auth_user_id IS NOT NULL),p_user_id) INTO auth_user_id;
 SELECT role INTO current_role FROM public.user_roles WHERE user_id=auth_user_id;
 IF p_is_approval THEN
  IF target.status<>'Pending Approval' THEN RETURN jsonb_build_object('ok',false,'reason','not_pending'); END IF;
  IF p_status='Active' THEN
   IF current_role='admin' THEN RETURN jsonb_build_object('ok',false,'reason','invalid_approval_target'); END IF;
   INSERT INTO public.user_roles(user_id,role) VALUES(auth_user_id,'provider') ON CONFLICT(user_id) DO UPDATE SET role='provider';
   INSERT INTO public.providers(code,user_id,name,headline,business) VALUES('prov-'||substr(replace(gen_random_uuid()::text,'-',''),1,8),target.id,target.full_name,'New provider',target.full_name) ON CONFLICT(user_id) DO NOTHING;
  ELSE
   UPDATE public.user_roles SET role='customer' WHERE user_id=auth_user_id AND role='provider';
  END IF;
 END IF;
 UPDATE public.user_profiles SET status=p_status WHERE id=p_user_id;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.set_user_status(uuid,public.account_status,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_user_profiles() RETURNS TABLE(id uuid,email text,full_name text,status public.account_status,phone text,city text,zip text,bio text,avatar_url text,avatar_alt text,created_at timestamptz,role text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id,p.email,p.full_name,p.status,p.phone,p.city,p.zip,p.bio,p.avatar_url,p.avatar_alt,p.created_at,CASE WHEN p.status='Pending Approval' THEN 'provider' ELSE COALESCE(public.role_for_profile(p.id),'customer') END
 FROM public.user_profiles p WHERE public.is_admin() ORDER BY p.created_at DESC
$$;
GRANT EXECUTE ON FUNCTION public.admin_list_user_profiles() TO authenticated;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC,anon,authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

GRANT SELECT ON public.categories TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.categories TO authenticated;

GRANT SELECT ON public.user_profiles TO authenticated;
GRANT UPDATE(full_name,phone,city,zip,bio,avatar_url,avatar_alt) ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

GRANT SELECT ON public.providers TO anon,authenticated;
GRANT UPDATE(name,headline,business,location,image_url,image_alt,years_experience,bio,categories,work_days,buffer_minutes) ON public.providers TO authenticated;

GRANT SELECT ON public.provider_availability TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.provider_availability TO authenticated;

GRANT SELECT ON public.services TO anon,authenticated;
GRANT INSERT(code,provider_id,title,category,description,price,duration_min,image_url,image_alt,location,next_available) ON public.services TO authenticated;
GRANT UPDATE(title,category,description,price,duration_min,image_url,image_alt,next_available,location,tags,is_active) ON public.services TO authenticated;
GRANT DELETE ON public.services TO authenticated;

GRANT SELECT ON public.reviews TO anon,authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT ON public.booking_cases TO authenticated;
GRANT SELECT ON public.booking_reschedules TO authenticated;
GRANT SELECT ON public.audit_log TO authenticated;

GRANT SELECT ON public.reported_content TO authenticated;
GRANT UPDATE(status) ON public.reported_content TO authenticated;

GRANT SELECT ON public.conversations TO authenticated;
GRANT SELECT ON public.messages TO authenticated;
GRANT INSERT(conversation_id,sender_id,body) ON public.messages TO authenticated;
GRANT UPDATE(read_at) ON public.messages TO authenticated;

GRANT SELECT ON public.promo_codes TO authenticated;
GRANT UPDATE(is_active) ON public.promo_codes TO authenticated;
GRANT DELETE ON public.promo_codes TO authenticated;
GRANT SELECT ON public.promo_redemptions TO authenticated;

REVOKE ALL ON public.legacy_user_map FROM PUBLIC,anon,authenticated;
