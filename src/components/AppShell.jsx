import React, { useState } from 'react';
import TopNav from './layout/TopNav';
import RidePanel from './ride/RidePanel';
import DeliveryPanel from './delivery/DeliveryPanel';
import DriverIncentives from './profile/DriverIncentives';
import RotaVivaPousoAlegre from './RotaVivaPousoAlegre';

export default function AppShell() {
  const [abaAtiva, setAbaAtiva] = useState('viagem');
  const [modo, setModo] = useState('passageiro');
  const [aviso, setAviso] = useState('');
  const [solicitacaoExterna, setSolicitacaoExterna] = useState(null);

  const mostrarAviso = (msg) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 4500);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <TopNav
        abaAtiva={abaAtiva}
        setAbaAtiva={setAbaAtiva}
        modo={modo}
        onTrocarModo={() => setModo((m) => (m === 'passageiro' ? 'motorista' : 'passageiro'))}
        usuario={modo === 'motorista' ? 'Motorista Parceiro' : 'Passageiro'}
        saldo={0}
      />

      {aviso && (
        <div className="max-w-7xl w-full mx-auto px-4 mt-4">
          <div className="bg-emerald-600 text-white text-sm font-medium px-4 py-3 rounded-xl shadow">
            {aviso}
          </div>
        </div>
      )}

      <main className="flex-1 w-full">
        {(abaAtiva === 'viagem' || abaAtiva === 'envios') && (
          <section className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              {abaAtiva === 'viagem' ? (
                <RidePanel
                  onPreviewRota={(dados) =>
                    setSolicitacaoExterna({
                      ...dados,
                      confirmada: false,
                      ts: Date.now(),
                    })
                  }
                  onSolicitarCorrida={(dados) => {
                    setSolicitacaoExterna({
                      origem: dados.origem,
                      destino: dados.destino,
                      origemCoord: dados.origemCoord || null,
                      destinoCoord: dados.destinoCoord || null,
                      distanciaKm: dados.distanciaKm ?? null,
                      tempoEstimadoMin: dados.tempoEstimadoMin ?? null,
                      valor: dados.valor,
                      tipo: dados.categoria?.nome || 'Viagem',
                      confirmada: true,
                      ts: Date.now(),
                    });
                    mostrarAviso(
                      `Solicitação ${dados.categoria.nome} criada: ${dados.origem} → ${dados.destino} (R$ ${dados.valor.toFixed(2).replace('.', ',')}).`
                    );
                  }}
                />
              ) : (
                <DeliveryPanel
                  onPreviewRota={(dados) => setSolicitacaoExterna({ ...dados, confirmada: false, ts: Date.now() })}
                  onSolicitarEnvio={(dados) => {
                    setSolicitacaoExterna({
                      origem: dados.remetente,
                      destino: dados.destinatario,
                      origemCoord: dados.origemCoord || null,
                      destinoCoord: dados.destinoCoord || null,
                      distanciaKm: dados.distanciaKm ?? null,
                      tempoEstimadoMin: dados.tempoEstimadoMin ?? null,
                      valor: dados.valor,
                      tipo: dados.tipo ? `Envio (${dados.tipo})` : 'Envio',
                      confirmada: true,
                      ts: Date.now(),
                    });
                    mostrarAviso(
                      `Envio solicitado (${dados.tipo}): ${dados.remetente} → ${dados.destinatario} (R$ ${dados.valor.toFixed(2).replace('.', ',')}).`
                    );
                  }}
                />
              )}
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Mapa ao vivo, Rotas Fixas & Carteira PIX
                </p>
                <RotaVivaPousoAlegre solicitacaoExterna={solicitacaoExterna} />
              </div>
            </div>
          </section>
        )}

        {abaAtiva !== 'viagem' && abaAtiva !== 'envios' && (
          <section className="max-w-7xl mx-auto px-4 py-6">
            <RotaVivaPousoAlegre solicitacaoExterna={solicitacaoExterna} />
          </section>
        )}

        <DriverIncentives />
      </main>
    </div>
  );
}
