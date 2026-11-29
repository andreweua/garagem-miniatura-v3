import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart3, Heart, Layers, TrendingUp, Wallet } from 'lucide-react';
import type { Collection } from '../../core/domain/types';
import { collectionRepo } from '../../core/storage/collectionRepository';

interface AnalyticsViewProps {
  collection: Collection;
  currency: string;
}

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(value);
}

export function AnalyticsView({ collection, currency }: AnalyticsViewProps) {
  const stats = useLiveQuery(
    () => collectionRepo.getCollectionStats(collection.id),
    [collection.id]
  );

  if (!stats) return null;

  const diff = stats.totalEstimatedValue - stats.totalInvested;
  const pct = stats.totalInvested > 0 ? Math.round((diff / stats.totalInvested) * 100) : 0;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Estatísticas — {collection.name}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Visão consolidada do seu acervo, categorias e estimativa patrimonial.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Na Coleção</span>
            <Layers className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{stats.ownedCount}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {stats.totalItems} registros no total
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Desejos</span>
            <Heart className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{stats.wishlistCount}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {stats.tradeCount} para troca
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total Investido</span>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatMoney(stats.totalInvested, currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Itens ativos no acervo</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Valor Estimado</span>
            <TrendingUp className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-lg font-extrabold">
            {formatMoney(stats.totalEstimatedValue, currency)}
          </p>
          <p className={`mt-0.5 text-[11px] font-semibold ${diff >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {diff >= 0 ? '+' : ''}
            {pct}% sobre o investido
          </p>
        </div>
      </div>

      {/* Distribuição por Categoria */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold">Por Categoria</h3>
          </div>
          {stats.byCategory.length === 0 ? (
            <p className="text-xs text-slate-500">Cadastre itens para visualizar o gráfico.</p>
          ) : (
            <div className="space-y-3">
              {stats.byCategory.map((row) => {
                const width = Math.max(8, Math.round((row.count / stats.totalItems) * 100));
                return (
                  <div key={row.category}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{row.category}</span>
                      <span className="font-bold text-slate-500">{row.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-500" />
            <h3 className="text-sm font-bold">Principais Fabricantes / Origens</h3>
          </div>
          {stats.byAttributeTop.length === 0 ? (
            <p className="text-xs text-slate-500">
              Preencha o fabricante na ficha técnica para acompanhar o ranking.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.byAttributeTop.map((row) => {
                const width = Math.max(8, Math.round((row.count / stats.totalItems) * 100));
                return (
                  <div key={row.label}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{row.label}</span>
                      <span className="font-bold text-slate-500">{row.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
