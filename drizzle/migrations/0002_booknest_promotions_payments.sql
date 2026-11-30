CREATE OR REPLACE FUNCTION public.promo_invalid_reason(p public.promo_codes,p_provider_id uuid,p_service_id uuid) RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF p.id IS NULL THEN RETURN 'Promo code not found.'; END IF;
 IF NOT p.is_active THEN RETURN 'This promo code is no longer active.'; END IF;
 IF p.provider_id<>p_provider_id THEN RETURN 'This promo code is not valid for the selected provider.'; END IF;
 IF p.service_id IS NOT NULL AND p.service_id<>p_service_id THEN RETURN 'This promo code is not valid for this service.'; END IF;
 IF now()<p.starts_at THEN RETURN 'This promo code is not active yet.'; END IF;
 IF now()>p.ends_at THEN RETURN 'This promo code has expired.'; END IF;
 IF p.used_count>=p.max_uses THEN RETURN 'This promo code has reached its usage limit.'; END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.promo_invalid_reason(public.promo_codes,uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.validate_promo_code(p_code text,p_service_id uuid,p_provider_id uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.services%ROWTYPE; p public.promo_codes%ROWTYPE; pr uuid; reason text;
BEGIN
 IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','Please sign in to use a promo code.'); END IF;
 SELECT * INTO s FROM public.services WHERE id=p_service_id AND is_active AND moderation='Live';
 IF s.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','Service not found.'); END IF;
 pr:=COALESCE(p_provider_id,s.provider_id);
 SELECT * INTO p FROM public.promo_codes WHERE upper(code)=upper(btrim(COALESCE(p_code,''))) LIMIT 1;
 reason:=public.promo_invalid_reason(p,pr,s.id);
 IF reason IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'reason',reason); END IF;
 IF EXISTS(SELECT 1 FROM public.promo_redemptions WHERE promo_id=p.id AND customer_id=public.current_profile_id()) THEN RETURN jsonb_build_object('ok',false,'reason','You have already used this promo code.'); END IF;
 RETURN jsonb_build_object('ok',true,'code',p.code,'percent_off',p.percent_off,'discount_amount',round(s.price*p.percent_off/100.0,2));
END $$;
GRANT EXECUTE ON FUNCTION public.validate_promo_code(text,uuid,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_create_promo_code(p_code text,p_provider_id uuid,p_service_id uuid,p_percent_off integer,p_starts_at timestamptz,p_ends_at timestamptz,p_max_uses integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE code_value text:=upper(btrim(COALESCE(p_code,''))); new_id uuid;
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','Only admins can create promo codes.'); END IF;
 IF code_value !~ '^[A-Z0-9_-]{3,24}$' THEN RETURN jsonb_build_object('ok',false,'reason','Code must be 3-24 letters, numbers, dashes or underscores.'); END IF;
 IF p_percent_off NOT BETWEEN 1 AND 100 OR p_max_uses<1 OR p_ends_at<=p_starts_at THEN RETURN jsonb_build_object('ok',false,'reason','Promo details are invalid.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.services WHERE id=p_service_id AND provider_id=p_provider_id) THEN RETURN jsonb_build_object('ok',false,'reason','Choose a service from this provider.'); END IF;
 IF EXISTS(SELECT 1 FROM public.promo_codes WHERE upper(code)=code_value) THEN RETURN jsonb_build_object('ok',false,'reason','That code already exists.'); END IF;
 INSERT INTO public.promo_codes(code,provider_id,service_id,percent_off,starts_at,ends_at,max_uses,created_by) VALUES(code_value,p_provider_id,p_service_id,p_percent_off,p_starts_at,p_ends_at,p_max_uses,public.current_profile_id()) RETURNING id INTO new_id;
 RETURN jsonb_build_object('ok',true,'id',new_id);
END $$;
GRANT EXECUTE ON FUNCTION public.admin_create_promo_code(text,uuid,uuid,integer,timestamptz,timestamptz,integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.release_promo_on_booking_end() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE promo_id_value uuid;
BEGIN
 IF NEW.status IN ('Cancelled','Rejected') AND OLD.status NOT IN ('Cancelled','Rejected') AND NEW.payment<>'Paid' THEN
  DELETE FROM public.promo_redemptions WHERE booking_id=NEW.id RETURNING promo_id INTO promo_id_value;
  IF promo_id_value IS NOT NULL THEN UPDATE public.promo_codes SET used_count=GREATEST(used_count-1,0) WHERE id=promo_id_value; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER release_promo_after_booking_end AFTER UPDATE OF status ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.release_promo_on_booking_end();

CREATE OR REPLACE FUNCTION public.mark_booking_paid(p_booking_id uuid,p_session_id text,p_payment_intent_id text,p_customer_id text,p_amount numeric) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bookings%ROWTYPE; receipt_value text;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF b.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 IF b.payment='Paid' THEN RETURN jsonb_build_object('ok',true,'already',true,'receipt_no',b.receipt_no); END IF;
 receipt_value:='RCT-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
 UPDATE public.bookings SET payment='Paid',stripe_session_id=p_session_id,stripe_payment_intent_id=p_payment_intent_id,stripe_customer_id=p_customer_id,amount_paid=p_amount,paid_at=now(),receipt_no=receipt_value WHERE id=p_booking_id;
 PERFORM public.write_audit(b.customer_name,'customer','Payment received',b.code,'Booking','info');
 RETURN jsonb_build_object('ok',true,'receipt_no',receipt_value);
END $$;
REVOKE ALL ON FUNCTION public.mark_booking_paid(uuid,text,text,text,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mark_booking_paid(uuid,text,text,text,numeric) TO service_role;
CREATE OR REPLACE FUNCTION public.mark_booking_payment_failed(p_booking_id uuid,p_session_id text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN UPDATE public.bookings SET payment='Failed',stripe_session_id=p_session_id WHERE id=p_booking_id AND payment<>'Paid'; RETURN jsonb_build_object('ok',true); END $$;
REVOKE ALL ON FUNCTION public.mark_booking_payment_failed(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mark_booking_payment_failed(uuid,text) TO service_role;