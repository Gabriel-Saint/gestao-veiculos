// Conventional Commits em português, sem trailers de coautoria.
export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'sem-coautoria': ({ raw }) => [
          !/^co-authored-by:/im.test(raw ?? ''),
          'commits não podem ter trailer Co-Authored-By',
        ],
      },
    },
  ],
  rules: {
    'header-max-length': [2, 'always', 72],
    'subject-case': [0],
    'subject-full-stop': [2, 'never', '.'],
    'scope-enum': [
      2,
      'always',
      ['api', 'web', 'identity', 'fleet', 'alerts', 'mail', 'db', 'specs'],
    ],
    'sem-coautoria': [2, 'always'],
  },
};
