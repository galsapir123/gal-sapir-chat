import Icon from './Icon';

export default function About() {
  return (
    <div className="about-page">
      <p className="eyebrow">THE THINKING BEHIND THREAD</p>
      <h1>
        Made for
        <br />
        <em>the conversation.</em>
      </h1>
      <p className="about-intro">
        A simple space to ask, explore, and build on what came before. Thread is
        a ChatGPT-style application created by Gal Sapir as a Full Stack Web
        Developer course project.
      </p>
      <div className="about-grid">
        <section>
          <Icon name="chat" />
          <h2>Room to keep going.</h2>
          <p>
            Each reply uses the messages already exchanged in your conversation.
            Start a fresh thread whenever you want to change direction.
          </p>
        </section>
        <section>
          <Icon name="code" />
          <h2>Clear from end to end.</h2>
          <p>
            A React interface talks to a Python FastAPI backend. MySQL stores
            conversations and messages. Only the server contacts the OpenAI API.
          </p>
        </section>
      </div>
      <section className="about-developer">
        <span className="avatar">GS</span>
        <div>
          <p className="eyebrow">DESIGNED & DEVELOPED BY</p>
          <h2>Gal Sapir</h2>
          <p>Full Stack Developer · Python, REST APIs, React & MySQL</p>
        </div>
      </section>
      <p className="about-storage">
        Conversations are saved in the database. The sidebar keeps this browser
        session’s threads only; refreshing starts a new session.
      </p>
      <a
        className="about-link"
        href="https://github.com/galsapir123/gal-sapir-chat"
        target="_blank"
        rel="noreferrer"
      >
        Explore the source on GitHub <span>↗</span>
      </a>
    </div>
  );
}
