CREATE OR REPLACE FUNCTION public.refund_percent_for(p_slot_date date,p_slot_time text) RETURNS integer LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE start_time timestamptz; hours_left numeric;
BEGIN
 BEGIN start_time:=(p_slot_date::text||' '||p_slot_time)::timestamp AT TIME ZONE 'UTC'; EXCEPTION WHEN OTHERS THEN start_time:=(p_slot_date::text||' 00:00')::timestamp AT TIME ZONE 'UTC'; END;
 hours_left:=extract(epoch FROM(start_time-now()))/3600.0;
 IF hours_left>24 THEN RETURN 100; ELSIF hours_left>=2 THEN RETURN 50; ELSE RETURN 0; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.preview_cancellation(p_booking_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bookings%ROWTYPE; pct integer; paid numeric;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id AND customer_id=public.current_profile_id();
 IF b.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 pct:=public.refund_percent_for(b.slot_date,b.slot_time); paid:=CASE WHEN b.payment='Paid' THEN COALESCE(b.amount_paid,0) ELSE 0 END;
 RETURN jsonb_build_object('ok',true,'percent',pct,'paid',paid,'amount',round(paid*pct/100.0,2));
END $$;
GRANT EXECUTE ON FUNCTION public.refund_percent_for(date,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.preview_cancellation(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.cancel_booking_with_refund(p_booking_id uuid,p_reason_category text,p_reason_detail text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u public.user_profiles%ROWTYPE; b public.bookings%ROWTYPE; pct integer:=0; amount_value numeric:=0; paid boolean; case_id_value uuid;
BEGIN
 SELECT * INTO u FROM public.user_profiles WHERE id=public.current_profile_id(); SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF u.id IS NULL OR b.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 IF b.customer_id<>u.id THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF b.status NOT IN ('Pending','Confirmed') THEN RETURN jsonb_build_object('ok',false,'reason','not_cancellable'); END IF;
 IF COALESCE(btrim(p_reason_category),'')='' THEN RETURN jsonb_build_object('ok',false,'reason','reason_required'); END IF;
 paid:=b.payment='Paid' AND COALESCE(b.amount_paid,0)>0;
 IF paid THEN pct:=public.refund_percent_for(b.slot_date,b.slot_time); amount_value:=round(COALESCE(b.amount_paid,0)*pct/100.0,2); END IF;
 UPDATE public.bookings SET status='Cancelled',cancel_reason=btrim(p_reason_category||CASE WHEN COALESCE(btrim(p_reason_detail),'')<>'' THEN ': '||btrim(p_reason_detail) ELSE '' END),refund_percent=pct,refund_amount=amount_value,refund_state=CASE WHEN amount_value>0 THEN 'pending' WHEN paid THEN 'not_eligible' ELSE 'none' END WHERE id=b.id;
 INSERT INTO public.booking_cases(booking_id,customer_id,provider_id,kind,status,reason_category,reason_detail,refund_percent,refund_amount) VALUES(b.id,b.customer_id,b.provider_id,'cancellation','Closed',btrim(p_reason_category),COALESCE(btrim(p_reason_detail),''),pct,amount_value) RETURNING id INTO case_id_value;
 PERFORM public.write_audit(u.full_name,'customer','Cancelled booking',b.code,'Booking','warning');
 RETURN jsonb_build_object('ok',true,'case_id',case_id_value,'percent',pct,'amount',amount_value,'needs_refund',amount_value>0);
END $$;
GRANT EXECUTE ON FUNCTION public.cancel_booking_with_refund(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.request_booking_refund(p_booking_id uuid,p_reason_category text,p_reason_detail text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u public.user_profiles%ROWTYPE; b public.bookings%ROWTYPE; case_id_value uuid;
BEGIN
 SELECT * INTO u FROM public.user_profiles WHERE id=public.current_profile_id(); SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF u.id IS NULL OR b.id IS NULL OR b.customer_id<>u.id THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF b.status<>'Completed' THEN RETURN jsonb_build_object('ok',false,'reason','not_completed'); END IF;
 IF b.payment<>'Paid' OR COALESCE(b.amount_paid,0)<=0 THEN RETURN jsonb_build_object('ok',false,'reason','nothing_to_refund'); END IF;
 IF COALESCE(btrim(p_reason_category),'')='' THEN RETURN jsonb_build_object('ok',false,'reason','reason_required'); END IF;
 BEGIN INSERT INTO public.booking_cases(booking_id,customer_id,provider_id,kind,status,reason_category,reason_detail,refund_percent,refund_amount) VALUES(b.id,b.customer_id,b.provider_id,'refund_request','Pending Review',btrim(p_reason_category),COALESCE(btrim(p_reason_detail),''),100,COALESCE(b.amount_paid,0)) RETURNING id INTO case_id_value;
 EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'reason','already_requested'); END;
 UPDATE public.bookings SET refund_state='requested' WHERE id=b.id; RETURN jsonb_build_object('ok',true,'case_id',case_id_value);
END $$;
GRANT EXECUTE ON FUNCTION public.request_booking_refund(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.forward_case_to_provider(p_case_id uuid,p_admin_note text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 UPDATE public.booking_cases SET status='With Provider',forwarded_at=now(),admin_note=COALESCE(p_admin_note,'') WHERE id=p_case_id AND status IN ('Pending Review','With Provider','Provider Responded');
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF; RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.forward_case_to_provider(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.provider_respond_to_case(p_case_id uuid,p_opinion text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.booking_cases WHERE id=p_case_id AND provider_id=public.my_provider_id() AND forwarded_at IS NOT NULL AND status IN ('With Provider','Provider Responded')) THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF COALESCE(btrim(p_opinion),'')='' THEN RETURN jsonb_build_object('ok',false,'reason','opinion_required'); END IF;
 UPDATE public.booking_cases SET provider_opinion=btrim(p_opinion),provider_responded_at=now(),status='Provider Responded' WHERE id=p_case_id; RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.provider_respond_to_case(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.decide_refund_case(p_case_id uuid,p_approve boolean,p_admin_note text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.booking_cases%ROWTYPE; b public.bookings%ROWTYPE;
BEGIN
 IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 SELECT * INTO c FROM public.booking_cases WHERE id=p_case_id AND kind='refund_request' FOR UPDATE;
 IF c.id IS NULL OR c.status NOT IN ('Pending Review','With Provider','Provider Responded') THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 SELECT * INTO b FROM public.bookings WHERE id=c.booking_id FOR UPDATE;
 UPDATE public.booking_cases SET status=CASE WHEN p_approve THEN 'Approved'::public.case_status ELSE 'Rejected'::public.case_status END,admin_note=CASE WHEN btrim(COALESCE(p_admin_note,''))<>'' THEN btrim(p_admin_note) ELSE admin_note END,decided_at=now() WHERE id=c.id;
 UPDATE public.bookings SET refund_state=CASE WHEN p_approve THEN 'pending' ELSE 'rejected' END,refund_percent=CASE WHEN p_approve THEN 100 ELSE refund_percent END,refund_amount=CASE WHEN p_approve THEN COALESCE(b.amount_paid,0) ELSE refund_amount END WHERE id=b.id;
 RETURN jsonb_build_object('ok',true,'booking_id',b.id);
END $$;
GRANT EXECUTE ON FUNCTION public.decide_refund_case(uuid,boolean,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.mark_booking_refunded(p_booking_id uuid,p_refund_id text,p_amount numeric) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bookings%ROWTYPE; whole boolean;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE; IF b.id IS NULL THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF;
 whole:=p_amount>=COALESCE(b.amount_paid,0);
 UPDATE public.bookings SET refund_amount=p_amount,refunded_at=now(),stripe_refund_id=p_refund_id,refund_state=CASE WHEN whole THEN 'refunded' ELSE 'partially_refunded' END,payment=CASE WHEN whole THEN 'Refunded'::public.payment_status ELSE payment END WHERE id=b.id;
 UPDATE public.booking_cases SET status='Refunded',decided_at=COALESCE(decided_at,now()),refund_amount=p_amount WHERE booking_id=b.id AND kind='refund_request' AND status='Approved'; RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.mark_booking_refunded(uuid,text,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mark_booking_refunded(uuid,text,numeric) TO service_role;
CREATE OR REPLACE FUNCTION public.request_reschedule(p_booking_id uuid,p_new_date date,p_new_time text,p_reason text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bookings%ROWTYPE; rid uuid;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF b.id IS NULL OR b.customer_id IS DISTINCT FROM public.current_profile_id() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF b.status NOT IN ('Pending','Confirmed') THEN RETURN jsonb_build_object('ok',false,'reason','not_reschedulable'); END IF;
 IF b.reschedule_count>=1 THEN RETURN jsonb_build_object('ok',false,'reason','already_rescheduled'); END IF;
 IF p_new_date<CURRENT_DATE THEN RETURN jsonb_build_object('ok',false,'reason','date_in_past'); END IF;
 IF EXISTS(SELECT 1 FROM public.booking_reschedules WHERE booking_id=b.id AND status='Pending') THEN RETURN jsonb_build_object('ok',false,'reason','request_pending'); END IF;
 IF p_new_date=b.slot_date AND p_new_time=b.slot_time THEN RETURN jsonb_build_object('ok',false,'reason','same_slot'); END IF;
 IF EXISTS(SELECT 1 FROM public.bookings x WHERE x.provider_id=b.provider_id AND x.slot_date=p_new_date AND x.slot_time=p_new_time AND x.status NOT IN ('Cancelled','Rejected')) THEN RETURN jsonb_build_object('ok',false,'reason','slot_taken'); END IF;
 INSERT INTO public.booking_reschedules(booking_id,customer_id,provider_id,old_slot_date,old_slot_time,new_slot_date,new_slot_time,reason) VALUES(b.id,b.customer_id,b.provider_id,b.slot_date,b.slot_time,p_new_date,p_new_time,COALESCE(btrim(p_reason),'')) RETURNING id INTO rid;
 RETURN jsonb_build_object('ok',true,'id',rid);
END $$;
GRANT EXECUTE ON FUNCTION public.request_reschedule(uuid,date,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.withdraw_reschedule(p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.booking_reschedules SET status='Withdrawn',decided_at=now() WHERE id=p_request_id AND customer_id=public.current_profile_id() AND status='Pending';
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','not_found'); END IF; RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.withdraw_reschedule(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.respond_to_reschedule(p_request_id uuid,p_approve boolean,p_note text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.booking_reschedules%ROWTYPE; b public.bookings%ROWTYPE; changed_rows integer;
BEGIN
 SELECT * INTO r FROM public.booking_reschedules WHERE id=p_request_id FOR UPDATE;
 IF r.id IS NULL OR r.provider_id IS DISTINCT FROM public.my_provider_id() OR r.status<>'Pending' THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 SELECT * INTO b FROM public.bookings WHERE id=r.booking_id FOR UPDATE;
 IF b.id IS NULL OR b.status NOT IN ('Pending','Confirmed') THEN UPDATE public.booking_reschedules SET status='Withdrawn',decided_at=now() WHERE id=r.id; RETURN jsonb_build_object('ok',false,'reason','booking_not_active'); END IF;
 IF p_approve THEN
  BEGIN UPDATE public.bookings SET slot_date=r.new_slot_date,slot_time=r.new_slot_time,reschedule_count=reschedule_count+1 WHERE id=b.id AND reschedule_count<1;
  EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'reason','slot_taken'); END;
  GET DIAGNOSTICS changed_rows=ROW_COUNT;
  IF changed_rows=0 THEN RETURN jsonb_build_object('ok',false,'reason','already_rescheduled'); END IF;
 END IF;
 UPDATE public.booking_reschedules SET status=CASE WHEN p_approve THEN 'Approved'::public.reschedule_status ELSE 'Declined'::public.reschedule_status END,provider_note=COALESCE(btrim(p_note),''),decided_at=now() WHERE id=r.id;
 RETURN jsonb_build_object('ok',true);
END $$;
GRANT EXECUTE ON FUNCTION public.respond_to_reschedule(uuid,boolean,text) TO authenticated;