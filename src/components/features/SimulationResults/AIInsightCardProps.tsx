import 'react-loading-skeleton/dist/skeleton.css'

import { ArrowUp, MessageSquareText } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import { Button } from '@/components/shared/Button'
import { useInsight } from '@/hooks/useInsight'

import { Content } from '../Insights/Content'
import { Error } from '../Insights/Error'

interface AIInsightCardProps {
  simulationId: string
}

export function AIInsightsCard({ simulationId }: AIInsightCardProps) {
  const {
    insight,
    isLoading,
    error,
    fetchInsight,
    conversation,
    isAsking,
    coachError,
    askQuestion,
  } = useInsight(simulationId)

  const [question, setQuestion] = useState('')
  const chatRef = useRef<HTMLDivElement | null>(null)
  const previousConversationLength = useRef(0)

  useEffect(() => {
    const chatElement = chatRef.current

    if (!chatElement) {
      return
    }

    const isNearBottom =
      chatElement.scrollHeight - chatElement.scrollTop - chatElement.clientHeight < 80
    const hasNewMessages = conversation.length !== previousConversationLength.current

    if (hasNewMessages && isNearBottom) {
      requestAnimationFrame(() => {
        chatElement.scrollTo({
          top: chatElement.scrollHeight,
          behavior: 'smooth',
        })
      })
    }

    previousConversationLength.current = conversation.length
  }, [conversation, isAsking])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedQuestion = question.trim()

    if (!trimmedQuestion || isAsking) {
      return
    }

    setQuestion('')
    await askQuestion(trimmedQuestion)
  }

  return (
    <div className="bg-card order-2 rounded-2xl p-6 shadow-[4px_4px_18px_0px_rgba(0,0,0,0.2)] lg:order-1 lg:col-span-2">
      <div className="mb-3 flex items-center gap-1.5">
        <span>✨</span>
        <span className="text-primary text-xs font-semibold tracking-widest uppercase">
          Insight Financeiro Personalizado
        </span>
      </div>

      {isLoading && (
        <div className="flex">
          <Skeleton
            count={10.5}
            baseColor="var(--color-skeleton-base)"
            highlightColor="var(--color-skeleton-highlight)"
            className="mb-3 flex rounded-lg"
            containerClassName="flex-1"
            inline
          />
        </div>
      )}

      {!isLoading && error && (
        <Error
          simulationId={simulationId}
          message={error}
          onRetry={() => {
            fetchInsight(simulationId)
          }}
        />
      )}

      {!isLoading && insight && !error && (
        <>
          <Content insight={insight} />

          <div className="mt-6 border-t border-border pt-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessageSquareText size={16} />
              </span>
              <span className="text-foreground text-sm font-semibold">
                Educador Financeiro
              </span>
            </div>

            <div
              ref={chatRef}
              className="max-h-80 space-y-3 overflow-y-auto pr-1"
            >
              {conversation.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  Faça sua primeira pergunta sobre a sua simulação.
                </p>
              )}

              {conversation.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] opacity-80">
                      {message.role === 'user' ? 'Você' : 'Educador'}
                    </p>
                    <p className="whitespace-pre-line text-sm leading-relaxed">
                      {message.content}
                    </p>
                  </div>
                </div>
              ))}

              {isAsking && (
                <div className="flex justify-start">
                  <div className="bg-muted max-w-[85%] rounded-2xl px-3 py-2 text-foreground">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] opacity-80">
                      Educador
                    </p>
                    <div className="flex gap-2 pt-1">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-primary/70" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-primary/70 [animation-delay:120ms]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-primary/70 [animation-delay:240ms]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {coachError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                {coachError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 flex items-end gap-3">
              <label className="sr-only" htmlFor="finance-coach-question">
                Faça uma pergunta ao educador financeiro
              </label>
              <textarea
                id="finance-coach-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    const form = event.currentTarget.form
                    form?.requestSubmit()
                  }
                }}
                rows={1}
                className="text-foreground placeholder:text-muted-foreground bg-input min-h-[52px] flex-1 resize-none rounded-2xl border border-border px-4 py-3 text-sm outline-none focus:border-primary"
                placeholder="Pergunte sobre sua simulação..."
              />

              <Button
                type="submit"
                variant="primary"
                disabled={!question.trim() || isAsking}
                className="h-[52px] w-[52px] rounded-xl p-0"
                aria-label="Enviar pergunta"
              >
                <ArrowUp size={18} />
              </Button>
            </form>
          </div>
        </>
      )}
    </div>
  )
}