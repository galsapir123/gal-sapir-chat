import Composer from './Composer';
import Icon from './Icon';
import MessageList from './MessageList';

const suggestions = [
  {
    icon: 'spark',
    title: 'Make something click',
    text: 'Explain a complicated idea simply',
    prompt: 'Explain how the internet works using a simple everyday analogy.',
  },
  {
    icon: 'code',
    title: 'Build on an idea',
    text: 'Find a fresh way to get started',
    prompt:
      'Help me brainstorm a small web app I can build to practice Python and React.',
  },
  {
    icon: 'book',
    title: 'Learn a little more',
    text: 'Turn curiosity into understanding',
    prompt:
      'Help me create a realistic study plan. Start by asking what I want to learn.',
  },
];

export default function ChatPanel({
  messages,
  draft,
  onDraft,
  onSend,
  pendingMessage,
  error,
  inputRef,
}) {
  const hasConversation = messages.length > 0 || Boolean(pendingMessage);
  return (
    <div
      className={hasConversation ? 'chat-panel has-conversation' : 'chat-panel'}
    >
      {hasConversation ? (
        <MessageList messages={messages} pendingMessage={pendingMessage} />
      ) : (
        <div className="welcome">
          <div className="welcome-symbol">
            <Icon name="spark" size={37} />
          </div>
          <p className="eyebrow">GOOD QUESTIONS LEAD SOMEWHERE.</p>
          <h1>
            A thought.
            <br />A question.
            <br />
            <em>A place to begin.</em>
          </h1>
          <p className="welcome-description">
            Untangle an idea, learn something new, or just
            <br className="desktop-break" /> follow a thought. We’ll take it
            from here, together.
          </p>
          <div className="suggestions">
            {suggestions.map((item) => (
              <button
                key={item.title}
                onClick={() => {
                  onDraft(item.prompt);
                  inputRef.current?.focus();
                }}
              >
                <Icon name={item.icon} size={21} />
                <strong>{item.title}</strong>
                <span>{item.text}</span>
                <span className="suggestion-arrow">↗</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {error && (
        <div className="error-message" role="alert">
          <strong>We couldn’t send that.</strong> {error} Your draft is still
          here.
        </div>
      )}
      <Composer
        draft={draft}
        onChange={onDraft}
        onSend={onSend}
        busy={Boolean(pendingMessage)}
        inputRef={inputRef}
      />
    </div>
  );
}
