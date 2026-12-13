import * as React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bot, Loader2, RefreshCw, Send, User } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { Badge, Button, Card, SectionHeader } from '@/components/common';
import { useAuth } from '@/contexts/AuthContext';
import { useAiResearchChat, type TrustedSourceCitation } from '@/hooks/useRiskVisionApi';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  factualGrounding?: string;
  uncertaintyNote?: string;
  followUpQuestions?: string[];
  citations?: TrustedSourceCitation[];
}

export interface AiResearchChatPanelProps {
  subjectLabel: string;
  symbol?: string;
  exchange?: string;
  suggestedPrompts: string[];
  initialMessages: ChatMessageItem[];
}

export function AiResearchChatPanel({
  subjectLabel,
  symbol,
  exchange = 'NSE',
  suggestedPrompts,
  initialMessages,
}: AiResearchChatPanelProps) {
  const { isAuthenticated } = useAuth();
  const chatMutation = useAiResearchChat();
  const [messages, setMessages] = React.useState<ChatMessageItem[]>(initialMessages);
  const [input, setInput] = React.useState('');
  const [conversationId, setConversationId] = React.useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMessages(initialMessages);
    setConversationId(null);
    setLastFailedQuestion(null);
  }, [initialMessages, symbol]);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || chatMutation.isPending) return;

    if (!isAuthenticated) {
      setLastFailedQuestion(trimmed);
      return;
    }

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLastFailedQuestion(null);

    try {
      const reply = await chatMutation.mutateAsync({
        question: trimmed,
        symbol,
        exchange,
        conversation_id: conversationId,
      });
      setConversationId(reply.conversation_id);
      const replyMsg: ChatMessageItem = {
        id: reply.message_id || `a-${Date.now() + 1}`,
        role: 'assistant',
        content: reply.analysis_response,
        factualGrounding: reply.factual_grounding,
        uncertaintyNote: reply.uncertainty_note,
        followUpQuestions: reply.follow_up_questions,
        citations: reply.source_citations,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch {
      setLastFailedQuestion(trimmed);
    }
  };

  return (
    <Card className="flex flex-col h-full justify-between gap-4">
      <div className="space-y-3">
        <SectionHeader
          title="Ask RiskVision AI"
          subtitle={`Research assistant for ${subjectLabel}`}
          action={
            <Badge variant={isAuthenticated ? 'positive' : 'neutral'}>
              {isAuthenticated ? 'Live ChatGPT RAG' : 'Sign in Required'}
            </Badge>
          }
        />

        <div className="flex flex-wrap gap-1.5">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={chatMutation.isPending}
              onClick={() => void submitQuestion(prompt)}
              className="rounded-full border border-[#E5EAF1] bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-medium text-[#172033] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer text-left disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {!isAuthenticated && (
          <div className="rounded-[10px] border border-[#2563EB]/30 bg-[#2563EB]/5 p-3 text-xs text-[#172033] space-y-2">
            <p className="font-semibold">Sign in to use the persistent AI Research Assistant</p>
            <p className="text-[#64748B]">
              User-scoped conversation history and OpenAI research synthesis require an active account session.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center rounded-[8px] bg-[#2563EB] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Sign In to Chat
            </Link>
          </div>
        )}

        <div className="max-h-[380px] overflow-y-auto space-y-3 pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.role === 'user'
                  ? 'ml-6 rounded-[10px] bg-[#2563EB] p-3 text-xs text-white'
                  : 'mr-4 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs text-[#172033] space-y-2'
              }
            >
              <div className="flex items-center justify-between gap-2 opacity-80 text-[10px]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  {msg.role === 'user' ? (
                    <User className="h-3 w-3" />
                  ) : (
                    <Bot className="h-3 w-3 text-[#2563EB]" />
                  )}
                  {msg.role === 'user' ? 'Analyst' : 'RiskVision AI'}
                </span>
                <span>{msg.timestamp}</span>
              </div>

              {msg.factualGrounding && (
                <div className="rounded-[8px] bg-white border border-[#E5EAF1] p-2 text-[11px] text-[#475569]">
                  <span className="font-semibold text-[#172033]">Retrieved Facts: </span>
                  {msg.factualGrounding}
                </div>
              )}

              <p className="leading-relaxed whitespace-pre-line">{msg.content}</p>

              {msg.uncertaintyNote && (
                <p className="text-[11px] text-[#64748B] border-t border-[#E5EAF1] pt-1.5">
                  <strong>Uncertainty:</strong> {msg.uncertaintyNote}
                </p>
              )}

              {msg.citations && msg.citations.length > 0 && (
                <div className="border-t border-[#E5EAF1] pt-1.5 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Sources ({msg.citations.length})
                  </p>
                  {msg.citations.slice(0, 3).map((c, idx) => (
                    <p key={`${c.title}-${idx}`} className="text-[11px] text-[#475569] truncate">
                      • {c.publisher}: {c.title}
                    </p>
                  ))}
                </div>
              )}

              {msg.followUpQuestions && msg.followUpQuestions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {msg.followUpQuestions.slice(0, 2).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void submitQuestion(q)}
                      className="rounded-full border border-[#E5EAF1] bg-white px-2 py-0.5 text-[10px] text-[#2563EB] hover:border-[#2563EB] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="mr-4 flex items-center gap-2 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs text-[#64748B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
              Synthesizing retrieved financial data and verified sources...
            </div>
          )}

          {chatMutation.isError && (
            <div className="rounded-[10px] border border-[#DC2626]/30 bg-[#DC2626]/5 p-3 text-xs text-[#DC2626] space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-3.5 w-3.5" />
                {chatMutation.error instanceof ApiClientError &&
                chatMutation.error.code === 'AI_PROVIDER_QUOTA_EXHAUSTED'
                  ? 'OpenAI Provider Quota Exhausted'
                  : 'AI response unavailable'}
              </div>
              <p className="text-[#475569]">
                {chatMutation.error instanceof Error
                  ? chatMutation.error.message
                  : 'Unable to reach AI research service.'}
              </p>
              {lastFailedQuestion &&
                (!(chatMutation.error instanceof ApiClientError) || chatMutation.error.retryable) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void submitQuestion(lastFailedQuestion)}
                  >
                    <RefreshCw className="h-3 w-3 mr-1" /> Retry
                  </Button>
                )}
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-[#E5EAF1] pt-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={chatMutation.isPending}
          placeholder={`Ask about ${subjectLabel} risks...`}
          className="h-10 flex-1 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-xs text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none disabled:opacity-60"
        />
        <Button type="submit" size="sm" aria-label="Send AI question" disabled={chatMutation.isPending}>
          <Send className="h-3.5 w-3.5" />
        </Button>
      </form>
    </Card>
  );
}
