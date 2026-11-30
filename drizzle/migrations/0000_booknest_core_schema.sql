CREATE TYPE public.app_role AS ENUM ('customer','provider','admin');
CREATE TYPE public.account_status AS ENUM ('Active','Suspended','Pending Approval');
CREATE TYPE public.booking_status AS ENUM ('Pending','Confirmed','In Progress','Completed','Rejected','Cancelled','No-show');
CREATE TYPE public.payment_status AS ENUM ('Paid','Pay at venue','Refunded','Unpaid','Failed');
CREATE TYPE public.moderation_state AS ENUM ('Live','Hidden','Flagged');
CREATE TYPE public.report_status AS ENUM ('Open','Resolved','Dismissed');
CREATE TYPE public.case_kind AS ENUM ('cancellation','refund_request');
CREATE TYPE public.case_status AS ENUM ('Pending Review','With Provider','Provider Responded','Approved','Rejected','Refunded','Closed');
CREATE TYPE public.reschedule_status AS ENUM ('Pending','Approved','Declined','Withdrawn');

CREATE TABLE public.user_profiles (
 id uuid PRIMARY KEY,email text NOT NULL UNIQUE,full_name text NOT NULL DEFAULT '',status public.account_status NOT NULL DEFAULT 'Active',
 phone text NOT NULL DEFAULT '',city text NOT NULL DEFAULT '',zip text NOT NULL DEFAULT '',bio text NOT NULL DEFAULT '',avatar_url text NOT NULL DEFAULT '',avatar_alt text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_profiles TO authenticated;
GRANT UPDATE (full_name,phone,city,zip,bio,avatar_url,avatar_alt) ON public.user_profiles TO authenticated;
GRANT ALL ON public.user_profiles TO service_role;
CREATE TABLE public.user_roles (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,role public.app_role NOT NULL);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
CREATE TABLE public.legacy_user_map (
 legacy_user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,auth_user_id uuid UNIQUE,email text NOT NULL,legacy_role public.app_role NOT NULL,linked_at timestamptz,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.legacy_user_map TO service_role;
CREATE INDEX legacy_user_map_email_idx ON public.legacy_user_map(lower(email));
CREATE TABLE public.categories(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL UNIQUE,sort_order integer NOT NULL DEFAULT 0,is_active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.categories TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
CREATE TABLE public.providers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL UNIQUE,user_id uuid UNIQUE REFERENCES public.user_profiles(id) ON DELETE SET NULL,name text NOT NULL,
 headline text NOT NULL DEFAULT '',business text NOT NULL DEFAULT '',location text NOT NULL DEFAULT '',image_url text NOT NULL DEFAULT '',image_alt text NOT NULL DEFAULT '',
 rating numeric(3,2) NOT NULL DEFAULT 0,review_count integer NOT NULL DEFAULT 0,years_experience integer NOT NULL DEFAULT 0,bookings_done integer NOT NULL DEFAULT 0,
 reply_minutes integer NOT NULL DEFAULT 30,bio text NOT NULL DEFAULT '',categories text[] NOT NULL DEFAULT ARRAY[]::text[],work_days integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],buffer_minutes integer NOT NULL DEFAULT 15,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.providers TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.providers TO authenticated;
GRANT ALL ON public.providers TO service_role;
CREATE TABLE public.provider_availability (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
 day_of_week integer NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),enabled boolean NOT NULL DEFAULT true,start_time text NOT NULL DEFAULT '09:00',end_time text NOT NULL DEFAULT '17:00',UNIQUE(provider_id,day_of_week)
);
GRANT SELECT ON public.provider_availability TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.provider_availability TO authenticated;
GRANT ALL ON public.provider_availability TO service_role;
CREATE TABLE public.services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL UNIQUE,provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,title text NOT NULL,category text NOT NULL,
 description text NOT NULL DEFAULT '',price numeric(10,2) NOT NULL DEFAULT 0,duration_min integer NOT NULL DEFAULT 60,image_url text NOT NULL DEFAULT '',image_alt text NOT NULL DEFAULT '',
 rating numeric(3,2) NOT NULL DEFAULT 0,review_count integer NOT NULL DEFAULT 0,next_available text NOT NULL DEFAULT '',location text NOT NULL DEFAULT '',featured boolean NOT NULL DEFAULT false,
 tags text[] NOT NULL DEFAULT ARRAY[]::text[],is_active boolean NOT NULL DEFAULT true,moderation public.moderation_state NOT NULL DEFAULT 'Live',flag_reason text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.services TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
CREATE SEQUENCE public.booking_code_seq START 4900;
GRANT USAGE,SELECT ON SEQUENCE public.booking_code_seq TO authenticated,service_role;
CREATE TABLE public.bookings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL UNIQUE DEFAULT ('bk-'||nextval('public.booking_code_seq')::text),service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
 provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,customer_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,customer_name text NOT NULL DEFAULT '',customer_email text NOT NULL DEFAULT '',
 slot_date date NOT NULL,slot_time text NOT NULL,duration_min integer NOT NULL DEFAULT 60,price numeric(10,2) NOT NULL DEFAULT 0,status public.booking_status NOT NULL DEFAULT 'Pending',payment public.payment_status NOT NULL DEFAULT 'Pay at venue',
 reviewed boolean NOT NULL DEFAULT false,note text NOT NULL DEFAULT '',cancel_reason text NOT NULL DEFAULT '',stripe_session_id text,stripe_payment_intent_id text,stripe_customer_id text,amount_paid numeric(10,2),booking_fee numeric(10,2) NOT NULL DEFAULT 0,
 paid_at timestamptz,receipt_no text,promo_code text,discount_amount numeric(10,2) NOT NULL DEFAULT 0,refund_amount numeric(10,2) NOT NULL DEFAULT 0,refund_percent integer NOT NULL DEFAULT 0,
 refunded_at timestamptz,stripe_refund_id text,refund_state text NOT NULL DEFAULT 'none',reschedule_count integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
CREATE UNIQUE INDEX bookings_slot_unique ON public.bookings(provider_id,slot_date,slot_time) WHERE status NOT IN ('Cancelled','Rejected');
CREATE INDEX bookings_customer_idx ON public.bookings(customer_id);
CREATE INDEX bookings_provider_idx ON public.bookings(provider_id);
CREATE TABLE public.reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),booking_id uuid UNIQUE REFERENCES public.bookings(id) ON DELETE SET NULL,service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
 provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,author_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,author_name text NOT NULL DEFAULT '',author_image text NOT NULL DEFAULT '',
 author_alt text NOT NULL DEFAULT '',rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),body text NOT NULL DEFAULT '',helpful integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO anon,authenticated;
GRANT DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
CREATE TABLE public.reported_content (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),target_type text NOT NULL CHECK(target_type IN ('service','review','user')),target_id uuid NOT NULL,
 reporter_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,reason text NOT NULL DEFAULT '',status public.report_status NOT NULL DEFAULT 'Open',created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.reported_content TO authenticated;
GRANT ALL ON public.reported_content TO service_role;
CREATE TABLE public.audit_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL DEFAULT '',at timestamptz NOT NULL DEFAULT now(),actor_name text NOT NULL DEFAULT 'System',actor_role text NOT NULL DEFAULT 'system',action text NOT NULL,
 target text NOT NULL DEFAULT '',category text NOT NULL DEFAULT 'Settings',severity text NOT NULL DEFAULT 'info',ip text NOT NULL DEFAULT '—'
);
GRANT SELECT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
CREATE TABLE public.conversations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL DEFAULT 'direct' CHECK(kind IN ('direct','complaint')),subject text NOT NULL DEFAULT '',
 user_a uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,user_b uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
 admin_thread boolean NOT NULL DEFAULT false,last_message_at timestamptz NOT NULL DEFAULT now(),created_at timestamptz NOT NULL DEFAULT now(),CHECK(user_a<>user_b)
);
GRANT SELECT ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
CREATE UNIQUE INDEX conversations_pair_kind ON public.conversations(LEAST(user_a,user_b),GREATEST(user_a,user_b),kind);
CREATE TABLE public.messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
 sender_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,body text NOT NULL CHECK(char_length(btrim(body)) BETWEEN 1 AND 2000),read_at timestamptz,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
CREATE TABLE public.promo_codes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL,provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
 service_id uuid REFERENCES public.services(id) ON DELETE CASCADE,percent_off integer NOT NULL CHECK(percent_off BETWEEN 1 AND 100),starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,
 max_uses integer NOT NULL CHECK(max_uses>=1),used_count integer NOT NULL DEFAULT 0,is_active boolean NOT NULL DEFAULT true,created_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),CHECK(ends_at>starts_at),CHECK(used_count>=0)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.promo_codes TO authenticated;
GRANT ALL ON public.promo_codes TO service_role;
CREATE UNIQUE INDEX promo_codes_code_unique ON public.promo_codes(upper(code));
CREATE TABLE public.promo_redemptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),promo_id uuid NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
 booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,customer_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
 discount_amount numeric(10,2) NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.promo_redemptions TO authenticated;
GRANT ALL ON public.promo_redemptions TO service_role;
CREATE TABLE public.booking_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,customer_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
 provider_id uuid REFERENCES public.providers(id) ON DELETE SET NULL,kind public.case_kind NOT NULL,status public.case_status NOT NULL DEFAULT 'Pending Review',
 reason_category text NOT NULL DEFAULT 'Other',reason_detail text NOT NULL DEFAULT '',refund_percent integer NOT NULL DEFAULT 0,refund_amount numeric(10,2) NOT NULL DEFAULT 0,
 admin_note text NOT NULL DEFAULT '',forwarded_at timestamptz,provider_opinion text NOT NULL DEFAULT '',provider_responded_at timestamptz,decided_at timestamptz,created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.booking_cases TO authenticated;
GRANT ALL ON public.booking_cases TO service_role;
CREATE UNIQUE INDEX booking_cases_one_open_refund ON public.booking_cases(booking_id) WHERE kind='refund_request' AND status IN ('Pending Review','With Provider','Provider Responded');
CREATE TABLE public.booking_reschedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,customer_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
 provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,old_slot_date date NOT NULL,old_slot_time text NOT NULL,new_slot_date date NOT NULL,new_slot_time text NOT NULL,
 reason text NOT NULL DEFAULT '',status public.reschedule_status NOT NULL DEFAULT 'Pending',provider_note text NOT NULL DEFAULT '',created_at timestamptz NOT NULL DEFAULT now(),decided_at timestamptz
);
GRANT SELECT ON public.booking_reschedules TO authenticated;
GRANT ALL ON public.booking_reschedules TO service_role;
CREATE UNIQUE INDEX booking_reschedules_one_pending ON public.booking_reschedules(booking_id) WHERE status='Pending';
CREATE UNIQUE INDEX bookings_receipt_no_unique ON public.bookings(receipt_no) WHERE receipt_no IS NOT NULL;
CREATE INDEX services_provider_idx ON public.services(provider_id);
CREATE INDEX services_category_idx ON public.services(category);
CREATE INDEX availability_provider_idx ON public.provider_availability(provider_id);
CREATE INDEX reviews_service_idx ON public.reviews(service_id);
CREATE INDEX audit_log_at_idx ON public.audit_log(at DESC);
CREATE INDEX conversations_last_message_idx ON public.conversations(last_message_at DESC);
CREATE INDEX messages_conversation_idx ON public.messages(conversation_id,created_at);

CREATE OR REPLACE FUNCTION public.current_profile_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT COALESCE((SELECT legacy_user_id FROM public.legacy_user_map WHERE auth_user_id=auth.uid() LIMIT 1),auth.uid()) $$;
REVOKE ALL ON FUNCTION public.current_profile_id() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.current_profile_id() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.role_for_profile(p_profile_id uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT COALESCE((SELECT ur.role::text FROM public.legacy_user_map m JOIN public.user_roles ur ON ur.user_id=m.auth_user_id WHERE m.legacy_user_id=p_profile_id LIMIT 1),(SELECT legacy_role::text FROM public.legacy_user_map WHERE legacy_user_id=p_profile_id LIMIT 1),(SELECT role::text FROM public.user_roles WHERE user_id=p_profile_id LIMIT 1)) $$;
REVOKE ALL ON FUNCTION public.role_for_profile(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.role_for_profile(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.current_app_role() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT role::text FROM public.user_roles WHERE user_id=auth.uid() LIMIT 1 $$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT COALESCE((SELECT role='admin'::public.app_role FROM public.user_roles WHERE user_id=auth.uid() LIMIT 1),false) $$;
CREATE OR REPLACE FUNCTION public.my_provider_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT id FROM public.providers WHERE user_id=public.current_profile_id() LIMIT 1 $$;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE v_role public.app_role; v_name text; BEGIN IF NEW.email IS NULL THEN RETURN NEW; END IF; IF EXISTS(SELECT 1 FROM public.legacy_user_map WHERE lower(email)=lower(NEW.email)) OR EXISTS(SELECT 1 FROM public.user_profiles WHERE lower(email)=lower(NEW.email)) THEN RETURN NEW; END IF; v_role:=CASE WHEN NEW.raw_user_meta_data->>'role'='provider' THEN 'provider'::public.app_role ELSE 'customer'::public.app_role END; v_name:=COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name',''),split_part(NEW.email,'@',1)); INSERT INTO public.user_profiles(id,email,full_name,status,avatar_url) VALUES(NEW.id,NEW.email,v_name,CASE WHEN v_role='provider' THEN 'Pending Approval'::public.account_status ELSE 'Active'::public.account_status END,COALESCE(NEW.raw_user_meta_data->>'avatar_url','')) ON CONFLICT(id) DO NOTHING; INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,v_role) ON CONFLICT(user_id) DO NOTHING; IF v_role='provider' THEN INSERT INTO public.providers(code,user_id,name,headline,business) VALUES('prov-'||substr(replace(NEW.id::text,'-',''),1,8),NEW.id,v_name,'New provider',v_name) ON CONFLICT(code) DO NOTHING; END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.write_audit(p_actor_name text,p_actor_role text,p_action text,p_target text,p_category text,p_severity text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ INSERT INTO public.audit_log(code,actor_name,actor_role,action,target,category,severity) VALUES('au-'||substr(replace(gen_random_uuid()::text,'-',''),1,6),p_actor_name,p_actor_role,p_action,p_target,p_category,p_severity) $$;
CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.conversations c WHERE c.id=p_conversation_id AND (c.user_a=public.current_profile_id() OR c.user_b=public.current_profile_id() OR (c.admin_thread AND public.is_admin()))) $$;
CREATE OR REPLACE FUNCTION public.touch_conversation_on_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE public.conversations SET last_message_at=NEW.created_at WHERE id=NEW.conversation_id; RETURN NEW; END $$;

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_user_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reported_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_reschedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_owner_read ON public.user_roles FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_admin());
CREATE POLICY profiles_read ON public.user_profiles FOR SELECT TO authenticated USING(id=public.current_profile_id() OR public.is_admin());
CREATE POLICY profiles_update_own ON public.user_profiles FOR UPDATE TO authenticated USING(id=public.current_profile_id()) WITH CHECK(id=public.current_profile_id());
CREATE POLICY profiles_admin_update ON public.user_profiles FOR UPDATE TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY categories_public_read ON public.categories FOR SELECT TO public USING(true);
CREATE POLICY categories_admin_insert ON public.categories FOR INSERT TO authenticated WITH CHECK(public.is_admin());
CREATE POLICY categories_admin_update ON public.categories FOR UPDATE TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY categories_admin_delete ON public.categories FOR DELETE TO authenticated USING(public.is_admin());
CREATE POLICY providers_public_read ON public.providers FOR SELECT TO public USING(true);
CREATE POLICY providers_owner_update ON public.providers FOR UPDATE TO authenticated USING(user_id=public.current_profile_id()) WITH CHECK(user_id=public.current_profile_id());
CREATE POLICY providers_admin_all ON public.providers FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY availability_public_read ON public.provider_availability FOR SELECT TO public USING(true);
CREATE POLICY availability_owner_all ON public.provider_availability FOR ALL TO authenticated USING(provider_id=public.my_provider_id()) WITH CHECK(provider_id=public.my_provider_id());
CREATE POLICY services_public_read ON public.services FOR SELECT TO public USING(is_active AND moderation<>'Hidden');
CREATE POLICY services_owner_select ON public.services FOR SELECT TO authenticated USING(provider_id=public.my_provider_id());
CREATE POLICY services_owner_insert ON public.services FOR INSERT TO authenticated WITH CHECK(provider_id=public.my_provider_id());
CREATE POLICY services_owner_update ON public.services FOR UPDATE TO authenticated USING(provider_id=public.my_provider_id()) WITH CHECK(provider_id=public.my_provider_id());
CREATE POLICY services_owner_delete ON public.services FOR DELETE TO authenticated USING(provider_id=public.my_provider_id());
CREATE POLICY services_admin_all ON public.services FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY bookings_customer_read ON public.bookings FOR SELECT TO authenticated USING(customer_id=public.current_profile_id());
CREATE POLICY bookings_provider_read ON public.bookings FOR SELECT TO authenticated USING(provider_id=public.my_provider_id());
CREATE POLICY bookings_admin_read ON public.bookings FOR SELECT TO authenticated USING(public.is_admin());
CREATE POLICY reviews_public_read ON public.reviews FOR SELECT TO public USING(true);
CREATE POLICY reviews_admin_delete ON public.reviews FOR DELETE TO authenticated USING(public.is_admin());
CREATE POLICY reports_insert_own ON public.reported_content FOR INSERT TO authenticated WITH CHECK(reporter_id=public.current_profile_id());
CREATE POLICY reports_select_own ON public.reported_content FOR SELECT TO authenticated USING(reporter_id=public.current_profile_id());
CREATE POLICY reports_admin_all ON public.reported_content FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY audit_admin_read ON public.audit_log FOR SELECT TO authenticated USING(public.is_admin());
CREATE POLICY conversations_member_read ON public.conversations FOR SELECT TO authenticated USING(user_a=public.current_profile_id() OR user_b=public.current_profile_id() OR (admin_thread AND public.is_admin()));
CREATE POLICY messages_member_read ON public.messages FOR SELECT TO authenticated USING(public.is_conversation_member(conversation_id));
CREATE POLICY messages_member_insert ON public.messages FOR INSERT TO authenticated WITH CHECK(sender_id=public.current_profile_id() AND public.is_conversation_member(conversation_id));
CREATE POLICY messages_member_update ON public.messages FOR UPDATE TO authenticated USING(public.is_conversation_member(conversation_id) AND sender_id<>public.current_profile_id()) WITH CHECK(public.is_conversation_member(conversation_id) AND sender_id<>public.current_profile_id());
CREATE POLICY promo_codes_admin_all ON public.promo_codes FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE POLICY promo_redemptions_admin_read ON public.promo_redemptions FOR SELECT TO authenticated USING(public.is_admin());
CREATE POLICY cases_customer_read ON public.booking_cases FOR SELECT TO authenticated USING(customer_id=public.current_profile_id());
CREATE POLICY cases_provider_read ON public.booking_cases FOR SELECT TO authenticated USING(provider_id=public.my_provider_id() AND forwarded_at IS NOT NULL);
CREATE POLICY cases_admin_read ON public.booking_cases FOR SELECT TO authenticated USING(public.is_admin());
CREATE POLICY reschedules_customer_read ON public.booking_reschedules FOR SELECT TO authenticated USING(customer_id=public.current_profile_id());
CREATE POLICY reschedules_provider_read ON public.booking_reschedules FOR SELECT TO authenticated USING(provider_id=public.my_provider_id());
CREATE POLICY reschedules_admin_read ON public.booking_reschedules FOR SELECT TO authenticated USING(public.is_admin());
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER touch_conversation_after_message AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.touch_conversation_on_message();
INSERT INTO public.categories(name,sort_order) VALUES('Massage & Spa',1),('Home Cleaning',2),('Tutoring',3),('Personal Training',4),('Hair & Beauty',5),('Pet Care',6),('Photography',7) ON CONFLICT(name) DO NOTHING;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.messages; ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations; ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_reschedules; END IF; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE POLICY service_images_public_read ON storage.objects FOR SELECT TO public USING(bucket_id='service-images');
CREATE POLICY service_images_owner_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='service-images' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY service_images_owner_update ON storage.objects FOR UPDATE TO authenticated USING(bucket_id='service-images' AND (storage.foldername(name))[1]=auth.uid()::text) WITH CHECK(bucket_id='service-images' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY service_images_owner_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='service-images' AND (storage.foldername(name))[1]=auth.uid()::text);