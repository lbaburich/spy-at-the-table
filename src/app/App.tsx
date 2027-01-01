import { useLayoutEffect, useReducer } from 'react';
import { deal } from '../game/deal';
import { initialGame, play } from '../game/game';
import { AccuseScreen } from '../screens/AccuseScreen';
import { AnswerScreen } from '../screens/AnswerScreen';
import { CardScreen } from '../screens/CardScreen';
import { HandoverScreen } from '../screens/HandoverScreen';
import { RoundScreen } from '../screens/RoundScreen';
import { SetupScreen } from '../screens/SetupScreen';
import { loadGame, saveGame } from './storage';

export function App() {
  const [game, dispatch] = useReducer(play, initialGame, (fresh) => loadGame() ?? fresh);

  // Before the new screen is painted, so that a refresh never opens the screen before it.
  useLayoutEffect(() => {
    saveGame(game);
  }, [game]);

  if (game.screen === 'setup') {
    return (
      <SetupScreen
        settings={game.settings}
        onChange={(settings) => {
          dispatch({ type: 'changeSettings', settings });
        }}
        onStart={() => {
          const dealt = deal(game.settings.players.length, Math.random);
          dispatch({ type: 'start', deal: dealt, now: Date.now() });
        }}
      />
    );
  }

  const { players } = game.settings;

  if (game.screen === 'round') {
    return (
      <RoundScreen
        firstAsker={players[game.deal.firstAskerIndex] ?? ''}
        clock={game.clock}
        onPause={() => {
          dispatch({ type: 'pause', now: Date.now() });
        }}
        onResume={() => {
          dispatch({ type: 'resume', now: Date.now() });
        }}
        onEndRound={() => {
          dispatch({ type: 'endRound' });
        }}
      />
    );
  }

  if (game.screen === 'accuse') {
    return (
      <AccuseScreen
        onShowAnswer={() => {
          dispatch({ type: 'showAnswer' });
        }}
      />
    );
  }

  if (game.screen === 'answer') {
    return (
      <AnswerScreen
        spy={players[game.deal.spyIndex] ?? ''}
        location={game.deal.location}
        onPlayAgain={() => {
          const dealt = deal(players.length, Math.random);
          dispatch({ type: 'playAgain', deal: dealt, now: Date.now() });
        }}
        onChangePlayers={() => {
          dispatch({ type: 'changePlayers' });
        }}
      />
    );
  }

  const player = {
    name: players[game.playerIndex] ?? '',
    playerNumber: game.playerIndex + 1,
    playerCount: players.length,
  };

  if (game.screen === 'handover') {
    return (
      <HandoverScreen
        {...player}
        endsAt={game.endsAt}
        onDone={() => {
          dispatch({ type: 'handoverDone' });
        }}
      />
    );
  }

  return (
    <CardScreen
      {...player}
      location={game.playerIndex === game.deal.spyIndex ? null : game.deal.location}
      nextName={players[game.playerIndex + 1] ?? null}
      hasLooked={game.hasLooked}
      onLooked={() => {
        dispatch({ type: 'looked' });
      }}
      onPassOn={() => {
        dispatch({ type: 'passOn', now: Date.now() });
      }}
    />
  );
}
