'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface Project {
  id: string;
  name: string;
  apiKeyPublic: string;
  hasFeedback: boolean;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ── Markdown renderer ─────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={handleCopy}
      style={{
        position: 'absolute',
        top: 8,
        right: 8,
        background: copied ? '#1A7F6D' : 'rgba(255,255,255,0.12)',
        color: copied ? '#fff' : '#aaa',
        border: 'none',
        borderRadius: 5,
        padding: '3px 10px',
        fontSize: 11,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 0.15s, color 0.15s',
        letterSpacing: 0.2,
      }}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function renderMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Split on fenced code blocks
  const fenceRe = /```[\s\S]*?```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = fenceRe.exec(text)) !== null) {
    // Text before code block
    const before = text.slice(lastIndex, match.index);
    if (before) {
      nodes.push(...renderTextBlock(before, keyIdx));
      keyIdx += 100;
    }

    // Code block itself
    const raw = match[0];
    // Strip opening ``` (and optional lang) and closing ```
    const inner = raw.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
    nodes.push(
      <div key={`code-${keyIdx}`} style={{ position: 'relative', margin: '10px 0' }}>
        <pre
          style={{
            background: '#1e1e1e',
            color: '#d4d4d4',
            borderRadius: 8,
            padding: '14px 16px',
            paddingRight: 72,
            fontSize: 12,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            overflowX: 'auto',
            margin: 0,
            lineHeight: 1.6,
          }}
        >
          {inner}
        </pre>
        <CopyButton text={inner} />
      </div>,
    );
    keyIdx++;
    lastIndex = match.index + match[0].length;
  }

  // Remaining text after last code block
  const remaining = text.slice(lastIndex);
  if (remaining) {
    nodes.push(...renderTextBlock(remaining, keyIdx));
  }

  return nodes;
}

function renderTextBlock(block: string, baseKey: number): React.ReactNode[] {
  const paragraphs = block.split(/\n\n+/);
  return paragraphs.map((para, i) => {
    const trimmed = para.trim();
    if (!trimmed) return <div key={baseKey + i} style={{ height: 6 }} />;
    return (
      <p key={baseKey + i} style={{ margin: '0 0 6px', lineHeight: 1.65 }}>
        {renderInline(trimmed)}
      </p>
    );
  });
}

function renderInline(text: string): React.ReactNode[] {
  // Handle **bold** and `inline code`
  const parts: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(text.slice(last, m.index));
    }
    const token = m[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={idx}>{token.slice(2, -2)}</strong>);
    } else {
      // inline code
      parts.push(
        <code
          key={idx}
          style={{
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            padding: '1px 5px',
            fontSize: '0.82em',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + token.length;
    idx++;
  }

  if (last < text.length) {
    parts.push(text.slice(last));
  }

  return parts;
}

// ── Message bubbles ───────────────────────────────────────

function UserBubble({ content }: { content: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
      <div
        style={{
          background: 'var(--accent)',
          color: '#fff',
          borderRadius: '16px 16px 4px 16px',
          padding: '9px 14px',
          maxWidth: '78%',
          fontSize: 13,
          lineHeight: 1.55,
          wordBreak: 'break-word',
        }}
      >
        {content}
      </div>
    </div>
  );
}

function AssistantBubble({ content, streaming }: { content: string; streaming?: boolean }) {
  const isEmpty = !content;
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 10 }}>
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '16px 16px 16px 4px',
          padding: '9px 14px',
          maxWidth: '84%',
          fontSize: 13,
          wordBreak: 'break-word',
          color: 'var(--text)',
        }}
      >
        {isEmpty && streaming ? (
          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Thinking...</span>
        ) : (
          renderMarkdown(content)
        )}
        {streaming && !isEmpty && (
          <span
            style={{
              display: 'inline-block',
              width: 7,
              height: 13,
              background: 'var(--accent)',
              borderRadius: 2,
              marginLeft: 3,
              verticalAlign: 'middle',
              animation: 'tc-blink 0.8s steps(1) infinite',
            }}
          />
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────

export function InstallAssistant({ projects }: { projects: Project[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Auto-scroll to bottom as content arrives
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || streaming) return;

    setInput('');
    setError(null);

    const history: ChatMessage[] = messages.slice(-20);
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: text },
      { role: 'assistant', content: '' },
    ]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/v1/ai/install-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snapshot = accumulated;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: snapshot };
          return updated;
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages((prev) => prev.slice(0, -1)); // remove placeholder
      setError('Something went wrong. Please try again.');
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, [input, streaming, messages]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function clearMessages() {
    if (streaming) return;
    setMessages([]);
    setError(null);
    inputRef.current?.focus();
  }

  const hasMessages = messages.length > 0 || !!error;

  return (
    <div>
      {/* Blink keyframe injected once */}
      <style>{`
        @keyframes tc-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>

      {/* ── Chat bar ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '8px 10px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
        }}
      >
        {/* Info icon */}
        <div
          title={
            projects.length > 0
              ? `Helping with: ${projects.map((p) => p.name).join(', ')}`
              : 'AI install assistant'
          }
          style={{
            flexShrink: 0,
            width: 22,
            height: 22,
            borderRadius: '50%',
            border: '1.5px solid var(--accent)',
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'default',
            userSelect: 'none',
          }}
        >
          i
        </div>

        {/* Text input */}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={streaming}
          placeholder="Ask me anything about installing your widget..."
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: 13,
            color: 'var(--text)',
            opacity: streaming ? 0.6 : 1,
          }}
        />

        {/* Clear button — only visible when there are messages and not streaming */}
        {hasMessages && !streaming && (
          <button
            onClick={clearMessages}
            style={{
              flexShrink: 0,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 12,
              color: 'var(--text-muted)',
              padding: '2px 6px',
              borderRadius: 6,
              transition: 'color 0.15s',
            }}
          >
            Clear
          </button>
        )}

        {/* Send button */}
        <button
          onClick={send}
          disabled={!input.trim() || streaming}
          style={{
            flexShrink: 0,
            background: !input.trim() || streaming ? 'var(--border)' : 'var(--accent)',
            border: 'none',
            borderRadius: 8,
            width: 30,
            height: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: !input.trim() || streaming ? 'default' : 'pointer',
            transition: 'background 0.15s',
          }}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path
              d="M1.5 11.5L6.5 1.5L11.5 11.5L6.5 9L1.5 11.5Z"
              fill={!input.trim() || streaming ? 'var(--text-muted)' : '#fff'}
              stroke={!input.trim() || streaming ? 'var(--text-muted)' : '#fff'}
              strokeWidth="0.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* ── Conversation thread ── */}
      {hasMessages && (
        <div
          ref={threadRef}
          style={{
            marginTop: 12,
            maxHeight: 400,
            overflowY: 'auto',
            padding: '4px 2px',
          }}
        >
          {messages.map((msg, i) => {
            const isLastAssistant = msg.role === 'assistant' && i === messages.length - 1;
            if (msg.role === 'user') {
              return <UserBubble key={i} content={msg.content} />;
            }
            return (
              <AssistantBubble
                key={i}
                content={msg.content}
                streaming={isLastAssistant && streaming}
              />
            );
          })}

          {/* Error state */}
          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--pill-red-bg)',
                color: 'var(--pill-red-text)',
                border: '1px solid var(--pill-red-text)',
                borderRadius: 10,
                padding: '8px 12px',
                fontSize: 13,
                marginBottom: 8,
              }}
            >
              <span style={{ flex: 1 }}>{error}</span>
              <button
                onClick={() => {
                  setError(null);
                  // Re-send the last user message
                  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                  if (lastUser) {
                    setInput(lastUser.content);
                    // Remove the failed user message so it doesn't duplicate
                    setMessages((prev) => prev.filter((m) => m !== lastUser));
                  }
                }}
                style={{
                  background: 'none',
                  border: `1px solid var(--pill-red-text)`,
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontSize: 12,
                  cursor: 'pointer',
                  color: 'var(--pill-red-text)',
                  fontWeight: 600,
                }}
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
