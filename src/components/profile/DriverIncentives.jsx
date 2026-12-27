import React from 'react';
import { INCENTIVOS_MOTORISTA } from '../../data/pousoAlegreData';

export default function DriverIncentives() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-5">
        <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 mb-2">
          Para motoristas parceiros
        </span>
        <h2 className="text-2xl font-bold text-gray-900">
          Mais lucro para quem roda em Pouso Alegre
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Com taxa de apenas 5%, você fica com 95% de cada corrida ou entrega.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {INCENTIVOS_MOTORISTA.map((item, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition"
          >
            <div className="w-9 h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center font-bold text-sm mb-3">
              {idx + 1}
            </div>
            <h3 className="font-bold text-gray-900 text-base mb-1.5">
              {item.titulo}
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              {item.texto}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
