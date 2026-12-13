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
  if (error) throw error;
  return data;
}

export async function atualizarStatusAgendamento(id, status) {
  if (!supabase) return { id, status };
  const { data, error } = await supabase
    .from("agendamentos")
    .update({ status, atualizado_em: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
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
