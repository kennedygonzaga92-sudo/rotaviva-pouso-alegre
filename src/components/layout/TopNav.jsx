import React, { useState } from 'react';

export default function TopNav({ abaAtiva, setAbaAtiva, saldo = 0, usuario = 'Passageiro', onTrocarModo, modo = 'passageiro' }) {
  const [menuAberto, setMenuAberto] = useState(false);

  const abas = [
    { id: 'viagem', label: 'Viagem' },
    { id: 'envios', label: 'Envios' },
    { id: 'fixas', label: 'Rotas Fixas' },
  ];

  return (
    <header className="w-full bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-gray-900">
            <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-lg text-sm">RV</span>
            <span>RotaViva</span>
          </div>

          <nav className="hidden sm:flex items-center gap-2">
            {abas.map((aba) => (
              <button
                key={aba.id}
                onClick={() => setAbaAtiva(aba.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  abaAtiva === aba.id
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {aba.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 relative">
          <button
            onClick={() => onTrocarModo && onTrocarModo()}
            className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
          >
            {modo === 'motorista' ? 'Modo Motorista' : 'Modo Passageiro'}
          </button>

          <button
            onClick={() => setAbaAtiva('atividade')}
            className="px-3 py-2 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
          >
            Atividade
          </button>

          <button
            onClick={() => setMenuAberto((v) => !v)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 hover:bg-gray-50 transition"
          >
            <div className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold">
              {usuario.slice(0, 1).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-sm font-medium text-gray-800">{usuario}</span>
          </button>

          {menuAberto && (
            <div className="absolute right-0 top-14 w-72 bg-white rounded-2xl shadow-xl border border-gray-200 p-4 z-50">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-bold text-gray-900">{usuario}</p>
                  <p className="text-xs text-gray-500">Pouso Alegre - MG</p>
                </div>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  Taxa 5%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <button
                  onClick={() => { setAbaAtiva('ajuda'); setMenuAberto(false); }}
                  className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-700"
                >
                  Ajuda
                </button>
                <button
                  onClick={() => { setAbaAtiva('carteira'); setMenuAberto(false); }}
                  className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-700"
                >
                  Carteira
                </button>
                <button
                  onClick={() => { setAbaAtiva('atividade'); setMenuAberto(false); }}
                  className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-700"
                >
                  Atividade
                </button>
              </div>

              <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-emerald-50 mb-3">
                <span className="text-xs font-medium text-emerald-800">RotaViva Cash / PIX</span>
                <span className="text-sm font-bold text-emerald-900">
                  R$ {Number(saldo).toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div className="flex flex-col text-sm text-gray-700 border-t border-gray-100 pt-2">
                <button
                  onClick={() => { setAbaAtiva('conta'); setMenuAberto(false); }}
                  className="text-left px-2 py-2 rounded-lg hover:bg-gray-50"
                >
                  Gerenciar conta
                </button>
                <button
                  onClick={() => { setAbaAtiva('promocoes'); setMenuAberto(false); }}
                  className="text-left px-2 py-2 rounded-lg hover:bg-gray-50"
                >
                  Promoções
                </button>
                <button
                  onClick={() => { setAbaAtiva('legal'); setMenuAberto(false); }}
                  className="text-left px-2 py-2 rounded-lg hover:bg-gray-50"
                >
                  Legal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
