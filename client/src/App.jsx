import { useState, useEffect } from 'react';
import socket from './socket';
import Lobby from './components/Lobby';
import Game from './components/Game';
import Voting from './components/Voting';
import Result from './components/Result';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('home'); // home | lobby | game | voting | result
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [gameData, setGameData] = useState(null);
  const [votingData, setVotingData] = useState(null);
  const [resultData, setResultData] = useState(null);
  const [error, setError] = useState('');
  const [isHost, setIsHost] = useState(false);

  useEffect(() => {
    socket.connect();

    socket.on('room_created', ({ code }) => {
      setRoomCode(code);
      setIsHost(true);
      setScreen('lobby');
    });

    socket.on('room_joined', ({ code }) => {
      setRoomCode(code);
      setScreen('lobby');
    });

    socket.on('room_update', (data) => {
      setRoomData(data);
      const me = data.players.find(p => p.id === socket.id);
      if (me) setIsHost(me.isHost);
      if (data.state === 'lobby' && screen !== 'home') setScreen('lobby');
    });

    socket.on('game_started', (data) => {
      setGameData(data);
      setScreen('game');
    });

    socket.on('voting_started', (data) => {
      setVotingData(data);
      setScreen('voting');
    });

    socket.on('vote_update', (data) => {
      setVotingData(prev => ({ ...prev, voteProgress: data }));
    });

    socket.on('game_result', (data) => {
      setResultData(data);
      setScreen('result');
    });

    socket.on('error', (msg) => {
      setError(msg);
      setTimeout(() => setError(''), 3000);
    });

    return () => socket.removeAllListeners();
  }, [screen]);

  const createRoom = (name) => {
    setPlayerName(name);
    socket.emit('create_room', { name });
  };

  const joinRoom = (name, code) => {
    setPlayerName(name);
    socket.emit('join_room', { name, code: code.toUpperCase() });
  };

  const startGame = (category) => {
    socket.emit('start_game', { code: roomCode, category });
  };

  const startVoting = () => {
    socket.emit('start_voting', { code: roomCode });
  };

  const castVote = (targetId) => {
    socket.emit('cast_vote', { code: roomCode, targetId });
  };

  const resetGame = () => {
    socket.emit('reset_game', { code: roomCode });
  };

  return (
    <div className="app">
      {error && <div className="error-toast">{error}</div>}

      {screen === 'home' && (
        <HomeScreen onCreate={createRoom} onJoin={joinRoom} />
      )}
      {screen === 'lobby' && (
        <Lobby
          roomCode={roomCode}
          roomData={roomData}
          isHost={isHost}
          onStart={startGame}
        />
      )}
      {screen === 'game' && (
        <Game
          gameData={gameData}
          isHost={isHost}
          onStartVoting={startVoting}
        />
      )}
      {screen === 'voting' && (
        <Voting
          votingData={votingData}
          myId={socket.id}
          onVote={castVote}
        />
      )}
      {screen === 'result' && (
        <Result
          resultData={resultData}
          isHost={isHost}
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
}

function HomeScreen({ onCreate, onJoin }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState(''); // 'create' | 'join'

  const handleCreate = (e) => {
    e.preventDefault();
    if (name.trim()) onCreate(name.trim());
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (name.trim() && code.trim()) onJoin(name.trim(), code.trim());
  };

  return (
    <div className="screen home-screen">
      <div className="home-hero">
        <div className="spy-icon">🕵️</div>
        <h1>Who Is The Spy?</h1>
        <p>Find the spy before they blend in</p>
      </div>

      {!mode && (
        <div className="home-buttons">
          <button className="btn btn-primary" onClick={() => setMode('create')}>Create Room</button>
          <button className="btn btn-secondary" onClick={() => setMode('join')}>Join Room</button>
        </div>
      )}

      {mode === 'create' && (
        <form className="form-card" onSubmit={handleCreate}>
          <h2>Create Room</h2>
          <input
            className="input"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={16}
            autoFocus
          />
          <button className="btn btn-primary" type="submit">Create</button>
          <button className="btn btn-ghost" type="button" onClick={() => setMode('')}>Back</button>
        </form>
      )}

      {mode === 'join' && (
        <form className="form-card" onSubmit={handleJoin}>
          <h2>Join Room</h2>
          <input
            className="input"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={16}
            autoFocus
          />
          <input
            className="input"
            placeholder="Room code"
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            maxLength={5}
          />
          <button className="btn btn-primary" type="submit">Join</button>
          <button className="btn btn-ghost" type="button" onClick={() => setMode('')}>Back</button>
        </form>
      )}
    </div>
  );
}
