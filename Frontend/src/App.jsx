import { useEffect, useRef, useState } from 'react';
import { apiRequest, createConversation, sendMessage } from './api';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import About from './components/About';

const currentPage = () =>
  window.location.hash === '#about' ? 'about' : 'chat';

export default function App() {
  const [page, setPage] = useState(currentPage);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const [error, setError] = useState('');
  const [databaseStatus, setDatabaseStatus] = useState('Checking connection');
  const inputRef = useRef(null);
  // A ref also guards against two submit events before React renders again.
  const sendingRef = useRef(false);
  const activeConversation = conversations.find((item) => item.id === activeId);

  useEffect(() => {
    const onHashChange = () => setPage(currentPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let mounted = true;
    apiRequest('/health')
      .then(() => {
        if (mounted) setDatabaseStatus('Database connected');
      })
      .catch(() => {
        if (mounted) setDatabaseStatus('Connection unavailable');
      });
    return () => {
      mounted = false;
    };
  }, []);

  function newChat() {
    if (sendingRef.current) return;
    setActiveId(null);
    setDraft('');
    setError('');
    window.location.hash = 'chat';
    inputRef.current?.focus();
  }

  function selectConversation(id) {
    if (sendingRef.current) return;
    setActiveId(id);
    setDraft('');
    setError('');
    window.location.hash = 'chat';
  }

  async function submitMessage() {
    const content = draft.trim();
    if (!content || sendingRef.current) return;
    sendingRef.current = true;
    setPendingMessage(content);
    setError('');
    try {
      let conversationId = activeId;
      if (!conversationId) {
        const conversation = await createConversation();
        conversationId = conversation.id;
        setActiveId(conversationId);
        setConversations((previous) => [...previous, conversation]);
      }
      const updated = await sendMessage(conversationId, content);
      setConversations((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      setDraft('');
      setDatabaseStatus('Database connected');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPendingMessage('');
      sendingRef.current = false;
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Sidebar
        page={page}
        onNewChat={newChat}
        busy={Boolean(pendingMessage)}
        conversations={conversations}
        activeId={activeId}
        onSelect={selectConversation}
      />
      <main className="main-panel" id="main">
        <header className="topbar">
          <span>
            {page === 'about' ? 'About Thread' : 'Your space to think'}
          </span>
          <span
            className={`connection-status ${databaseStatus === 'Database connected' ? 'connected' : ''}`}
          >
            <i />
            {databaseStatus}
          </span>
        </header>
        {page === 'about' ? (
          <About />
        ) : (
          <ChatPanel
            messages={activeConversation?.messages || []}
            draft={draft}
            onDraft={setDraft}
            onSend={submitMessage}
            pendingMessage={pendingMessage}
            error={error}
            inputRef={inputRef}
          />
        )}
      </main>
    </div>
  );
}
