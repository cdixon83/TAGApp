import { useEffect, useState } from 'react';
import TAGLE_WORDS from './tagleWords.json';
import './App.css';

const GAME_LENGTH = 30;
const LISTERIA_GROWTH_INTERVAL = 3000;
const LISTERIA_GROWTH_AMOUNT = 15;
const INITIAL_LISTERIA_COUNT = 15;
const GRID_SIZE = 10;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const HELP_PROMPT_THRESHOLDS = [
  Math.ceil(CELL_COUNT * 0.5),
  Math.ceil(CELL_COUNT * 0.75),
];
const GAMES = [
  { id: 'listeria-dash', name: 'Listeria Dash' },
  { id: 'tagle', name: 'TAGle: Testing your Word Recall' },
];

function chooseTagleWord() {
  return TAGLE_WORDS[Math.floor(Math.random() * TAGLE_WORDS.length)];
}

function scoreTagleGuess(answer, guess) {
  const result = Array(5).fill('absent');
  const remaining = {};

  for (let index = 0; index < 5; index += 1) {
    if (guess[index] === answer[index]) {
      result[index] = 'correct';
    } else {
      remaining[answer[index]] = (remaining[answer[index]] || 0) + 1;
    }
  }

  for (let index = 0; index < 5; index += 1) {
    if (result[index] === 'correct') {
      continue;
    }
    if (remaining[guess[index]] > 0) {
      result[index] = 'present';
      remaining[guess[index]] -= 1;
    }
  }

  return result;
}

function TagleGame({ onBack }) {
  const [answer, setAnswer] = useState(() => chooseTagleWord());
  const [guesses, setGuesses] = useState([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [message, setMessage] = useState('Guess the five-letter food safety word');
  const [lastTryHelpDismissed, setLastTryHelpDismissed] = useState(false);
  const [tagHelpUsed, setTagHelpUsed] = useState(false);
  const [resultDialogDismissed, setResultDialogDismissed] = useState(false);

  const gameStatus = guesses.includes(answer.word)
    ? 'won'
    : guesses.length === 6
      ? 'lost'
      : 'playing';
  const showLastTryHelp = gameStatus === 'playing'
    && guesses.length === 5
    && !lastTryHelpDismissed;

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || showLastTryHelp) {
        return;
      }
      if (/^[a-zA-Z]$/.test(event.key)) {
        const letter = event.key.toUpperCase();
        if (tagHelpUsed && !answer.word.includes(letter)) {
          return;
        }
        setCurrentGuess((guess) => guess.length < 5 ? `${guess}${letter}` : guess);
      } else if (event.key === 'Backspace') {
        setCurrentGuess((guess) => guess.slice(0, -1));
      } else if (event.key === 'Enter') {
        submitGuess();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function submitGuess() {
    if (gameStatus !== 'playing' || showLastTryHelp) {
      return;
    }
    if (currentGuess.length !== 5) {
      setMessage('Enter a five-letter word');
      return;
    }
    if (!/^[A-Z]{5}$/.test(currentGuess)) {
      setMessage('Use letters only');
      return;
    }

    setGuesses((previous) => [...previous, currentGuess]);
    setCurrentGuess('');
  }

  function startNewGame() {
    setAnswer(chooseTagleWord());
    setGuesses([]);
    setCurrentGuess('');
    setMessage('Guess the five-letter food safety word');
    setLastTryHelpDismissed(false);
    setTagHelpUsed(false);
    setResultDialogDismissed(false);
  }

  function askTagForHelp() {
    setTagHelpUsed(true);
    setLastTryHelpDismissed(true);
    setMessage('TAG has greyed out letters that are not in the answer');
  }

  function dismissLastTryHelp() {
    setLastTryHelpDismissed(true);
  }

  const letterStates = {};
  guesses.forEach((guess) => {
    scoreTagleGuess(answer.word, guess).forEach((state, index) => {
      const letter = guess[index];
      if (state === 'correct'
        || (state === 'present' && letterStates[letter] !== 'correct')
        || !letterStates[letter]) {
        letterStates[letter] = state;
      }
    });
  });

  const keyboardRows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

  return (
    <section className="game-card tagle-card" aria-labelledby="tagle-title">
      <img className="brand-logo" src="./tag-logo.jpeg" alt="The Acheson Group (TAG)" />
      <button className="back-to-games" type="button" onClick={onBack}>
        ← All TAG Games
      </button>
      <header className="game-header tagle-header">
        <p className="eyebrow">THE WORD GAME</p>
        <h1 id="tagle-title">TAGle</h1>
        <p className="tagle-subtitle">Testing your Word Recall</p>
        <p className="game-description" role="status" aria-live="polite">{message}</p>
      </header>

      <div className="tagle-board" role="grid" aria-label="TAGle guesses">
        {Array.from({ length: 6 }, (_, rowIndex) => {
          const guess = guesses[rowIndex] || (rowIndex === guesses.length ? currentGuess : '');
          const states = guesses[rowIndex] ? scoreTagleGuess(answer.word, guesses[rowIndex]) : [];
          return (
            <div className="tagle-row" role="row" key={rowIndex}>
              {Array.from({ length: 5 }, (_, letterIndex) => {
                const letter = guess[letterIndex] || '';
                return (
                  <div
                    className={`tagle-tile${states[letterIndex] ? ` tile-${states[letterIndex]}` : ''}${letter ? ' tile-filled' : ''}`}
                    role="gridcell"
                    aria-label={letter ? `${letter}${states[letterIndex] ? ` ${states[letterIndex]}` : ''}` : `Row ${rowIndex + 1}, letter ${letterIndex + 1}`}
                    key={letterIndex}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="tagle-keyboard" aria-label="On-screen keyboard">
        {keyboardRows.map((row) => (
          <div className="tagle-keyboard-row" key={row}>
            {row.split('').map((letter) => {
              const isExcludedByHelp = tagHelpUsed && !answer.word.includes(letter);
              return (
                <button
                  className={`tagle-key key-${letterStates[letter] || 'unused'}${isExcludedByHelp ? ' key-help-excluded' : ''}`}
                  type="button"
                  key={letter}
                  onClick={() => setCurrentGuess((guess) => guess.length < 5 ? `${guess}${letter}` : guess)}
                  disabled={gameStatus !== 'playing' || showLastTryHelp || isExcludedByHelp}
                  aria-label={letter}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        ))}
        <div className="tagle-keyboard-row tagle-keyboard-actions">
          <button
            className="tagle-key tagle-key-wide"
            type="button"
            onClick={submitGuess}
            disabled={gameStatus !== 'playing' || showLastTryHelp}
          >
            Enter
          </button>
          <button
            className="tagle-key tagle-key-wide"
            type="button"
            onClick={() => setCurrentGuess((guess) => guess.slice(0, -1))}
            disabled={gameStatus !== 'playing' || showLastTryHelp}
            aria-label="Delete"
          >
            Delete
          </button>
        </div>
      </div>

      {gameStatus !== 'playing' && (
        <button className="game-button tagle-new-game" type="button" onClick={startNewGame}>
          Play another TAGle <span aria-hidden="true">↗</span>
        </button>
      )}

      {gameStatus !== 'playing' && !resultDialogDismissed && (
        <div className="modal-backdrop">
          <section
            className="help-dialog clean-dialog tagle-result-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="tagle-result-title"
            aria-describedby="tagle-result-statement"
          >
            {gameStatus === 'won' && <div className="celebration-icon" aria-hidden="true">🎉</div>}
            <h2 id="tagle-result-title">
              {gameStatus === 'won' ? 'You got it!' : 'Looks like you need some help'}
            </h2>
            <p id="tagle-result-statement">
              {gameStatus === 'won' ? answer.winningStatement : answer.losingStatement}
            </p>
            <button
              className="help-button help-button-yes"
              type="button"
              onClick={() => setResultDialogDismissed(true)}
            >
              {gameStatus === 'won' ? 'Hooray!' : 'Got it'}
            </button>
          </section>
        </div>
      )}

      {showLastTryHelp && (
        <div className="modal-backdrop help-backdrop">
          <section
            className="help-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="tagle-help-title"
          >
            <h2 id="tagle-help-title">Ask TAG for help</h2>
            <div className="help-dialog-actions">
              <button className="help-button help-button-yes" type="button" onClick={askTagForHelp}>
                Yes
              </button>
              <button className="help-button" type="button" onClick={dismissLastTryHelp}>
                No
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function getRandomEmptyCells(count, occupiedCells = []) {
  const occupied = new Set(occupiedCells);
  const emptyCells = Array.from({ length: CELL_COUNT }, (_, cell) => cell)
    .filter((cell) => !occupied.has(cell));

  for (let index = emptyCells.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [emptyCells[index], emptyCells[swapIndex]] = [emptyCells[swapIndex], emptyCells[index]];
  }

  return emptyCells.slice(0, count);
}

function App() {
  const [selectedGame, setSelectedGame] = useState(null);
  const [gameState, setGameState] = useState('ready');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_LENGTH);
  const [listeriaCells, setListeriaCells] = useState([]);
  const [growthStopped, setGrowthStopped] = useState(false);
  const [tagHelpUsed, setTagHelpUsed] = useState(false);
  const [helpPromptStep, setHelpPromptStep] = useState(0);
  const [cleanPromptDismissed, setCleanPromptDismissed] = useState(false);
  const showHelpPrompt = gameState === 'playing'
    && listeriaCells.length === HELP_PROMPT_THRESHOLDS[helpPromptStep];

  useEffect(() => {
    if (gameState !== 'playing' || showHelpPrompt) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((time) => Math.max(0, time - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [gameState, showHelpPrompt]);

  useEffect(() => {
    if (gameState !== 'playing' || growthStopped || showHelpPrompt) {
      return undefined;
    }

    const growthTimer = window.setInterval(() => {
      setListeriaCells((currentCells) => {
        if (currentCells.length === 0) {
          return currentCells;
        }

        const nextCellCount = Math.min(currentCells.length + LISTERIA_GROWTH_AMOUNT, CELL_COUNT);
        const nextHelpThreshold = HELP_PROMPT_THRESHOLDS[helpPromptStep];
        const shouldPauseAtHelpThreshold = nextHelpThreshold !== undefined
          && currentCells.length < nextHelpThreshold
          && nextCellCount > nextHelpThreshold;
        const targetCount = shouldPauseAtHelpThreshold ? nextHelpThreshold : nextCellCount;
        const newCellCount = targetCount - currentCells.length;
        return [...currentCells, ...getRandomEmptyCells(newCellCount, currentCells)];
      });
    }, LISTERIA_GROWTH_INTERVAL);

    return () => window.clearInterval(growthTimer);
  }, [gameState, growthStopped, showHelpPrompt, helpPromptStep]);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft === 0) {
      setGameState('finished');
    }
  }, [gameState, timeLeft]);

  function startGame() {
    setScore(0);
    setTimeLeft(GAME_LENGTH);
    setListeriaCells(getRandomEmptyCells(INITIAL_LISTERIA_COUNT));
    setGrowthStopped(false);
    setTagHelpUsed(false);
    setHelpPromptStep(0);
    setCleanPromptDismissed(false);
    setGameState('playing');
  }

  function tapListeria(cell) {
    if (gameState !== 'playing' || showHelpPrompt || !listeriaCells.includes(cell)) {
      return;
    }

    setScore((currentScore) => currentScore + 1);
    setListeriaCells((currentCells) => currentCells.filter((currentCell) => currentCell !== cell));
  }

  function askTagForHelp() {
    setListeriaCells((currentCells) => currentCells.slice(0, Math.ceil(currentCells.length / 2)));
    setGrowthStopped(true);
    setTagHelpUsed(true);
    setHelpPromptStep(HELP_PROMPT_THRESHOLDS.length);
  }

  function dismissHelpPrompt() {
    setHelpPromptStep((step) => step + 1);
  }

  function dismissCleanPrompt() {
    setCleanPromptDismissed(true);
  }

  const showCleanPrompt = gameState === 'playing'
    && listeriaCells.length === 0
    && !cleanPromptDismissed;

  const statusMessage = {
    ready: 'Can you get your plant TAG clean?',
    playing: 'Tap the Listeria to clean it up before your problem gets out of hand',
    finished: 'Time is up! Want to play again?',
  }[gameState];

  return (
    <main className="game-page">
      {selectedGame === null ? (
        <section className="game-card game-picker" aria-labelledby="game-picker-title">
          <header className="game-header">
            <img className="brand-logo" src="./tag-logo.jpeg" alt="The Acheson Group (TAG)" />
            <p className="eyebrow">THE ACHESON GROUP</p>
            <h1 id="game-picker-title">Pick a TAG Game</h1>
            <p className="game-description">Choose a game to play.</p>
          </header>
          <div className="game-list" aria-label="Available games">
            {GAMES.map((game) => (
              <button
                className="game-button"
                key={game.id}
                type="button"
                onClick={() => setSelectedGame(game.id)}
              >
                {game.name}
                <span aria-hidden="true"> ↗</span>
              </button>
            ))}
          </div>
        </section>
      ) : selectedGame === 'tagle' ? (
        <TagleGame onBack={() => setSelectedGame(null)} />
      ) : (
        <section className="game-card" aria-labelledby="game-title">
          <button className="back-to-games" type="button" onClick={() => setSelectedGame(null)}>
            ← All TAG Games
          </button>
          <header className="game-header">
            <img className="brand-logo" src="./tag-logo.jpeg" alt="The Acheson Group (TAG)" />
            <p className="eyebrow">THE MICROBE GAME</p>
            <h1 id="game-title">Listeria Dash</h1>
            <p className="game-description">{statusMessage}</p>
          </header>

          <div className="scoreboard" role="group" aria-label="Listeria statistics">
            <div className="stat">
              <span className="stat-label">Listeria Detected</span>
              <strong aria-live="polite">{score}</strong>
            </div>
            <div className="stat-divider" aria-hidden="true" />
            <div className="stat">
              <span className="stat-label">Listeria Contamination</span>
              <strong aria-live="polite">{listeriaCells.length}</strong>
            </div>
          </div>

          <div className="grid-board" role="group" aria-label="10 by 10 Listeria game grid">
            {Array.from({ length: CELL_COUNT }, (_, cell) => {
              const hasListeria = listeriaCells.includes(cell);
              return (
                <button
                  className={`grid-cell${hasListeria ? ' cell-active' : ''}`}
                  key={cell}
                  type="button"
                  onClick={() => tapListeria(cell)}
                  aria-label={hasListeria
                    ? gameState === 'playing' ? 'Tap a Listeria' : 'Listeria'
                    : `Empty cell ${cell + 1}`}
                  disabled={gameState !== 'playing' || showHelpPrompt}
                >
                  {hasListeria && (
                    <img className="listeria" src="./listeria.svg" alt="" />
                  )}
                </button>
              );
            })}
            {gameState === 'finished' && listeriaCells.length > 0 && (
              <div className="game-over-overlay" role="status">
                <strong>Game Over</strong>
                <span>Your plant has been shut down</span>
              </div>
            )}
          </div>

          <button className="game-button" type="button" onClick={startGame}>
            {gameState === 'ready' ? 'Start game' : gameState === 'playing' ? 'Restart game' : 'Play again'}
            <span aria-hidden="true"> ↗</span>
          </button>
          <p className="how-to-play">Tap the cartoon Listeria to move it from your equipment. Can you get your plant clean in time?</p>
        </section>
      )}
      <p className="footer-note">TAG, you're it. Serious about food safety. Not about games.</p>
      {showHelpPrompt && (
        <div className="modal-backdrop help-backdrop">
          <section
            className="help-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="help-dialog-title"
          >
            <h2 id="help-dialog-title">Ask TAG for help</h2>
            <div className="help-dialog-actions">
              <button className="help-button help-button-yes" type="button" onClick={askTagForHelp}>
                Yes
              </button>
              <button className="help-button" type="button" onClick={dismissHelpPrompt}>
                No
              </button>
            </div>
          </section>
        </div>
      )}
      {showCleanPrompt && (
        <div className="modal-backdrop">
          <section
            className="help-dialog clean-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clean-dialog-title"
          >
            <div className="celebration-icon" aria-hidden="true">🎉</div>
            <h2 id="clean-dialog-title">Your Plant is Clean</h2>
            {tagHelpUsed && (
              <p className="tag-clean-message">There's clean and then there's TAG clean</p>
            )}
            <button className="help-button help-button-yes" type="button" onClick={dismissCleanPrompt}>
              Hooray!
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
