import React, { useEffect, useMemo, useState } from 'react';
import { LOCAIS_SALVOS_PA, CATEGORIAS_VIAGEM } from '../../data/pousoAlegreData';

function calcularDistanciaKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const linhaReta = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((linhaReta * 1.25).toFixed(1));
}

function acharLocal(texto) {
  const q = (texto || "").trim().toLowerCase();
  if (!q) return null;
  return (
    LOCAIS_SALVOS_PA.find(
      (l) => l.nome.toLowerCase().includes(q) || l.endereco.toLowerCase().includes(q)
    ) || null
  );
}

export default function RidePanel({ onSolicitarCorrida, onPreviewRota }) {
  const [origem, setOrigem] = useState('');
  const [destino, setDestino] = useState('');
  const [campoFocado, setCampoFocado] = useState(null);
  const [quando, setQuando] = useState('agora');
  const [categoriaId, setCategoriaId] = useState('pop');
  const [precoBase] = useState(22.0);

  const categoriaSelecionada =
    CATEGORIAS_VIAGEM.find((c) => c.id === categoriaId) || CATEGORIAS_VIAGEM[0];
  const valorEstimado = precoBase * categoriaSelecionada.fator;
  const taxaPlataforma = valorEstimado * 0.05;
  const repasseMotorista = valorEstimado - taxaPlataforma;

  const selecionarLocal = (local) => {
    if (campoFocado === 'origem') {
      setOrigem(local.nome);
    } else if (campoFocado === 'destino') {
      setDestino(local.nome);
    } else if (!origem) {
      setOrigem(local.nome);
    } else {
      setDestino(local.nome);
    }
    setCampoFocado(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!origem.trim() || !destino.trim()) return;
    if (onSolicitarCorrida) {
      onSolicitarCorrida({
        origem,
        destino,
        quando,
        categoria: categoriaSelecionada,
        valor: valorEstimado,
        taxaPlataforma,
        repasseMotorista,
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <h2 className="text-xl font-bold text-gray-900 mb-1">Peça uma viagem</h2>
      <p className="text-xs text-gray-500 mb-4">
        Tarifa travada sem dinâmica abusiva em Pouso Alegre - MG.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <input
            type="text"
            value={origem}
            onFocus={() => setCampoFocado('origem')}
            onChange={(e) => setOrigem(e.target.value)}
            placeholder="Local de partida"
            className="w-full px-4 py-3 rounded-xl bg-gray-100 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="relative">
          <input
            type="text"
            value={destino}
            onFocus={() => setCampoFocado('destino')}
            onChange={(e) => setDestino(e.target.value)}
            placeholder="Local de destino"
            className="w-full px-4 py-3 rounded-xl bg-gray-100 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {campoFocado && (
          <div className="border border-gray-200 rounded-xl bg-white shadow-md overflow-hidden">
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-600">
              Locais salvos — Pouso Alegre
            </div>
            <ul className="max-h-48 overflow-y-auto divide-y divide-gray-100">
              {LOCAIS_SALVOS_PA.map((local) => (
                <li key={local.id}>
                  <button
                    type="button"
                    onClick={() => selecionarLocal(local)}
                    className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 transition"
                  >
                    <p className="text-sm font-medium text-gray-900">{local.nome}</p>
                    <p className="text-xs text-gray-500 truncate">{local.endereco}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-2">
          <select
            value={quando}
            onChange={(e) => setQuando(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-gray-100 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="agora">Embarcar agora</option>
            <option value="agendar">Agendar horário</option>
            <option value="semanal">Rota fixa (Seg a Sex)</option>
          </select>
        </div>

        <div className="pt-2">
          <p className="text-xs font-semibold text-gray-600 mb-2">Escolha a categoria</p>
          <div className="space-y-2">
            {CATEGORIAS_VIAGEM.map((cat) => {
              const ativo = cat.id === categoriaId;
              const preco = (precoBase * cat.fator).toFixed(2).replace('.', ',');
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setCategoriaId(cat.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition ${
                    ativo
                      ? 'border-gray-900 bg-gray-50 ring-1 ring-gray-900'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-gray-900">{cat.nome}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {cat.destaque}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{cat.descricao} • {cat.tempoEstimado}</p>
                  </div>
                  <span className="font-bold text-sm text-gray-900">R$ {preco}</span>
                </button>
              );
            })}
          </div>
        </div>

        {distanciaKm != null && (
          <div className="flex items-center justify-between text-xs text-gray-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
            <span>
              Rota estimada: <strong>{distanciaKm} km</strong> • ~<strong>{tempoEstimadoMin} min</strong>
            </span>
            <span className="font-semibold text-emerald-800">Base: R$ {precoBase.toFixed(2).replace(".", ",")}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-xl">
          <span>Taxa RotaViva (5%): R$ {taxaPlataforma.toFixed(2).replace('.', ',')}</span>
          <span className="font-semibold text-emerald-700">
            Motorista recebe: R$ {repasseMotorista.toFixed(2).replace('.', ',')}
          </span>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold text-sm transition"
        >
          Confirmar {categoriaSelecionada.nome} — R$ {valorEstimado.toFixed(2).replace('.', ',')}
        </button>
      </form>
    </div>
  );
}
