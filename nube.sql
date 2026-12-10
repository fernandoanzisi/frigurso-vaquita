-- Sincronización de Vaquita. Se corre una vez en el SQL Editor de Supabase.
create table if not exists vq_juntadas (
  id text primary key,
  clave text not null,
  data jsonb not null,
  version int not null default 1,
  actualizado timestamptz not null default now()
);
alter table vq_juntadas enable row level security; -- sin políticas: solo se entra por las funciones

create or replace function vq_leer(p_id text, p_clave text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('data', data, 'version', version) from vq_juntadas where id = p_id and clave = p_clave;
$$;

create or replace function vq_guardar(p_id text, p_clave text, p_data jsonb, p_version int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if length(p_clave) < 16 or pg_column_size(p_data) > 500000 then return false; end if;
  if p_version = 0 then
    insert into vq_juntadas (id, clave, data) values (p_id, p_clave, p_data) on conflict (id) do nothing;
  else
    update vq_juntadas set data = p_data, version = version + 1, actualizado = now()
     where id = p_id and clave = p_clave and version = p_version;
  end if;
  return found;
end $$;

grant execute on function vq_leer(text, text), vq_guardar(text, text, jsonb, int) to anon;
