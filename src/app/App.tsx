import { useReducer } from 'react';
import { initialGame, play } from '../game/game';
import { SetupScreen } from '../screens/SetupScreen';

export function App() {
  const [game, dispatch] = useReducer(play, initialGame);

  return (
    <SetupScreen
      settings={game.settings}
      onChange={(settings) => {
        dispatch({ type: 'changeSettings', settings });
      }}
    />
  );
}
