create or replace function public.encerrar_sessao(p_id uuid, p_user uuid default null) returns int language plpgsql security definer set search_path = public, auth as $$
declare n int; quem text;
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  if p_user is not null then
    select email into quem from public.admins where user_id = p_user;
    delete from auth.sessions where user_id = p_user and id::text <> coalesce(auth.jwt()->>'session_id', ''); get diagnostics n = row_count;
  else
    select a.email into quem from auth.sessions s join public.admins a on a.user_id = s.user_id where s.id = p_id;
    delete from auth.sessions where id = p_id; get diagnostics n = row_count;
  end if;
  perform public.alertar('sessao_encerrada', 'Sessão encerrada remotamente: ' || coalesce(quem, '?'), jsonb_build_object('alvo', quem, 'quantidade', n));
  return n;
end; $$;
revoke execute on function public.encerrar_sessao(uuid, uuid) from public, anon; grant execute on function public.encerrar_sessao(uuid, uuid) to authenticated;

create or replace function public.tg_lixeira() returns trigger language plpgsql security definer set search_path = public as $$
declare d text; o jsonb := to_jsonb(old);
begin
  if coalesce(current_setting('app.purga', true), '') = '1' then return old; end if;
  if tg_table_name = 'contratos' and o->>'status' <> 'rascunho' then return old; end if;
  d := case tg_table_name
    when 'despesas' then 'Despesa: ' || coalesce(o->>'descricao', '') || ' (R$ ' || coalesce(o->>'valor', '') || ')'
    when 'horarios' then 'Horário: ' || coalesce(o->>'nome', '')
    when 'cargos' then 'Cargo: ' || coalesce(o->>'nome', '')
    when 'contratos' then 'Rascunho de contrato nº ' || coalesce(o->>'codigo', '') || ' (' || coalesce(o->>'aluno', '') || ')'
    when 'convites' then 'Solicitação de preenchimento: ' || coalesce(o->>'nome_ref', '')
    when 'pre_matriculas' then 'Pré-matrícula: ' || coalesce(o->>'aluno', '')
    else tg_table_name end;
  insert into public.lixeira(tabela, registro_id, descricao, dados, excluido_por) values (tg_table_name, o->>'id', d, o, (select email from public.admins where user_id = auth.uid()));
  return old;
end; $$;
do $$ declare t text; begin foreach t in array array['despesas','horarios','cargos','contratos','convites','pre_matriculas'] loop
  execute format('drop trigger if exists zz_lixeira on public.%I', t);
  execute format('create trigger zz_lixeira before delete on public.%I for each row execute function public.tg_lixeira()', t);
end loop; end $$;

create or replace function public.lixeira_restaurar(p_id uuid) returns text language plpgsql security definer set search_path = public as $$
declare l public.lixeira;
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  select * into l from public.lixeira where id = p_id; if l.id is null then raise exception 'Item não encontrado na lixeira.'; end if;
  if l.tabela not in ('despesas','horarios','cargos','contratos','convites','pre_matriculas') then raise exception 'Tipo de item não restaurável.'; end if;
  execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1) on conflict do nothing', l.tabela, l.tabela) using l.dados;
  delete from public.lixeira where id = p_id;
  return l.descricao;
end; $$;
create or replace function public.lixeira_apagar(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superadmin() or not public.mfa_ok() then raise exception 'Somente o administrador do sistema.'; end if;
  if p_id is null then delete from public.lixeira where true; else delete from public.lixeira where id = p_id; end if;
end; $$;
revoke execute on function public.lixeira_restaurar(uuid), public.lixeira_apagar(uuid) from public, anon;
grant execute on function public.lixeira_restaurar(uuid), public.lixeira_apagar(uuid) to authenticated;

create or replace function public.excluir_contrato(p_id uuid) returns json language plpgsql security definer set search_path = public as $$
declare eu public.admins; c public.contratos; n_asaas int;
begin
  select * into eu from public.admins where user_id = auth.uid();
  if eu is null or not eu.ativo or eu.papel <> 'superadmin' or not public.mfa_ok() then raise exception 'Somente o administrador do sistema pode excluir contratos.'; end if;
  select * into c from public.contratos where id = p_id;
  if c is null then raise exception 'Contrato não encontrado.'; end if;
  select count(*) into n_asaas from public.parcelas where contrato_id = p_id and status = 'pendente' and asaas_payment_id is not null;
  perform set_config('app.purga', '1', true);
  delete from public.convites where contrato_id = p_id;
  delete from public.contratos where id = p_id;
  perform set_config('app.purga', '', true);
  perform public.alertar('exclusao', 'Contrato nº ' || c.codigo || ' excluído definitivamente (' || coalesce(c.aluno, '') || ')', jsonb_build_object('codigo', c.codigo, 'aluno', c.aluno, 'status', c.status));
  return json_build_object('ok', true, 'codigo', c.codigo, 'asaas_pendentes', n_asaas);
end; $$;

create or replace function public.limpeza_diaria() returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.purga', '1', true);
  delete from public.lixeira where em < now() - interval '30 days';
  delete from public.acessos where em < now() - interval '400 days';
  delete from public.falhas_login where em < now() - interval '30 days';
  delete from public.erros where em < now() - interval '90 days';
  delete from public.backups_log where tipo = 'keepalive' and em < now() - interval '30 days';
end; $$;
revoke execute on function public.limpeza_diaria() from public, anon, authenticated;
