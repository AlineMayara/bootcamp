import { useCallback, useEffect, useRef, useState } from 'react'

import { buildAIPrompt } from '@/data/aiPrompt'
import type { CoachMessage, SimulationRecord } from '@/data/simulation'
import { useSimulationStorage } from '@/hooks/useSimulationStorage'
import { askFinancialCoach, getInsight, type InsightData } from '@/services/aiService'

const createMessageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const useInsight = (id: string) => {
  const isRequestPending = useRef(false)
  const { getFormData, updateSimulation } = useSimulationStorage()

  const [insight, setInsight] = useState<InsightData | null>(() => {
    const simulation = getFormData(id)

    if (simulation?.insight) {
      return simulation.insight
    }

    return null
  })

  const [conversation, setConversation] = useState<CoachMessage[]>(() => {
    const simulation = getFormData(id)
    return simulation?.coachHistory ?? []
  })

  const [isLoading, setIsLoading] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [coachError, setCoachError] = useState<string | null>(null)

  useEffect(() => {
    const simulation = getFormData(id)
    setInsight(simulation?.insight ?? null)
    setConversation(simulation?.coachHistory ?? [])
  }, [getFormData, id])

  const fetchInsight = useCallback(
    async (simulationId: string) => {
      const simulation = getFormData(simulationId)

      if (!simulation) {
        setError('Simulação não encontrada.')
        return
      }

      isRequestPending.current = true
      setIsLoading(true)
      setError(null)

      try {
        const prompt = buildAIPrompt(simulation)
        const data = await getInsight(prompt)
        setInsight(data)

        updateSimulation(simulationId, {
          ...simulation,
          insight: data,
        } as SimulationRecord)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao gerar o diagnóstico. Tente novamente.'
        setError(msg)
      } finally {
        isRequestPending.current = false
        setIsLoading(false)
      }
    },
    [getFormData, updateSimulation],
  )

  const askQuestion = useCallback(
    async (question: string) => {
      const trimmedQuestion = question.trim()

      if (!trimmedQuestion) {
        return
      }

      const simulation = getFormData(id)

      if (!simulation) {
        setCoachError('Simulação não encontrada.')
        return
      }

      const userMessage: CoachMessage = {
        id: createMessageId(),
        role: 'user',
        content: trimmedQuestion,
        createdAt: new Date().toISOString(),
      }

      const nextHistory = [...conversation, userMessage]
      setConversation(nextHistory)
      setCoachError(null)
      setIsAsking(true)

      updateSimulation(id, {
        ...simulation,
        coachHistory: nextHistory,
      } as SimulationRecord)

      try {
        const answer = await askFinancialCoach(simulation, trimmedQuestion, nextHistory)
        const aiMessage: CoachMessage = {
          id: createMessageId(),
          role: 'assistant',
          content: answer,
          createdAt: new Date().toISOString(),
        }

        const finalHistory = [...nextHistory, aiMessage]
        setConversation(finalHistory)
        updateSimulation(id, {
          ...simulation,
          insight: simulation.insight,
          coachHistory: finalHistory,
        } as SimulationRecord)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao responder sua pergunta.'
        setCoachError(msg)
      } finally {
        setIsAsking(false)
      }
    },
    [conversation, getFormData, id, updateSimulation],
  )

  useEffect(() => {
    // Evita loop infinito de requisições para a API do Gemini
    if (insight || isLoading || error || isRequestPending.current) {
      return
    }

    fetchInsight(id)
  }, [id, insight, isLoading, error, fetchInsight])

  return {
    insight,
    isLoading,
    error,
    fetchInsight,
    conversation,
    isAsking,
    coachError,
    askQuestion,
  }
}