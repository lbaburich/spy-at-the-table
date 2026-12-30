const TICKET = /^Refs: TASK-\d+$/m;

// Git adds comments, and a diff with `git commit -v`, below the message.
const lastParagraph = (raw) =>
  raw
    .split(/^# -+ >8 -+$/m)[0]
    .replace(/^#.*$/gm, '')
    .trim()
    .split(/\n\s*\n/)
    .slice(1)
    .pop() ?? '';

const ticketFooter = ({ raw }) => [
  TICKET.test(lastParagraph(raw)),
  'the last paragraph needs a line such as "Refs: TASK-3"',
];

export default {
  extends: ['@commitlint/config-conventional'],
  parserPreset: { parserOpts: { issuePrefixes: ['TASK-'] } },
  // By default, messages such as "fixup! x" and "1.2.3" are not checked. Only Git's own merge
  // messages may skip the check.
  defaultIgnores: false,
  ignores: [
    (message) => /^Merge (branch|branches|remote-tracking branch|tag|commit) '/.test(message),
  ],
  plugins: [{ rules: { 'ticket-footer': ticketFooter } }],
  rules: {
    'references-empty': [2, 'never'],
    'ticket-footer': [2, 'always'],
  },
};
