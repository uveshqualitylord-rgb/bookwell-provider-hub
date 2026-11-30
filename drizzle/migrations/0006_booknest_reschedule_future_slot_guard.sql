CREATE OR REPLACE FUNCTION public.request_reschedule(p_booking_id uuid,p_new_date date,p_new_time text,p_reason text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bookings%ROWTYPE; rid uuid; requested_at timestamptz;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF b.id IS NULL OR b.customer_id IS DISTINCT FROM public.current_profile_id() THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
 IF b.status NOT IN ('Pending','Confirmed') THEN RETURN jsonb_build_object('ok',false,'reason','not_reschedulable'); END IF;
 IF b.reschedule_count>=1 THEN RETURN jsonb_build_object('ok',false,'reason','already_rescheduled'); END IF;
 IF p_new_date<CURRENT_DATE THEN RETURN jsonb_build_object('ok',false,'reason','date_in_past'); END IF;
 BEGIN
  requested_at := (p_new_date::text || ' ' || p_new_time)::timestamp AT TIME ZONE 'UTC';
 EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok',false,'reason','invalid_slot');
 END;
 IF requested_at<=now() THEN RETURN jsonb_build_object('ok',false,'reason','date_in_past'); END IF;
 IF EXISTS(SELECT 1 FROM public.booking_reschedules WHERE booking_id=b.id AND status='Pending') THEN RETURN jsonb_build_object('ok',false,'reason','request_pending'); END IF;
 IF p_new_date=b.slot_date AND p_new_time=b.slot_time THEN RETURN jsonb_build_object('ok',false,'reason','same_slot'); END IF;
 IF EXISTS(SELECT 1 FROM public.bookings x WHERE x.provider_id=b.provider_id AND x.slot_date=p_new_date AND x.slot_time=p_new_time AND x.status NOT IN ('Cancelled','Rejected')) THEN RETURN jsonb_build_object('ok',false,'reason','slot_taken'); END IF;
 INSERT INTO public.booking_reschedules(booking_id,customer_id,provider_id,old_slot_date,old_slot_time,new_slot_date,new_slot_time,reason) VALUES(b.id,b.customer_id,b.provider_id,b.slot_date,b.slot_time,p_new_date,p_new_time,COALESCE(btrim(p_reason),'')) RETURNING id INTO rid;
 RETURN jsonb_build_object('ok',true,'id',rid);
END $$;
GRANT EXECUTE ON FUNCTION public.request_reschedule(uuid,date,text,text) TO authenticated;