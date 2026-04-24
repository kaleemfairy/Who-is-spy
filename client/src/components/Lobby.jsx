import { useState } from 'react';

const CATEGORIES = ['Animals', 'Food', 'Places', 'Sports', 'Movies', 'Jobs'];

export default function Lobby({ roomCode, roomData, isHost, onStart }) {
  const [category, setCategory] = useState('Animals');

  const players = roomData?.players || [];

  return (
    <div className="screen">
      <div className="room-code-banner">
        <span>Room Code</span>
        <strong>{roomCode}</strong>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigator.clipboard.writeText(roomCode)}
        >
          Copy
        </button>
      </div>

      <div className="player-list">
        <h2>Players ({players.length}/10)</h2>
        <ul>
          {players.map(p => (
            <li key={p.id} className="player-item">
              <span className="player-avatar">{p.name[0].toUpperCase()}</span>
              <span>{p.name}</span>
              {p.isHost && <span className="badge">Host</span>}
            </li>
          ))}
        </ul>
      </div>

      {isHost ? (
        <div className="host-controls">
          <h3>Pick a Category</h3>
          <div className="category-grid">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`btn btn-category ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <button
            className="btn btn-primary"
            onClick={() => onStart(category)}
            disabled={players.length < 3}
          >
            {players.length < 3 ? `Need ${3 - players.length} more player(s)` : 'Start Game'}
          </button>
        </div>
      ) : (
        <p className="waiting-text">Waiting for host to start the game...</p>
      )}
    </div>
  );
}
