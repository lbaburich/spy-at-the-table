import { useReducer } from 'react';
import { deal } from '../game/deal';
import { initialGame, play } from '../game/game';
import { CardScreen } from '../screens/CardScreen';
import { HandoverScreen } from '../screens/HandoverScreen';
import { SetupScreen } from '../screens/SetupScreen';

export function App() {
  const [game, dispatch] = useReducer(play, initialGame);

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
