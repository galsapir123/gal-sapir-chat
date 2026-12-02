import Icon from './Icon';

export default function Composer({ draft, onChange, onSend, busy, inputRef }) {
  function handleKeyDown(event) {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!busy && draft.trim()) onSend();
    }
  }

  return (
    <div className="composer-wrap">
      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <label htmlFor="message" className="sr-only">
          Your message
        </label>
        <textarea
          ref={inputRef}
          id="message"
          dir="auto"
          placeholder="Ask anything. Let's think it through."
          value={draft}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={8000}
          disabled={busy}
          rows={2}
        />
        <div className="composer-bottom">
          <span>
            <Icon name="spark" size={14} />A conversation, not just an answer.
          </span>
          <button
            className="send-button"
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Send message"
          >
            <Icon name="arrow" size={20} />
          </button>
        </div>
      </form>
      <p className="composer-note">
        AI can make mistakes. Check important information.
        <span>Enter to send · Shift + Enter for a new line</span>
      </p>
    </div>
  );
}
