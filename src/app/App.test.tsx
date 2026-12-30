import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';

test('the start page asks who is playing', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>Who is playing?</h1>');
});
