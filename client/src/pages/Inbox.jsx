import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/contexts';
import { useAsync } from '../lib/useAsync';
import { EmptyState, ErrorNote, Initials, Spinner, Thumb } from '../components/Bits';
import { money, timeAgo } from '../lib/format';

function Thread({ id }) {
  const { user } = useAuth();
  const { data, loading, error, setData } = useAsync(() => api.conversation(id), [id]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottom = useRef(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [data]);

  if (loading) return <Spinner />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  const { conversation, messages } = data;

  const send = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    try {
      const { message } = await api.sendMessage(id, body);
      setData((prev) => ({ ...prev, messages: [...prev.messages, message] }));
      setDraft('');
    } catch {
      /* keep the draft so the sender can retry */
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card">
      <div className="card-pad row-between" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="row">
          <Initials name={conversation.withUser.name} />
          <div>
            <strong>{conversation.withUser.name}</strong>
            <p className="faint">
              {conversation.role === 'buyer' ? 'Seller' : 'Buyer'} ·{' '}
              <Link to={`/listing/${conversation.listing.id}`}>{conversation.listing.title}</Link>
            </p>
          </div>
        </div>
        <strong>{money(conversation.listing.price, conversation.listing.currency)}</strong>
      </div>

      <div className="thread">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`bubble ${message.senderId === user.id ? 'me' : 'them'}`}
          >
            {message.body}
            <span className="at">{timeAgo(message.createdAt)}</span>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      <form className="card-pad row" style={{ borderTop: '1px solid var(--border)' }} onSubmit={send}>
        <input
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message…"
          aria-label="Message"
        />
        <button className="btn btn-primary" type="submit" disabled={sending || !draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

export default function Inbox() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error } = useAsync(
    () => (user ? api.conversations() : Promise.resolve({ conversations: [] })),
    [user?.id, id]
  );

  if (authLoading) return <Spinner />;
  if (!user) {
    return (
      <div className="container section auth-shell card card-pad stack">
        <h2>Sign in to read your messages</h2>
        <Link to="/account" className="btn btn-primary">
          Sign in or register
        </Link>
      </div>
    );
  }

  const conversations = data?.conversations || [];

  return (
    <div className="container section">
      <h1>Messages</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        Talk to buyers and sellers about a specific item.
      </p>
      <ErrorNote>{error}</ErrorNote>

      {loading ? (
        <Spinner />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon="✉"
          title="No messages yet"
          action={
            <Link to="/browse" className="btn btn-primary">
              Find something to buy
            </Link>
          }
        >
          When you message a seller, the conversation shows up here.
        </EmptyState>
      ) : (
        <div className="inbox-grid">
          <div className="card" style={{ overflow: 'hidden' }}>
            {conversations.map((convo) => (
              <button
                key={convo.id}
                type="button"
                className={`convo-item${String(convo.id) === id ? ' on' : ''}`}
                style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                onClick={() => navigate(`/inbox/${convo.id}`)}
              >
                <div style={{ width: 44, flex: 'none', borderRadius: 8, overflow: 'hidden' }}>
                  <Thumb src={convo.listing.coverImage} category="other" className="" alt="" />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="row-between">
                    <strong style={{ fontSize: '.9rem' }}>{convo.withUser.name}</strong>
                    {convo.unread > 0 && <span className="nav-count">{convo.unread}</span>}
                  </div>
                  <div className="faint" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {convo.listing.title}
                  </div>
                  <div className="faint" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {convo.lastMessage || 'No messages yet'}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {id ? (
            <Thread id={id} />
          ) : (
            <div className="card">
              <EmptyState icon="👈" title="Pick a conversation">
                Choose a thread on the left to read it.
              </EmptyState>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
