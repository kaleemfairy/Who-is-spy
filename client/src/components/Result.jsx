export default function Result({ resultData, isHost, onPlayAgain }) {
  if (!resultData) return null;
  const { spyCaught, spyName, eliminatedName, word, votes, players } = resultData;

  return (
    <div className="screen">
      <div className={`result-banner ${spyCaught ? 'win' : 'lose'}`}>
        <div className="result-icon">{spyCaught ? '🎉' : '🕵️'}</div>
        <h2>{spyCaught ? 'Spy Caught!' : 'Spy Wins!'}</h2>
        <p>
          {spyCaught
            ? `${eliminatedName} was the spy and got caught!`
            : `${eliminatedName} was eliminated but wasn't the spy. ${spyName} was the spy!`}
        </p>
      </div>

      <div className="result-word">
        <span>The secret word was</span>
        <div className="word-display">{word}</div>
      </div>

      <div className="vote-breakdown">
        <h3>Vote Breakdown</h3>
        {players.map(p => (
          <div key={p.id} className="vote-row">
            <span>{p.name}</span>
            <div className="vote-bar-wrap">
              <div
                className="vote-bar"
                style={{ width: `${((votes[p.id] || 0) / players.length) * 100}%` }}
              />
            </div>
            <span>{votes[p.id] || 0} vote{votes[p.id] !== 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>

      {isHost ? (
        <button className="btn btn-primary" onClick={onPlayAgain}>
          Play Again
        </button>
      ) : (
        <p className="waiting-text">Waiting for host to start a new game...</p>
      )}
    </div>
  );
}
