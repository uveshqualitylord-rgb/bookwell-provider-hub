CREATE OR REPLACE FUNCTION public.link_legacy_user(p_auth_user_id uuid,p_email text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer; old_id uuid; old_role public.app_role;
BEGIN
 IF p_auth_user_id IS NULL OR NULLIF(btrim(p_email),'') IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','identity_required'); END IF;
 SELECT count(*) INTO n FROM public.legacy_user_map WHERE lower(email)=lower(btrim(p_email)) AND auth_user_id IS NULL;
 IF n=0 THEN RETURN jsonb_build_object('ok',true,'linked',EXISTS(SELECT 1 FROM public.legacy_user_map WHERE auth_user_id=p_auth_user_id)); END IF;
 IF n<>1 THEN RETURN jsonb_build_object('ok',false,'reason','ambiguous_email'); END IF;
 SELECT legacy_user_id,legacy_role INTO old_id,old_role FROM public.legacy_user_map WHERE lower(email)=lower(btrim(p_email)) AND auth_user_id IS NULL FOR UPDATE;
 UPDATE public.legacy_user_map SET auth_user_id=p_auth_user_id,linked_at=now() WHERE legacy_user_id=old_id AND auth_user_id IS NULL;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','identity_changed'); END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(p_auth_user_id,old_role) ON CONFLICT(user_id) DO UPDATE SET role=EXCLUDED.role;
 RETURN jsonb_build_object('ok',true,'linked',true);
END $$;
REVOKE ALL ON FUNCTION public.link_legacy_user(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.link_legacy_user(uuid,text) TO service_role;

REVOKE ALL ON FUNCTION public.write_audit(text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.write_audit(text,text,text,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.get_taken_slots(p_from date,p_to date) RETURNS TABLE(provider_code text,slot_date date,slot_time text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.code,b.slot_date,b.slot_time FROM public.bookings b JOIN public.providers p ON p.id=b.provider_id WHERE b.status NOT IN ('Cancelled','Rejected') AND b.slot_date BETWEEN p_from AND p_to
$$;
GRANT EXECUTE ON FUNCTION public.get_taken_slots(date,date) TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.create_booking(p_service_id uuid,p_slot_date date,p_slot_time text,p_note text,p_provider_id uuid DEFAULT NULL,p_promo_code text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u public.user_profiles%ROWTYPE; s public.services%ROWTYPE; pr uuid; b public.bookings%ROWTYPE; promo public.promo_codes%ROWTYPE; discount numeric(10,2):=0; reason text;
BEGIN
 SELECT * INTO u FROM public.user_profiles WHERE id=public.current_profile_id();
 IF u.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_authenticated'); END IF;
 IF u.status<>'Active' THEN RETURN jsonb_build_object('ok',false,'reason','account_inactive'); END IF;
 IF public.current_app_role()<>'customer' THEN RETURN jsonb_build_object('ok',false,'reason','customer_only'); END IF;
 SELECT * INTO s FROM public.services WHERE id=p_service_id AND is_active AND moderation='Live';
 IF s.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','service_not_found'); END IF;
 pr:=COALESCE(p_provider_id,s.provider_id);
 IF NOT EXISTS(SELECT 1 FROM public.providers WHERE id=pr AND (id=s.provider_id OR s.category=ANY(categories))) THEN RETURN jsonb_build_object('ok',false,'reason','provider_not_found'); END IF;
 IF NULLIF(btrim(p_promo_code),'') IS NOT NULL THEN
  SELECT * INTO promo FROM public.promo_codes WHERE upper(code)=upper(btrim(p_promo_code)) FOR UPDATE;
  IF promo.id IS NULL OR NOT promo.is_active OR promo.provider_id<>pr OR (promo.service_id IS NOT NULL AND promo.service_id<>s.id) OR now()<promo.starts_at OR now()>promo.ends_at OR promo.used_count>=promo.max_uses THEN
   RETURN jsonb_build_object('ok',false,'reason','promo_invalid');
  END IF;
  IF EXISTS(SELECT 1 FROM public.promo_redemptions WHERE promo_id=promo.id AND customer_id=u.id) THEN RETURN jsonb_build_object('ok',false,'reason','promo_already_used'); END IF;
  discount:=round(s.price*promo.percent_off/100.0,2);
 END IF;
 BEGIN
  INSERT INTO public.bookings(service_id,provider_id,customer_id,customer_name,customer_email,slot_date,slot_time,duration_min,price,booking_fee,promo_code,discount_amount,status,payment,note)
  VALUES(s.id,pr,u.id,u.full_name,u.email,p_slot_date,p_slot_time,s.duration_min,s.price,4,promo.code,discount,'Pending','Unpaid',COALESCE(p_note,'')) RETURNING * INTO b;
 EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'reason','slot_taken'); END;
 IF promo.id IS NOT NULL THEN
  UPDATE public.promo_codes SET used_count=used_count+1 WHERE id=promo.id;
  INSERT INTO public.promo_redemptions(promo_id,booking_id,customer_id,discount_amount) VALUES(promo.id,b.id,u.id,discount);
 END IF;
 PERFORM public.write_audit(u.full_name,'customer','Created booking request',b.code,'Booking','info');
 RETURN jsonb_build_object('ok',true,'id',b.id,'code',b.code);
END $$;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid,date,text,text,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_booking_status(p_booking_id uuid,p_status public.booking_status,p_reason text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.user_profiles%ROWTYPE; b public.bookings%ROWTYPE; role_name text; allowed boolean:=false;
BEGIN
 SELECT * INTO r FROM public.user_profiles WHERE id=public.current_profile_id(); SELECT * INTO b FROM public.bookings WHERE id=p_booking_id;
 IF r.id IS NULL OR b.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 role_name:=public.current_app_role();
 IF role_name='admin' OR (role_name='provider' AND b.provider_id=public.my_provider_id()) OR (role_name='customer' AND b.customer_id=r.id AND b.status IN ('Pending','Confirmed') AND p_status='Cancelled') THEN allowed:=true; END IF;
 IF NOT allowed THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 BEGIN UPDATE public.bookings SET status=p_status,payment=CASE WHEN p_status IN ('Cancelled','Rejected') AND payment='Paid' THEN 'Refunded'::public.payment_status ELSE payment END,cancel_reason=CASE WHEN p_status='Cancelled' THEN COALESCE(p_reason,'') ELSE cancel_reason END WHERE id=b.id;
 EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'reason','slot_taken'); END;
 PERFORM public.write_audit(r.full_name,role_name,'Set booking status to '||p_status::text,b.code,'Booking','info'); RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.set_booking_status(uuid,public.booking_status,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_user_status(p_user_id uuid,p_status public.account_status,p_is_approval boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 UPDATE public.user_profiles SET status=p_status WHERE id=p_user_id;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.set_user_status(uuid,public.account_status,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_review(p_booking_id uuid,p_rating integer,p_body text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u public.user_profiles%ROWTYPE; b public.bookings%ROWTYPE;
BEGIN
 SELECT * INTO u FROM public.user_profiles WHERE id=public.current_profile_id(); SELECT * INTO b FROM public.bookings WHERE id=p_booking_id;
 IF u.id IS NULL OR b.id IS NULL OR b.customer_id<>u.id OR public.current_app_role()<>'customer' THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF b.status<>'Completed' THEN RETURN jsonb_build_object('ok',false,'reason','not_completed'); END IF;
 IF b.reviewed THEN RETURN jsonb_build_object('ok',false,'reason','already_reviewed'); END IF;
 INSERT INTO public.reviews(booking_id,service_id,provider_id,author_id,author_name,author_image,rating,body) VALUES(b.id,b.service_id,b.provider_id,u.id,u.full_name,u.avatar_url,p_rating,COALESCE(p_body,''));
 UPDATE public.bookings SET reviewed=true WHERE id=b.id;
 UPDATE public.services SET rating=(SELECT round(avg(rating),2) FROM public.reviews WHERE service_id=b.service_id),review_count=(SELECT count(*) FROM public.reviews WHERE service_id=b.service_id) WHERE id=b.service_id;
 UPDATE public.providers SET rating=(SELECT round(avg(rating),2) FROM public.reviews WHERE provider_id=b.provider_id),review_count=(SELECT count(*) FROM public.reviews WHERE provider_id=b.provider_id) WHERE id=b.provider_id;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.submit_review(uuid,integer,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.report_content(p_target_type text,p_target_id uuid,p_reason text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u public.user_profiles%ROWTYPE;
BEGIN
 SELECT * INTO u FROM public.user_profiles WHERE id=public.current_profile_id(); IF u.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_authenticated'); END IF;
 INSERT INTO public.reported_content(target_type,target_id,reporter_id,reason) VALUES(p_target_type,p_target_id,u.id,COALESCE(p_reason,''));
 IF p_target_type='service' THEN UPDATE public.services SET moderation='Flagged',flag_reason=COALESCE(NULLIF(p_reason,''),flag_reason) WHERE id=p_target_id AND moderation='Live'; END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.report_content(text,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.moderate_service(p_service_id uuid,p_state public.moderation_state) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 UPDATE public.services SET moderation=p_state,flag_reason=CASE WHEN p_state='Live' THEN '' ELSE flag_reason END WHERE id=p_service_id;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.moderate_service(uuid,public.moderation_state) TO authenticated;

CREATE OR REPLACE FUNCTION public.analytics_daily_bookings() RETURNS TABLE(day text,bookings bigint,cancelled bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT to_char(d::date,'Mon FMDD'),count(b.id),count(b.id) FILTER(WHERE b.status IN ('Cancelled','Rejected')) FROM generate_series(CURRENT_DATE-15,CURRENT_DATE,interval '1 day') d LEFT JOIN public.bookings b ON b.slot_date=d::date WHERE public.is_admin() GROUP BY d ORDER BY d
$$;
CREATE OR REPLACE FUNCTION public.analytics_category_volume() RETURNS TABLE(category text,bookings bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT s.category,count(b.id) FROM public.services s LEFT JOIN public.bookings b ON b.service_id=s.id WHERE public.is_admin() GROUP BY s.category ORDER BY count(b.id) DESC,s.category
$$;
GRANT EXECUTE ON FUNCTION public.analytics_daily_bookings() TO authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_category_volume() TO authenticated;

CREATE OR REPLACE FUNCTION public.start_conversation(p_other_user_id uuid,p_kind text DEFAULT 'direct',p_subject text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE me uuid:=public.current_profile_id(); my_role text; other_role text; kind_name text:=COALESCE(NULLIF(p_kind,''),'direct'); thread boolean:=false; conversation_id uuid;
BEGIN
 my_role:=public.role_for_profile(me); other_role:=public.role_for_profile(p_other_user_id);
 IF me IS NULL OR p_other_user_id IS NULL OR p_other_user_id=me THEN RETURN jsonb_build_object('ok',false,'reason','invalid_recipient'); END IF;
 IF my_role='customer' AND other_role='provider' OR my_role='provider' AND other_role='customer' THEN kind_name:='direct';
 ELSIF my_role IN ('provider','admin') AND other_role='admin' OR my_role='admin' AND other_role='provider' THEN thread:=true;
 ELSIF my_role='customer' AND other_role='admin' AND kind_name='complaint' THEN thread:=true;
 ELSIF my_role='admin' AND other_role='customer' AND kind_name='complaint' THEN thread:=true;
 ELSE RETURN jsonb_build_object('ok',false,'reason','not_allowed'); END IF;
 SELECT id INTO conversation_id FROM public.conversations WHERE LEAST(user_a,user_b)=LEAST(me,p_other_user_id) AND GREATEST(user_a,user_b)=GREATEST(me,p_other_user_id) AND kind=kind_name LIMIT 1;
 IF conversation_id IS NULL THEN INSERT INTO public.conversations(kind,subject,user_a,user_b,admin_thread) VALUES(kind_name,COALESCE(p_subject,''),me,p_other_user_id,thread) RETURNING id INTO conversation_id; END IF;
 RETURN jsonb_build_object('ok',true,'conversation_id',conversation_id);
END $$;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.list_admin_contacts() RETURNS TABLE(id uuid,full_name text,avatar_url text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.id,p.full_name,p.avatar_url FROM public.user_profiles p WHERE public.role_for_profile(p.id)='admin' ORDER BY p.created_at LIMIT 1 $$;
CREATE OR REPLACE FUNCTION public.conversation_participants(p_conversation_id uuid) RETURNS TABLE(id uuid,full_name text,avatar_url text,role text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.id,p.full_name,p.avatar_url,public.role_for_profile(p.id) FROM public.conversations c JOIN public.user_profiles p ON p.id IN (c.user_a,c.user_b) WHERE c.id=p_conversation_id AND public.is_conversation_member(p_conversation_id) $$;
GRANT EXECUTE ON FUNCTION public.list_admin_contacts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.conversation_participants(uuid) TO authenticated;