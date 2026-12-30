create table if not exists public.erros (id bigserial primary key, em timestamptz not null default now(), origem text, mensagem text, detalhe text, user_id uuid default auth.uid());
alter table public.erros enable row level security;
drop policy if exists erros_ins on public.erros; drop policy if exists erros_sel on public.erros;
create policy erros_ins on public.erros for insert to authenticated with check (user_id = (select auth.uid()));
create policy erros_sel on public.erros for select to authenticated using ((select public.is_superadmin()));
alter table public.seguranca add column if not exists ultima_atividade timestamptz;

create or replace function public.ip_req() returns text language sql stable as $$ select nullif(trim(split_part(coalesce(public.req_header('x-forwarded-for'), ''), ',', 1)), '') $$;

create or replace function public.alertar(p_tipo text, p_titulo text, p_det jsonb default '{}') returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.alertas(tipo, titulo, detalhe) values (p_tipo, p_titulo, coalesce(p_det, '{}'::jsonb) || jsonb_build_object('por', (select email from public.admins where user_id = auth.uid()), 'ip', public.ip_req()));
end; $$;
revoke execute on function public.alertar(text, text, jsonb) from public, anon, authenticated;

create or replace function public.minha_seguranca() returns json language plpgsql security definer set search_path = public, auth as $$
declare a public.admins; s public.seguranca; tem boolean; exige boolean; h_ok boolean; h jsonb;
begin
  select * into a from public.admins where user_id = auth.uid();
  if a.user_id is null then return json_build_object('membro', false); end if;
  select * into s from public.seguranca where id = 1;
  tem := exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified');
  exige := (s.mfa_admin and a.papel in ('superadmin','admin')) or (a.cargo_id is not null and a.cargo_id = any(s.mfa_cargos));
  h_ok := public.horario_ok();
  if a.cargo_id is not null then select horario into h from public.cargos where id = a.cargo_id; end if;
  if not h_ok and not exists (select 1 from public.alertas where tipo = 'fora_horario' and detalhe->>'uid' = a.user_id::text and em > now() - interval '1 hour') then
    perform public.alertar('fora_horario', 'Tentativa de acesso fora do horário: ' || coalesce(nullif(a.nome, ''), a.email), jsonb_build_object('uid', a.user_id, 'email', a.email));
  end if;
  update public.seguranca set ultima_atividade = now() where id = 1;
  return json_build_object('membro', true, 'sessao_ok', public.sessao_ok(), 'horario_ok', h_ok, 'horario', h, 'exige_mfa', exige, 'tem_fator', tem,
    'aal', coalesce(auth.jwt()->>'aal', 'aal1'), 'sistema', public.sistema_status());
end; $$;
revoke execute on function public.minha_seguranca() from public, anon; grant execute on function public.minha_seguranca() to authenticated;

create or replace function public.registrar_acesso(p_aparelho text) returns void language plpgsql security definer set search_path = public as $$
declare a public.admins; ua text := left(coalesce(public.req_header('user-agent'), ''), 400); ap text := left(coalesce(p_aparelho, ''), 80); ja boolean; algum boolean;
begin
  select * into a from public.admins where user_id = auth.uid(); if a.user_id is null then return; end if;
  algum := exists (select 1 from public.acessos where user_id = a.user_id);
  ja := exists (select 1 from public.acessos where user_id = a.user_id and aparelho = ap);
  insert into public.acessos(user_id, ip, ua, aparelho) values (a.user_id, public.ip_req(), ua, ap);
  if algum and not ja then perform public.alertar('novo_aparelho', 'Login de aparelho novo: ' || coalesce(nullif(a.nome, ''), a.email) || ' (' || ap || ')', jsonb_build_object('uid', a.user_id, 'email', a.email, 'aparelho', ap)); end if;
  update public.seguranca set ultima_atividade = now() where id = 1;
end; $$;
revoke execute on function public.registrar_acesso(text) from public, anon; grant execute on function public.registrar_acesso(text) to authenticated;

create or replace function public.login_falhou(p_email text) returns void language plpgsql security definer set search_path = public as $$
declare e text := lower(left(trim(coalesce(p_email, '')), 120)); v_ip text := public.ip_req(); n int;
begin
  if (select count(*) from public.falhas_login f where f.ip is not distinct from v_ip and f.em > now() - interval '1 hour') > 60 then return; end if;
  insert into public.falhas_login(email, ip) values (e, v_ip);
  select count(*) into n from public.falhas_login f where (f.email = e or f.ip is not distinct from v_ip) and f.em > now() - interval '15 minutes';
  if n >= 5 and not exists (select 1 from public.alertas where tipo = 'senha_errada' and detalhe->>'email' = e and em > now() - interval '15 minutes') then
    insert into public.alertas(tipo, titulo, detalhe) values ('senha_errada', n || ' senhas erradas seguidas para ' || e, jsonb_build_object('email', e, 'ip', v_ip, 'tentativas', n));
  end if;
end; $$;
grant execute on function public.login_falhou(text) to anon, authenticated;

create or replace function public.sessoes_ativas() returns table(id uuid, user_id uuid, nome text, email text, papel text, inicio timestamptz, ultima timestamptz, ip text, user_agent text, aal text, atual boolean) language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_superadmin() then raise exception 'Somente o administrador do sistema.'; end if;
  return query select s.id, s.user_id, a.nome, a.email, a.papel, s.created_at, coalesce(s.refreshed_at::timestamptz, s.updated_at), host(s.ip), s.user_agent, s.aal::text,
    s.id::text = coalesce(auth.jwt()->>'session_id', '')
  from auth.sessions s join public.admins a on a.user_id = s.user_id
  where (s.not_after is null or s.not_after > now()) and coalesce(s.refreshed_at::timestamptz, s.updated_at) > now() - interval '14 days'
  order by 7 desc limit 200;
end; $$;
revoke execute on function public.sessoes_ativas() from public, anon; grant execute on function public.sessoes_ativas() to authenticated;

create or replace function public.definir_manutencao(p_ini timestamptz, p_fim timestamptz, p_msg text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  if p_ini is not null and (p_fim is null or p_fim <= p_ini) then raise exception 'O fim da manutenção precisa ser depois do início.'; end if;
  if p_fim is not null and p_fim <= now() then raise exception 'Escolha um horário no futuro.'; end if;
  update public.sistema_estado set manut_ini = p_ini, manut_fim = p_fim, manut_msg = nullif(trim(coalesce(p_msg, '')), ''),
    alterado_por = (select email from public.admins where user_id = auth.uid()), alterado_em = now() where id = 1;
  return public.sistema_status();
end; $$;
revoke execute on function public.definir_manutencao(timestamptz, timestamptz, text) from public, anon; grant execute on function public.definir_manutencao(timestamptz, timestamptz, text) to authenticated;

create or replace function public.salvar_seguranca(p jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  update public.seguranca set
    mfa_admin = coalesce((p->>'mfa_admin')::boolean, mfa_admin),
    mfa_cargos = case when p ? 'mfa_cargos' then coalesce((select array_agg(x::uuid) from jsonb_array_elements_text(p->'mfa_cargos') x), '{}'::uuid[]) else mfa_cargos end,
    alertas_email = case when p ? 'alertas_email' then nullif(trim(p->>'alertas_email'), '') else alertas_email end,
    alertas_ativos = coalesce((p->>'alertas_ativos')::boolean, alertas_ativos),
    backup_semanal = coalesce((p->>'backup_semanal')::boolean, backup_semanal),
    relatorio_mensal = coalesce((p->>'relatorio_mensal')::boolean, relatorio_mensal),
    atualizado_em = now() where id = 1;
end; $$;
revoke execute on function public.salvar_seguranca(jsonb) from public, anon; grant execute on function public.salvar_seguranca(jsonb) to authenticated;

create or replace function public.tg_alerta_pix() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.chave like 'pix\_%' and (tg_op = 'INSERT' or old.valor is distinct from new.valor) then
    if auth.uid() is not null and not public.is_superadmin() then raise exception 'APROVACAO: a alteração dos dados do PIX precisa da aprovação do administrador do sistema.'; end if;
    if tg_op = 'UPDATE' then perform public.alertar('pix', 'Dados do PIX alterados (' || new.chave || ')', jsonb_build_object('campo', new.chave)); end if;
  end if;
  return new;
end; $$;
drop trigger if exists zz_alerta_pix on public.config_publica;
create trigger zz_alerta_pix before insert or update on public.config_publica for each row execute function public.tg_alerta_pix();

create or replace function public.tg_alerta_config() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.chave in ('asaas_key', 'asaas_env', 'smtp_user', 'smtp_pass') and (tg_op = 'INSERT' or old.valor is distinct from new.valor) then
    perform public.alertar('config', 'Configuração alterada: ' || case new.chave when 'asaas_key' then 'chave do Asaas' when 'asaas_env' then 'ambiente do Asaas' when 'smtp_user' then 'e-mail de envio' else 'senha de app do Gmail' end, jsonb_build_object('campo', new.chave));
  end if; return new;
end; $$;
drop trigger if exists zz_alerta_config on public.config;
create trigger zz_alerta_config after insert or update on public.config for each row execute function public.tg_alerta_config();

create or replace function public.tg_alerta_admin() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.papel in ('admin', 'superadmin') and (tg_op = 'INSERT' or old.papel is distinct from new.papel) then
    perform public.alertar('novo_admin', 'Novo ' || case new.papel when 'superadmin' then 'administrador do sistema' else 'administrador' end || ': ' || coalesce(nullif(new.nome, ''), new.email), jsonb_build_object('email', new.email, 'papel', new.papel));
  end if; return new;
end; $$;
drop trigger if exists zz_alerta_admin on public.admins;
create trigger zz_alerta_admin after insert or update on public.admins for each row execute function public.tg_alerta_admin();

drop trigger if exists zz_auditoria on public.seguranca;
create trigger zz_auditoria after insert or update or delete on public.seguranca for each row execute function public.auditar();
drop trigger if exists zz_auditoria on public.aprovacoes;
create trigger zz_auditoria after insert or update or delete on public.aprovacoes for each row execute function public.auditar();

create or replace function public.backup_dados() returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb := '{}'; t text; j jsonb;
begin
  if not (public.is_superadmin() or coalesce(auth.role(), '') = 'service_role') then raise exception 'Somente o administrador do sistema.'; end if;
  foreach t in array array['cargos','horarios','contratos','assinaturas','parcelas','eventos','frequencia','comunicados','despesas','pre_matriculas','convites','config_publica','modelos'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    r := r || jsonb_build_object(t, j);
  end loop;
  update public.seguranca set ultimo_backup = now() where id = 1;
  insert into public.backups_log(tipo, detalhe) values ('backup', case when auth.uid() is null then 'automático' else 'manual: ' || coalesce((select email from public.admins where user_id = auth.uid()), '') end);
  return jsonb_build_object('sistema', 'Espaço Pequeno Aprendiz', 'versao', 1, 'gerado_em', now()) || jsonb_build_object('dados', r);
end; $$;
revoke execute on function public.backup_dados() from public, anon; grant execute on function public.backup_dados() to authenticated, service_role;

create or replace function public.restaurar_backup(p jsonb, p_modo text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t text; cols text; pk text; upd text; n int; res jsonb := '{}'; d jsonb := coalesce(p->'dados', p);
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  if coalesce(p->>'sistema', '') <> 'Espaço Pequeno Aprendiz' then raise exception 'Arquivo de backup inválido.'; end if;
  perform set_config('app.purga', '1', true);
  foreach t in array array['cargos','horarios','contratos','assinaturas','parcelas','eventos','frequencia','comunicados','despesas','pre_matriculas','convites','config_publica','modelos'] loop
    if jsonb_typeof(d->t) = 'array' and jsonb_array_length(d->t) > 0 then
      select string_agg(quote_ident(column_name), ',' order by ordinal_position) into cols from information_schema.columns where table_schema = 'public' and table_name = t and is_generated = 'NEVER';
      select string_agg(quote_ident(a.attname), ',') into pk from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = ('public.' || t)::regclass and i.indisprimary;
      select string_agg(quote_ident(column_name) || ' = excluded.' || quote_ident(column_name), ',') into upd from information_schema.columns where table_schema = 'public' and table_name = t and is_generated = 'NEVER';
      execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict (%s) do %s', t, cols, cols, t, pk,
        case when p_modo = 'sobrescrever' then 'update set ' || upd else 'nothing' end) using d->t;
      get diagnostics n = row_count; res := res || jsonb_build_object(t, n);
    end if;
  end loop;
  perform set_config('app.purga', '', true);
  insert into public.backups_log(tipo, detalhe) values ('restauracao', p_modo || ' por ' || coalesce((select email from public.admins where user_id = auth.uid()), '') || ' (backup de ' || coalesce(p->>'gerado_em', '?') || ')');
  perform public.alertar('restauracao', 'Backup restaurado (' || p_modo || ')', jsonb_build_object('backup_de', p->>'gerado_em', 'registros', res));
  return res;
end; $$;
revoke execute on function public.restaurar_backup(jsonb, text) from public, anon; grant execute on function public.restaurar_backup(jsonb, text) to authenticated;

create or replace function public.saude_info() returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.seguranca; r jsonb; ult timestamptz;
begin
  if not (public.is_superadmin() or coalesce(auth.role(), '') = 'service_role') then raise exception 'Somente o administrador do sistema.'; end if;
  select * into s from public.seguranca where id = 1;
  ult := greatest(s.ultima_atividade, (select max(em) from public.acessos), (select max(em) from public.backups_log where tipo = 'keepalive'));
  r := jsonb_build_object(
    'banco_mb', round(pg_database_size(current_database()) / 1048576.0, 1),
    'ultima_atividade', ult,
    'ultimo_backup', s.ultimo_backup,
    'contratos', (select count(*) from public.contratos), 'parcelas', (select count(*) from public.parcelas),
    'alertas_novos', (select count(*) from public.alertas where not lido),
    'aprovacoes_pendentes', (select count(*) from public.aprovacoes where status = 'pendente'),
    'lixeira', (select count(*) from public.lixeira),
    'erros', coalesce((select jsonb_agg(e) from (select em, origem, mensagem from public.erros order by em desc limit 15) e), '[]'),
    'rotinas', coalesce((select jsonb_agg(b) from (select em, tipo, detalhe, ok from public.backups_log where tipo <> 'keepalive' order by em desc limit 10) b), '[]'),
    'seguranca', to_jsonb(s));
  return r;
end; $$;
revoke execute on function public.saude_info() from public, anon; grant execute on function public.saude_info() to authenticated, service_role;

create or replace function public.relatorio_governanca(p_ini date, p_fim date) returns jsonb language plpgsql security definer set search_path = public as $$
declare a timestamptz := p_ini::timestamptz; b timestamptz := (p_fim + 1)::timestamptz;
begin
  if not (public.is_superadmin() or coalesce(auth.role(), '') = 'service_role') then raise exception 'Somente o administrador do sistema.'; end if;
  return jsonb_build_object('ini', p_ini, 'fim', p_fim, 'gerado_em', now(),
    'acessos', coalesce((select jsonb_agg(x order by x.total desc) from (select coalesce(nullif(ad.nome, ''), ad.email) usuario, ad.papel, count(*) total, max(ac.em) ultimo, count(distinct ac.aparelho) aparelhos from public.acessos ac join public.admins ad on ad.user_id = ac.user_id where ac.em >= a and ac.em < b group by 1, 2) x), '[]'),
    'alteracoes', coalesce((select jsonb_agg(x order by x.total desc) from (select tabela, operacao, count(*) total from public.auditoria where em >= a and em < b group by 1, 2) x), '[]'),
    'por_usuario', coalesce((select jsonb_agg(x order by x.total desc) from (select coalesce(email, 'Sistema') usuario, count(*) total from public.auditoria where em >= a and em < b group by 1) x), '[]'),
    'config', coalesce((select jsonb_agg(x order by x.em) from (select em, coalesce(email, 'Sistema') usuario, tabela, operacao, registro_id from public.auditoria where em >= a and em < b and tabela in ('config','config_publica','cargos','admins','sistema_estado','seguranca','modelos')) x), '[]'),
    'sensiveis', coalesce((select jsonb_agg(x order by x.em) from (select em, tipo, titulo from public.alertas where em >= a and em < b) x), '[]'),
    'aprovacoes', coalesce((select jsonb_agg(x order by x.em) from (select em, tipo, descricao, status, email, decidido_por from public.aprovacoes where em >= a and em < b) x), '[]'),
    'fin', jsonb_build_object(
      'recebido', (select coalesce(sum(valor), 0) from public.parcelas where status = 'pago' and pago_em between p_ini and p_fim),
      'previsto', (select coalesce(sum(valor), 0) from public.parcelas where status <> 'cancelado' and vencimento between p_ini and p_fim),
      'em_atraso', (select coalesce(sum(valor), 0) from public.parcelas where status = 'pendente' and vencimento < least(p_fim + 1, current_date)),
      'despesas', (select coalesce(sum(valor), 0) from public.despesas where data between p_ini and p_fim),
      'contratos_assinados', (select count(*) from public.contratos where tipo = 'contrato' and assinado_em >= a and assinado_em < b),
      'rescisoes', (select count(*) from public.contratos where tipo = 'rescisao' and status = 'assinado' and assinado_em >= a and assinado_em < b)));
end; $$;
revoke execute on function public.relatorio_governanca(date, date) from public, anon; grant execute on function public.relatorio_governanca(date, date) to authenticated, service_role;
