import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { PageHero } from '@/components/shared/PageHero'
import { Button } from '@/components/shared/Button'
import { useSimulationStorage } from '@/hooks/useSimulationStorage'
import { calcMonthlySavings } from '@/utils/simulation'

export function SimulationHistoryPage() {
  const { listSimulations, deleteSimulation } = useSimulationStorage()
  const [items, setItems] = useState(() => listSimulations())
  const navigate = useNavigate()

  useEffect(() => {
    setItems(listSimulations())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDelete = (id: string) => {
    if (!confirm('Deseja realmente excluir essa simulação?')) return

    deleteSimulation(id)
    setItems(listSimulations())
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <PageHero
        title="Histórico de simulações"
        subtitle="Acompanhe o histórico de seus planos financeiros."
      />

      <div className="flex flex-col gap-6">
        {items.length === 0 && (
          <p className="text-muted-foreground">Nenhuma simulação salva.</p>
        )}

        {items.map((sim) => {
          const monthly = calcMonthlySavings(sim)

          return (
            <div
              key={sim.id}
              className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary-button">
                  <div className="text-primary-foreground">💜</div>
                </div>

                <div>
                  <div className="font-semibold">{sim.goalName}</div>
                  <div className="text-xs text-muted-foreground">{new Date().toLocaleDateString('pt-BR')}</div>
                </div>
              </div>

              <div className="mt-3 grid w-full grid-cols-1 gap-2 sm:mt-0 sm:w-auto sm:grid-cols-3 sm:gap-6">
                <div>
                  <div className="text-xs text-muted-foreground">CUSTO DA META</div>
                  <div className="font-semibold">R$ {sim.goalAmount}</div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground">PRAZO</div>
                  <div className="font-semibold">{sim.goalDeadline} meses</div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground">ECONOMIA MENSAL</div>
                  <div className="font-semibold">R$ {monthly.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 sm:mt-0">
                <button
                  aria-label="Excluir simulação"
                  onClick={() => handleDelete(sim.id)}
                  className="rounded-md bg-transparent p-2 text-destructive hover:opacity-80"
                >
                  <Trash2 size={18} />
                </button>

                <Button
                  variant="secondary"
                  onClick={() => navigate(`/resultado/${sim.id}`)}
                >
                  Ver detalhes
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
