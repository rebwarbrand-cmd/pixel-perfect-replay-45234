create type public.app_role as enum ('storekeeper', 'accountant', 'manager');
create type public.movement_type as enum ('in', 'out', 'damaged', 'missing', 'adjustment');
create type public.count_status as enum ('pending_storekeeper', 'under_review', 'pending_manager', 'returned', 'approved', 'rejected');
create type public.count_kind as enum ('regular', 'surprise');
create type public.investigation_status as enum ('none', 'open', 'resolved');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'مستخدم جديد',
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now()
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own profile and managers read all" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(), 'manager'));
create policy "Users update own name and managers update all" on public.profiles for update to authenticated using (id = auth.uid() or public.has_role(auth.uid(), 'manager'));
create policy "Users read own role and managers read all" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'manager'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'مستخدم جديد'));
  perform pg_advisory_xact_lock(918273645);
  if not exists (select 1 from public.user_roles where role = 'manager') then
    insert into public.user_roles (user_id, role) values (new.id, 'manager');
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.items (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text not null,
  unit text not null,
  current_quantity numeric(14,3) not null default 0 check (current_quantity >= 0),
  min_quantity numeric(14,3) not null default 0 check (min_quantity >= 0),
  active boolean not null default true,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.items to authenticated;
grant all on public.items to service_role;
alter table public.items enable row level security;
create policy "Authorized users read items" on public.items for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));

create table public.movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id),
  type public.movement_type not null,
  quantity numeric(14,3) not null check (quantity > 0),
  before_quantity numeric(14,3) not null,
  after_quantity numeric(14,3) not null,
  notes text,
  created_by uuid not null,
  created_at timestamptz not null default now()
);
grant select on public.movements to authenticated;
grant all on public.movements to service_role;
alter table public.movements enable row level security;
create policy "Authorized users read movements" on public.movements for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));

create table public.counts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  title text not null,
  kind public.count_kind not null default 'regular',
  status public.count_status not null default 'pending_storekeeper',
  requested_by uuid not null,
  review_notes text,
  manager_notes text,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  decided_at timestamptz
);
grant select on public.counts to authenticated;
grant all on public.counts to service_role;
alter table public.counts enable row level security;
create policy "Authorized users read counts" on public.counts for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));

create table public.count_items (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references public.counts(id) on delete cascade,
  item_id uuid not null references public.items(id),
  book_quantity numeric(14,3) not null,
  storekeeper_count numeric(14,3) check (storekeeper_count >= 0),
  accountant_count numeric(14,3) check (accountant_count >= 0),
  manager_count numeric(14,3) check (manager_count >= 0),
  storekeeper_notes text,
  accountant_notes text,
  manager_notes text,
  difference_reason text,
  investigation_status public.investigation_status not null default 'none',
  updated_at timestamptz not null default now(),
  unique(count_id, item_id)
);
grant select on public.count_items to authenticated;
grant all on public.count_items to service_role;
alter table public.count_items enable row level security;
create policy "Authorized users read count items" on public.count_items for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));

create table public.audit_log (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "Managers read audit log" on public.audit_log for select to authenticated using (public.has_role(auth.uid(), 'manager'));

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;
create trigger touch_items before update on public.items for each row execute function public.touch_updated_at();
create trigger touch_count_items before update on public.count_items for each row execute function public.touch_updated_at();

create or replace function public.capture_audit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    insert into public.audit_log (entity_type, entity_id, action, actor_id, old_data) values (tg_table_name, old.id::text, tg_op, auth.uid(), to_jsonb(old));
    return old;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log (entity_type, entity_id, action, actor_id, old_data, new_data) values (tg_table_name, new.id::text, tg_op, auth.uid(), to_jsonb(old), to_jsonb(new));
    return new;
  else
    insert into public.audit_log (entity_type, entity_id, action, actor_id, new_data) values (tg_table_name, new.id::text, tg_op, auth.uid(), to_jsonb(new));
    return new;
  end if;
end;
$$;
create trigger audit_items after insert or update on public.items for each row execute function public.capture_audit();
create trigger audit_movements after insert or update on public.movements for each row execute function public.capture_audit();
create trigger audit_counts after insert or update on public.counts for each row execute function public.capture_audit();
create trigger audit_count_items after insert or update on public.count_items for each row execute function public.capture_audit();
create trigger audit_user_roles after insert or update or delete on public.user_roles for each row execute function public.capture_audit();

create or replace function public.prevent_approved_movement_change()
returns trigger language plpgsql set search_path = public as $$ begin raise exception 'الحركات المعتمدة غير قابلة للحذف أو التعديل'; end $$;
create trigger immutable_movements before update or delete on public.movements for each row execute function public.prevent_approved_movement_change();

create or replace function public.create_item(p_sku text, p_name text, p_category text, p_unit text, p_min_quantity numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.has_role(auth.uid(), 'storekeeper') and not public.has_role(auth.uid(), 'manager') then raise exception 'ليست لديك صلاحية إضافة الأصناف'; end if;
  if length(trim(p_sku)) < 2 or length(trim(p_sku)) > 40 or length(trim(p_name)) < 2 or length(trim(p_name)) > 120 or length(trim(p_category)) < 2 or length(trim(p_category)) > 80 or length(trim(p_unit)) < 1 or length(trim(p_unit)) > 30 then raise exception 'تحقق من بيانات الصنف وأطوال الحقول'; end if;
  if p_min_quantity is null or p_min_quantity < 0 then raise exception 'الحد الأدنى غير صالح'; end if;
  insert into public.items (sku, name, category, unit, min_quantity, created_by) values (upper(trim(p_sku)), trim(p_name), trim(p_category), trim(p_unit), p_min_quantity, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.record_movement(p_item_id uuid, p_type public.movement_type, p_quantity numeric, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_before numeric; v_after numeric; v_id uuid;
begin
  if not public.has_role(auth.uid(), 'storekeeper') and not public.has_role(auth.uid(), 'manager') then raise exception 'ليست لديك صلاحية تسجيل الحركات'; end if;
  if p_type = 'adjustment' or p_quantity is null or p_quantity <= 0 then raise exception 'الكمية أو نوع الحركة غير صالح'; end if;
  if p_notes is not null and length(p_notes) > 500 then raise exception 'الملاحظات طويلة جدًا'; end if;
  select current_quantity into v_before from public.items where id = p_item_id and active = true for update;
  if not found then raise exception 'الصنف غير موجود'; end if;
  v_after := case when p_type = 'in' then v_before + p_quantity else v_before - p_quantity end;
  if v_after < 0 then raise exception 'لا يمكن أن يصبح الرصيد أقل من صفر'; end if;
  update public.items set current_quantity = v_after where id = p_item_id;
  insert into public.movements (item_id, type, quantity, before_quantity, after_quantity, notes, created_by) values (p_item_id, p_type, p_quantity, v_before, v_after, nullif(trim(p_notes), ''), auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.create_count(p_title text, p_kind public.count_kind, p_item_ids uuid[])
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_reference text;
begin
  if not public.has_role(auth.uid(), 'accountant') and not public.has_role(auth.uid(), 'manager') then raise exception 'ليست لديك صلاحية طلب الجرد'; end if;
  if p_kind = 'surprise' and not public.has_role(auth.uid(), 'manager') then raise exception 'الجرد المفاجئ للمدير فقط'; end if;
  if length(trim(p_title)) < 3 or length(trim(p_title)) > 160 or p_item_ids is null or cardinality(p_item_ids) = 0 or cardinality(p_item_ids) > 500 then raise exception 'تحقق من عنوان الجرد والأصناف'; end if;
  if (select count(distinct id) from unnest(p_item_ids) as id) <> cardinality(p_item_ids) then raise exception 'لا تكرر الصنف في الجرد'; end if;
  if (select count(*) from public.items where id = any(p_item_ids) and active) <> cardinality(p_item_ids) then raise exception 'بعض الأصناف غير موجودة'; end if;
  v_reference := 'CNT-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text, 1, 6));
  insert into public.counts (reference, title, kind, requested_by) values (v_reference, trim(p_title), p_kind, auth.uid()) returning id into v_id;
  insert into public.count_items (count_id, item_id, book_quantity) select v_id, id, current_quantity from public.items where id = any(p_item_ids);
  return v_id;
end;
$$;

create or replace function public.record_storekeeper_count(p_count_item_id uuid, p_quantity numeric, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status public.count_status;
begin
  if not public.has_role(auth.uid(), 'storekeeper') then raise exception 'تسجيل العد الفعلي لأمين المخزن فقط'; end if;
  if p_quantity is null or p_quantity < 0 or (p_notes is not null and length(p_notes) > 500) then raise exception 'تحقق من الكمية والملاحظات'; end if;
  select c.status into v_status from public.count_items ci join public.counts c on c.id = ci.count_id where ci.id = p_count_item_id;
  if v_status not in ('pending_storekeeper','returned') then raise exception 'لا يمكن تعديل العد في هذه المرحلة'; end if;
  update public.count_items set storekeeper_count = p_quantity, storekeeper_notes = nullif(trim(p_notes), '') where id = p_count_item_id;
end;
$$;

create or replace function public.submit_count(p_count_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'storekeeper') then raise exception 'أمين المخزن لا يمكنه اعتماد جرده؛ الإرسال للمراجعة فقط'; end if;
  if not exists (select 1 from public.counts where id = p_count_id and status in ('pending_storekeeper','returned')) then raise exception 'الجرد ليس جاهزًا للإرسال'; end if;
  if exists (select 1 from public.count_items where count_id = p_count_id and storekeeper_count is null) then raise exception 'أكمل تسجيل جميع الكميات أولًا'; end if;
  update public.counts set status = 'under_review', submitted_at = now(), review_notes = null where id = p_count_id;
end;
$$;

create or replace function public.record_accountant_count(p_count_item_id uuid, p_quantity numeric, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status public.count_status;
begin
  if not public.has_role(auth.uid(), 'accountant') then raise exception 'المراجعة للمحاسب الرئيسي فقط'; end if;
  if p_quantity is null or p_quantity < 0 or (p_notes is not null and length(p_notes) > 500) then raise exception 'تحقق من الكمية والملاحظات'; end if;
  select c.status into v_status from public.count_items ci join public.counts c on c.id = ci.count_id where ci.id = p_count_item_id;
  if v_status <> 'under_review' then raise exception 'الجرد ليس في مرحلة المراجعة'; end if;
  update public.count_items set accountant_count = p_quantity, accountant_notes = nullif(trim(p_notes), '') where id = p_count_item_id;
end;
$$;

create or replace function public.review_count(p_count_id uuid, p_decision text, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'accountant') then raise exception 'التأكيد أو الإعادة للمحاسب فقط'; end if;
  if p_decision not in ('confirm','return') or (p_notes is not null and length(p_notes) > 1000) then raise exception 'قرار المراجعة غير صالح'; end if;
  if p_decision = 'return' and length(trim(coalesce(p_notes, ''))) < 3 then raise exception 'اكتب سبب الإعادة للتدقيق'; end if;
  if not exists (select 1 from public.counts where id = p_count_id and status = 'under_review') then raise exception 'الجرد ليس قيد المراجعة'; end if;
  if p_decision = 'confirm' and exists (select 1 from public.count_items where count_id = p_count_id and accountant_count is null) then raise exception 'أكمل مراجعة جميع الكميات أولًا'; end if;
  update public.counts set status = case when p_decision = 'confirm' then 'pending_manager'::public.count_status else 'returned'::public.count_status end, reviewed_at = case when p_decision = 'confirm' then now() end, review_notes = nullif(trim(p_notes), '') where id = p_count_id;
end;
$$;

create or replace function public.record_manager_count(p_count_item_id uuid, p_quantity numeric, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status public.count_status;
begin
  if not public.has_role(auth.uid(), 'manager') then raise exception 'الجرد المستقل للمدير فقط'; end if;
  if p_quantity is null or p_quantity < 0 or (p_notes is not null and length(p_notes) > 500) then raise exception 'تحقق من الكمية والملاحظات'; end if;
  select c.status into v_status from public.count_items ci join public.counts c on c.id = ci.count_id where ci.id = p_count_item_id;
  if v_status not in ('under_review','pending_manager') then raise exception 'يمكن الجرد المستقل بعد إرسال أمين المخزن'; end if;
  update public.count_items set manager_count = p_quantity, manager_notes = nullif(trim(p_notes), '') where id = p_count_item_id;
end;
$$;

create or replace function public.manager_decision(p_count_id uuid, p_decision text, p_notes text)
returns void language plpgsql security definer set search_path = public as $$
declare r record; v_final numeric; v_delta numeric;
begin
  if not public.has_role(auth.uid(), 'manager') then raise exception 'الاعتماد النهائي للمدير فقط'; end if;
  if p_decision not in ('approve','reject') or (p_notes is not null and length(p_notes) > 1000) then raise exception 'قرار المدير غير صالح'; end if;
  if p_decision = 'reject' and length(trim(coalesce(p_notes, ''))) < 3 then raise exception 'اكتب سبب الرفض'; end if;
  if not exists (select 1 from public.counts where id = p_count_id and status = 'pending_manager') then raise exception 'الجرد ليس بانتظار المدير'; end if;
  if p_decision = 'approve' then
    for r in select ci.id, ci.item_id, ci.storekeeper_count, ci.accountant_count, ci.manager_count, i.current_quantity from public.count_items ci join public.items i on i.id = ci.item_id where ci.count_id = p_count_id for update of i loop
      v_final := coalesce(r.manager_count, r.accountant_count, r.storekeeper_count);
      v_delta := v_final - r.current_quantity;
      if v_delta <> 0 then
        insert into public.movements (item_id, type, quantity, before_quantity, after_quantity, notes, created_by) values (r.item_id, 'adjustment', abs(v_delta), r.current_quantity, v_final, 'تسوية كمية معتمدة للجرد ' || p_count_id::text, auth.uid());
        update public.items set current_quantity = v_final where id = r.item_id;
      end if;
    end loop;
  end if;
  update public.counts set status = case when p_decision = 'approve' then 'approved'::public.count_status else 'rejected'::public.count_status end, decided_at = now(), manager_notes = nullif(trim(p_notes), '') where id = p_count_id;
end;
$$;

create or replace function public.log_discrepancy(p_count_item_id uuid, p_reason text, p_status public.investigation_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'accountant') and not public.has_role(auth.uid(), 'manager') then raise exception 'تسجيل التحقيق للمحاسب أو المدير'; end if;
  if length(trim(p_reason)) < 3 or length(trim(p_reason)) > 1000 or p_status = 'none' then raise exception 'اكتب سبب الفرق وحالة التحقيق'; end if;
  update public.count_items set difference_reason = trim(p_reason), investigation_status = p_status where id = p_count_item_id;
  if not found then raise exception 'سجل الجرد غير موجود'; end if;
end;
$$;

create or replace function public.assign_user_role(p_user_id uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'manager') then raise exception 'إدارة الصلاحيات للمدير فقط'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then raise exception 'المستخدم غير موجود'; end if;
  insert into public.user_roles (user_id, role) values (p_user_id, p_role) on conflict (user_id) do update set role = excluded.role;
end;
$$;

create or replace function public.remove_user_role(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_role public.app_role;
begin
  if not public.has_role(auth.uid(), 'manager') then raise exception 'إدارة الصلاحيات للمدير فقط'; end if;
  if p_user_id = auth.uid() then raise exception 'لا يمكنك إلغاء صلاحيتك بنفسك'; end if;
  select role into v_role from public.user_roles where user_id = p_user_id;
  if v_role = 'manager' and (select count(*) from public.user_roles where role = 'manager') <= 1 then raise exception 'لا يمكن حذف صلاحية المدير الوحيد'; end if;
  delete from public.user_roles where user_id = p_user_id;
end;
$$;

revoke execute on function public.create_item(text,text,text,text,numeric) from public, anon;
revoke execute on function public.record_movement(uuid,public.movement_type,numeric,text) from public, anon;
revoke execute on function public.create_count(text,public.count_kind,uuid[]) from public, anon;
revoke execute on function public.record_storekeeper_count(uuid,numeric,text) from public, anon;
revoke execute on function public.submit_count(uuid) from public, anon;
revoke execute on function public.record_accountant_count(uuid,numeric,text) from public, anon;
revoke execute on function public.review_count(uuid,text,text) from public, anon;
revoke execute on function public.record_manager_count(uuid,numeric,text) from public, anon;
revoke execute on function public.manager_decision(uuid,text,text) from public, anon;
revoke execute on function public.log_discrepancy(uuid,text,public.investigation_status) from public, anon;
revoke execute on function public.assign_user_role(uuid,public.app_role) from public, anon;
revoke execute on function public.remove_user_role(uuid) from public, anon;
grant execute on function public.create_item(text,text,text,text,numeric) to authenticated;
grant execute on function public.record_movement(uuid,public.movement_type,numeric,text) to authenticated;
grant execute on function public.create_count(text,public.count_kind,uuid[]) to authenticated;
grant execute on function public.record_storekeeper_count(uuid,numeric,text) to authenticated;
grant execute on function public.submit_count(uuid) to authenticated;
grant execute on function public.record_accountant_count(uuid,numeric,text) to authenticated;
grant execute on function public.review_count(uuid,text,text) to authenticated;
grant execute on function public.record_manager_count(uuid,numeric,text) to authenticated;
grant execute on function public.manager_decision(uuid,text,text) to authenticated;
grant execute on function public.log_discrepancy(uuid,text,public.investigation_status) to authenticated;
grant execute on function public.assign_user_role(uuid,public.app_role) to authenticated;
grant execute on function public.remove_user_role(uuid) to authenticated;

alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.movements;
alter publication supabase_realtime add table public.counts;
alter publication supabase_realtime add table public.count_items;
alter publication supabase_realtime add table public.user_roles;
alter publication supabase_realtime add table public.profiles;
