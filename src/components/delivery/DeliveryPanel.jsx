import React, { useEffect, useMemo, useState } from 'react';
import { ZONAS_PA, LOCAIS_POUSO_ALEGRE, calcularPrecoRotaViva } from '../../data/locaisPousoAlegre';

export default function DeliveryPanel({ onSolicitarEnvio, onPreviewRota }) {
  const [tipo, setTipo] = useState('enviar');
  const [remetente, setRemetente] = useState('');
  const [destinatario, setDestinatario] = useState('');
  const [descricao, setDescricao] = useState('');

  const cotacao = useMemo(() => {
    const norm = (v) => v.trim().toLowerCase();
    const origem = LOCAIS_POUSO_ALEGRE.find((l) => norm(l.nome) === norm(remetente));
    const destino = LOCAIS_POUSO_ALEGRE.find((l) => norm(l.nome) === norm(destinatario));
    let distanciaKm = 5;
    if (origem?.lat != null && origem?.lng != null && destino?.lat != null && destino?.lng != null) {
      const toRad = (v) => (v * Math.PI) / 180;
      const dLat = toRad(destino.lat - origem.lat);
      const dLng = toRad(destino.lng - origem.lng);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(origem.lat)) * Math.cos(toRad(destino.lat)) * Math.sin(dLng / 2) ** 2;
      distanciaKm = Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.25).toFixed(1));
    }
    const duracaoMin = Math.max(8, Math.round(distanciaKm * 3));
    const zonaDestino = destino?.zona || ZONAS_PA?.[0]?.id || 'central';
    const preco = calcularPrecoRotaViva({ distanciaKm, duracaoMin, zonaDestino });
    const valor = typeof preco === 'number' ? preco : (preco?.precoFinal ?? preco?.valor ?? 16.0);
    return {
      valor,
      distanciaKm,
      duracaoMin,
      origemCoord: origem?.lat != null && origem?.lng != null ? { lat: origem.lat, lng: origem.lng } : null,
      destinoCoord: destino?.lat != null && destino?.lng != null ? { lat: destino.lat, lng: destino.lng } : null,
    };
  }, [remetente, destinatario]);

  const valorBase = cotacao.valor;
  const taxaPlataforma = valorBase * 0.05;
  const repasseEntregador = valorBase - taxaPlataforma;

  useEffect(() => {
    if (!onPreviewRota) return;
    if (!remetente.trim() || !destinatario.trim()) return;
    onPreviewRota({
      origem: remetente.trim(),
      destino: destinatario.trim(),
      origemCoord: cotacao.origemCoord,
      destinoCoord: cotacao.destinoCoord,
      distanciaKm: cotacao.distanciaKm,
      tempoEstimadoMin: cotacao.duracaoMin,
      valor: valorBase,
      tipo: `Envio (${tipo})`,
    });
  }, [onPreviewRota, remetente, destinatario, cotacao, valorBase, tipo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!remetente.trim() || !destinatario.trim()) return;
    if (onSolicitarEnvio) {
      onSolicitarEnvio({
        tipo,
        remetente,
        destinatario,
        descricao,
        origemCoord: cotacao.origemCoord,
        destinoCoord: cotacao.destinoCoord,
        distanciaKm: cotacao.distanciaKm,
        tempoEstimadoMin: cotacao.duracaoMin,
        valor: valorBase,
        taxaPlataforma,
        repasseEntregador,
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <h2 className="text-xl font-bold text-gray-900 mb-1">Envios</h2>
      <p className="text-xs text-gray-500 mb-4">
        Peça a um entregador parceiro em Pouso Alegre para levar encomendas sem perda de tempo.
      </p>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          { id: 'enviar', label: 'Enviar' },
          { id: 'receber', label: 'Receber' },
          { id: 'retirar', label: 'Retirar na loja' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTipo(item.id)}
            className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
              tipo === item.id
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          list="locais-pa-envios"
          value={remetente}
          onChange={(e) => setRemetente(e.target.value)}
          placeholder="Escolha a localização do remetente"
          className="w-full px-4 py-3 rounded-xl bg-gray-100 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <input
          type="text"
          list="locais-pa-envios"
          value={destinatario}
          onChange={(e) => setDestinatario(e.target.value)}
          placeholder="Escolha a localização do destinatário"
          className="w-full px-4 py-3 rounded-xl bg-gray-100 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <datalist id="locais-pa-envios">
          {LOCAIS_POUSO_ALEGRE.map((local) => (
            <option key={local.id} value={local.nome} />
          ))}
        </datalist>

        <input
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="O que vai ser enviado? (ex.: chave, documento, açaí)"
          className="w-full px-4 py-3 rounded-xl bg-gray-100 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <div className="flex items-center justify-between text-xs text-gray-600 bg-emerald-50/70 px-3 py-2 rounded-xl">
          <span>Distância est.: ~{cotacao.distanciaKm} km</span>
          <span>Tempo est.: ~{cotacao.duracaoMin} min</span>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-xl">
          <span>Taxa RotaViva (5%): R$ {taxaPlataforma.toFixed(2).replace('.', ',')}</span>
          <span className="font-semibold text-emerald-700">
            Entregador recebe: R$ {repasseEntregador.toFixed(2).replace('.', ',')}
          </span>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-sm transition"
        >
          Pesquisar entregador — R$ {valorBase.toFixed(2).replace('.', ',')}
        </button>
      </form>
    </div>
  );
}
