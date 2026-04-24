import { useState } from 'react';

export default function Game({ gameData, isHost, onStartVoting }) {
  const [revealed, setRevealed] = useState(false);

  if (!gameData) return null;
  const { word, isSpy, category, players } = gameData;

  return (
    <div className="screen">
      <div className="game-header">
        <span className="category-tag">Category: {category}</span>
        <h2>{isSpy ? '🕵️ You are the Spy!' : '👤 You are a Villager'}</h2>
      </div>

      <div className="word-card" onClick={() => setRevealed(r => !r)}>
        {revealed ? (
          isSpy ? (
            <div className="spy-word">
              <span className="word-label">You have no word!</span>
              <p>Listen carefully and blend in 🤫</p>
            </div>
          ) : (
            <div>
              <span className="word-label">Your word is</span>
              <div className="word-display">{word}</div>
            </div>
          )
        ) : (
          <div className="word-hidden">
            <span>👁 Tap to reveal your word</span>
            <p className="hint">Keep it secret from others!</p>
          </div>
        )}
      </div>

      <div className="game-instructions">
        <h3>How to play</h3>
        {isSpy ? (
          <ul>
            <li>You don't know the secret word</li>
            <li>Listen to others' clues to figure it out</li>
            <li>Give vague clues so you don't get caught</li>
            <li>Avoid being voted out!</li>
          </ul>
        ) : (
          <ul>
            <li>Everyone shares a clue about the word</li>
            <li>Don't be too obvious — the spy is listening</li>
            <li>Try to identify who doesn't know the word</li>
            <li>Vote out the spy!</li>
          </ul>
        )}
      </div>

      <div className="player-chips">
        {players.map(p => (
          <span key={p.id} className="chip">{p.name}</span>
        ))}
      </div>

      {isHost && (
        <button className="btn btn-primary" onClick={onStartVoting}>
          Start Voting
        </button>
      )}
      {!isHost && (
        <p className="waiting-text">Discuss with your group, then wait for host to start voting</p>
      )}
    </div>
  );
}
