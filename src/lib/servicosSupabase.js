import { supabase } from "./supabaseClient";

export async function listarRotasBase() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("rotas_base")
    .select("*")
    .eq("ativa", true)
    .order("nome", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function listarPlanosTarifas() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("planos_tarifas")
    .select("*")
    .eq("ativo", true)
    .order("preco_brl", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function listarMotoristasAtivos() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("motoristas_veiculos")
    .select("*")
    .eq("status", "ativo")
    .order("nome", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function listarAgendamentos(dataInicio = null) {
  if (!supabase) return [];
  let query = supabase
    .from("agendamentos")
    .select("*")
    .order("horario_ida", { ascending: true });
  if (dataInicio) {
    query = query.eq("data_inicio", dataInicio);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function criarAgendamento(payload) {
  if (!supabase) return { id: `local-${Date.now()}`, ...payload };
  const { data, error } = await supabase
    .from("agendamentos")
    .insert([payload])
    .select()
    .single();
  if (error) {
    // Fallback caso colunas novas da Etapa 3 ainda nao tenham sido aplicadas no banco
    const {
      pin_embarque,
      status_pagamento,
      taxa_plataforma_brl,
      repasse_motorista_brl,
      txid_pix,
      avaliacao_cliente,
      ...payloadBase
    } = payload;
    const retry = await supabase.from("agendamentos").insert([payloadBase]).select().single();
    if (retry.error) throw retry.error;
    return { ...retry.data, pin_embarque, status_pagamento, taxa_plataforma_brl, repasse_motorista_brl };
  }
  return data;
}

export async function atualizarStatusAgendamento(id, status, camposExtras = {}) {
  if (!supabase) return { id, status, ...camposExtras };
  const { data, error } = await supabase
    .from("agendamentos")
    .update({ status, ...camposExtras, atualizado_em: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) {
    const retry = await supabase
      .from("agendamentos")
      .update({ status, atualizado_em: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    if (retry.error) throw retry.error;
    return { ...retry.data, ...camposExtras };
  }
  return data;
}

export async function registrarExcecaoDiaria(payload) {
  if (!supabase) return { id: `exc-${Date.now()}`, ...payload };
  const { data, error } = await supabase
    .from("excecoes_diarias")
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listarMetricasCampanha() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("metricas_campanha")
    .select("*")
    .order("data_referencia", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function registrarMetricaCampanha(payload) {
  if (!supabase) return { id: `camp-${Date.now()}`, ...payload };
  const { data, error } = await supabase
    .from("metricas_campanha")
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function obterCarteiraMotorista() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from("carteiras").select("*").limit(1).maybeSingle();
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function listarTransacoesWallet() {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("transacoes_financeiras")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(30);
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function registrarTransacaoWallet(payload) {
  if (!supabase) return { id: `tx-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
  try {
    const { data, error } = await supabase
      .from("transacoes_financeiras")
      .insert([payload])
      .select()
      .single();
    if (error) return { id: `tx-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
    return data;
  } catch {
    return { id: `tx-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
  }
}

export async function registrarSaquePixWallet(payload) {
  if (!supabase) return { id: `pix-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
  try {
    const { data, error } = await supabase
      .from("repasses_pix")
      .insert([payload])
      .select()
      .single();
    if (error) return { id: `pix-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
    return data;
  } catch {
    return { id: `pix-${Date.now()}`, criado_em: new Date().toISOString(), ...payload };
  }
}
