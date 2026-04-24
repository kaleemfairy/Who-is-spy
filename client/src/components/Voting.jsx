import { useState } from 'react';

export default function Voting({ votingData, myId, onVote }) {
  const [voted, setVoted] = useState(false);
  const [selected, setSelected] = useState(null);

  if (!votingData) return null;
  const { players, voteProgress } = votingData;

  const handleVote = (id) => {
    if (voted || id === myId) return;
    setSelected(id);
    setVoted(true);
    onVote(id);
  };

  return (
    <div className="screen">
      <div className="voting-header">
        <h2>🗳️ Vote for the Spy</h2>
        {voteProgress && (
          <p className="vote-progress">
            {voteProgress.votedCount} / {voteProgress.total} voted
          </p>
        )}
      </div>

      {voted ? (
        <div className="voted-state">
          <div className="voted-icon">✅</div>
          <p>You voted for <strong>{players.find(p => p.id === selected)?.name}</strong></p>
          <p className="waiting-text">Waiting for others to vote...</p>
        </div>
      ) : (
        <div className="vote-list">
          <p className="vote-hint">Tap a player to vote them out as the spy</p>
          {players.map(p => (
            <button
              key={p.id}
              className={`vote-card ${p.id === myId ? 'disabled' : ''}`}
              onClick={() => handleVote(p.id)}
              disabled={p.id === myId}
            >
              <span className="player-avatar large">{p.name[0].toUpperCase()}</span>
              <span>{p.name}</span>
              {p.id === myId && <span className="badge">You</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
