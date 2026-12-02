import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

function Message({ message }) {
  const [copyStatus, setCopyStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Select the text to copy it.');
    }
  }
  const assistant = message.role === 'assistant';
  return (
    <article
      className={`message ${assistant ? 'assistant-message' : 'user-message'}`}
      aria-label={assistant ? 'Assistant message' : 'Your message'}
    >
      <div className="message-label">
        {assistant ? (
          <span className="mini-brand">t</span>
        ) : (
          <span className="user-dot" />
        )}
        {assistant ? 'THREAD' : 'YOU'}
      </div>
      <div className="message-content" dir="auto">
        {message.content}
      </div>
      {assistant && (
        <button
          className="copy-button"
          onClick={copy}
          aria-label="Copy assistant reply"
        >
          <Icon name={copyStatus === 'Copied' ? 'check' : 'copy'} size={14} />
          <span>{copyStatus || 'Copy'}</span>
        </button>
      )}
    </article>
  );
}

export default function MessageList({ messages, pendingMessage }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'instant', block: 'end' });
  }, [messages, pendingMessage]);
  return (
    <div
      className="messages"
      role="log"
      aria-label="Conversation"
      aria-live="polite"
      aria-relevant="additions text"
    >
      <div className="conversation-start">
        <span />A NEW THREAD
        <span />
      </div>
      {messages.map((message) => (
        <Message key={message.id} message={message} />
      ))}
      {pendingMessage && (
        <>
          <Message message={{ role: 'user', content: pendingMessage }} />
          <div className="thinking" role="status">
            <span className="mini-brand">t</span>
            <span>Thinking it through</span>
            <span className="thinking-dots">•••</span>
          </div>
        </>
      )}
      <div ref={endRef} />
    </div>
  );
}
