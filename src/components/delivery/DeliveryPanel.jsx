import React, { useState } from 'react';
import { ZONAS_PA, LOCAIS_POUSO_ALEGRE, calcularPrecoRotaViva } from '../../data/locaisPousoAlegre';

export default function DeliveryPanel({ onSolicitarEnvio }) {
  const [tipo, setTipo] = useState('enviar');
  const [remetente, setRemetente] = useState('');
  const [destinatario, setDestinatario] = useState('');
  const [descricao, setDescricao] = useState('');
  const [valorBase] = useState(16.0);

  const taxaPlataforma = valorBase * 0.05;
  const repasseEntregador = valorBase - taxaPlataforma;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!remetente.trim() || !destinatario.trim()) return;
    if (onSolicitarEnvio) {
      onSolicitarEnvio({
        tipo,
        remetente,
        destinatario,
        descricao,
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
