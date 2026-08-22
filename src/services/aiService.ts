import { buildCoachPrompt } from '@/data/aiPrompt'
import type { CoachMessage, SimulationRecord } from '@/data/simulation'

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text?: string }>
    }
  }>
}

export interface InsightData {
  feasibility: {
    status: 'viable' | 'needs_adjustment' | 'unfeasible'
    content: string
  }
  diagnosis: {
    content: string
  }
  suggestions: {
    items: string[]
  }
  extraIncome: {
    items: string[]
  }
  investment: {
    items: string[]
  }
  motivation: {
    content: string
  }
}

const API_KEY = String(import.meta.env.VITE_GEMINI_API_KEY || '').trim()
const MODEL_NAME = 'gemini-3.1-flash-lite'
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`

const getGeminiText = (response: GeminiResponse | undefined) => {
  const text = response?.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('\n')
    .trim()

  if (!text) {
    return null
  }

  return text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim()
}

const callGeminiAPI = async (prompt: string) => {
  if (!API_KEY) {
    throw new Error('Chave da API do Gemini não configurada. Adicione VITE_GEMINI_API_KEY no arquivo .env.local.')
  }

  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  })

  if (!response.ok) {
    throw new Error(`Erro na requisição: ${response.status}`)
  }

  return (await response.json()) as GeminiResponse
}

const mockInsight = (): InsightData => {
  // Basic mock derived from prompt to help development when API key is not provided
  return {
    feasibility: {
      status: 'needs_adjustment',
      content:
        'A meta parece alcançável mas exige pequenos ajustes no prazo e nas economias mensais.',
    },
    diagnosis: {
      content:
        'Com base nas informações fornecidas, sua renda atual permite acomodar essa meta se reduzir algumas despesas ou estender o prazo.',
    },
    suggestions: {
      items: [
        'Revise assinaturas e gastos não essenciais',
        'Considere estender o prazo em 3-6 meses',
      ],
    },
    extraIncome: {
      items: ['Vender itens usados', 'Renda extra com freelances'],
    },
    investment: {
      items: ['Tesouro Direto', 'CDBs de liquidez gradual'],
    },
    motivation: {
      content:
        'Lembre-se do seu objetivo — pequenas ações consistentes geram grandes resultados.',
    },
  }
}

const mockCoachAnswer = (
  simulation: SimulationRecord,
  question: string,
  history: CoachMessage[] = [],
) => {
  const text = question.toLowerCase()
  const debts = Number.parseFloat(
    String(simulation.debts).replace(/[R$\.\s]/g, '').replace(',', '.'),
  )

  if (text.includes('dívida') || text.includes('divida')) {
    return `Você já está com um compromisso mensal de R$ ${Number.isNaN(debts) ? simulation.debts : debts.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} em parcelas. O ideal é manter esse valor abaixo de 30% da sua renda e, se possível, priorizar a quitação da dívida mais cara antes de ampliar outros gastos. Com a sua renda atual, vale revisar se esse pagamento está deixando o orçamento apertado.`
  }

  if (text.includes('gasto') || text.includes('economizar')) {
    return `Para melhorar a sua situação, a primeira etapa é olhar os gastos fixos e os itens que aparecem sem muito esforço. Com a renda de ${simulation.income} e custos de ${simulation.expenses}, o seu maior ajuste pode estar em reduzir despesas recorrentes ou renegociar contratos. Isso aumenta sua margem de sobra e ajuda a cumprir a meta de ${simulation.goalName}.`
  }

  if (text.includes('invest')) {
    return `Se a sua meta for de médio prazo, o mais adequado costuma ser começar com uma reserva em conta de emergência e, em seguida, aplicar em opções simples e acessíveis, como Tesouro Selic ou CDBs. O importante é respeitar o seu prazo de ${simulation.goalDeadline} meses e não deixar toda a estratégia concentrada em riscos altos antes de estabilizar sua renda.`
  }

  const context = `A sua simulação mostra renda de ${simulation.income}, gastos fixos de ${simulation.expenses} e compromisso com parcelas de ${simulation.debts}. A meta de ${simulation.goalName} exige planejamento, e o avanço mais eficiente é manter uma disciplina consistente de poupança. Em vez de tentar tudo de uma vez, foque em um ajuste gradual: reforçar a reserva, reduzir gastos desnecessários e acompanhar o progresso mês a mês.`

  return history.length > 0
    ? `${context} A partir do que você perguntou, a melhor resposta é manter o foco em uma ordem de prioridade: primeiro equilibrar o orçamento, depois fortalecer a reserva e, por fim, dar continuidade ao plano para chegar ao objetivo.`
    : `${context} Se você quiser, posso ajudar a priorizar o que ajustar primeiro para deixar sua meta mais realista sem comprometer o restante do orçamento.`
}

export const getInsight = async (prompt: string) => {
  try {
    if (!API_KEY) {
      // Return a local mock instead of failing in development
      return mockInsight()
    }

    const response = await callGeminiAPI(prompt)
    const raw = getGeminiText(response)

    if (!raw) {
      throw new Error('Resposta inesperada da API do Gemini')
    }

    try {
      return JSON.parse(raw) as InsightData
    } catch {
      throw new Error('Falha ao parsear resposta da API do Gemini')
    }
  } catch (err) {
    throw err instanceof Error ? err : new Error('Erro desconhecido ao obter insight')
  }
}

export const askFinancialCoach = async (
  simulation: SimulationRecord,
  question: string,
  history: CoachMessage[] = [],
) => {
  try {
    const prompt = buildCoachPrompt(simulation, question, history)

    if (!API_KEY) {
      return mockCoachAnswer(simulation, question, history)
    }

    const response = await callGeminiAPI(prompt)
    const raw = getGeminiText(response)

    if (!raw) {
      throw new Error('Resposta inesperada da API do Gemini')
    }

    return raw.trim()
  } catch (err) {
    throw err instanceof Error ? err : new Error('Erro desconhecido ao responder a pergunta')
  }
}