import Icon from './Icon';

export default function Sidebar({
  page,
  onNewChat,
  busy,
  conversations,
  activeId,
  onSelect,
}) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#chat" aria-label="Thread home">
        <span className="brand-mark">t</span>
        <span>
          thread<span className="brand-dot">.</span>
        </span>
      </a>
      <p className="brand-caption">A LITTLE SPACE TO THINK.</p>
      <button className="new-chat" onClick={onNewChat} disabled={busy}>
        <Icon name="plus" size={18} />
        New conversation<span className="new-chat-arrow">↗</span>
      </button>
      <nav className="main-nav" aria-label="Main navigation">
        <a
          href="#chat"
          className={page === 'chat' ? 'active' : ''}
          aria-current={page === 'chat' ? 'page' : undefined}
        >
          <Icon name="chat" />
          Home
          <span className="nav-dot" />
        </a>
        <a
          href="#about"
          className={page === 'about' ? 'active' : ''}
          aria-current={page === 'about' ? 'page' : undefined}
        >
          <Icon name="info" />
          About
        </a>
      </nav>
      <div className="session-list">
        <p className="sidebar-label">THIS SESSION</p>
        {conversations.length ? (
          conversations.map((conversation) => (
            <button
              key={conversation.id}
              className={
                activeId === conversation.id ? 'session active' : 'session'
              }
              disabled={busy}
              onClick={() => onSelect(conversation.id)}
            >
              <Icon name="chat" size={15} />
              <span>
                {conversation.messages[0]?.content || 'Untitled thread'}
              </span>
            </button>
          ))
        ) : (
          <p className="session-placeholder">Your next idea starts here.</p>
        )}
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <Icon name="spark" size={22} />
          <p>
            Follow your curiosity.
            <br />
            <span>One question at a time.</span>
          </p>
        </div>
        <div className="developer">
          <span className="avatar">GS</span>
          <span>
            <strong>Gal Sapir</strong>
            <small>Full Stack Developer</small>
          </span>
          <span className="developer-dot" />
        </div>
      </div>
    </aside>
  );
}
