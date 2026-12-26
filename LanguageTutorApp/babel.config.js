const fs = require('fs');
const path = require('path');

const ALLOWED_ENV_KEYS = new Set([
  'GEMINI_API_KEY',
  'GROQ_API_KEY',
  'TUTOR_PROXY_URL',
]);

function readDotEnv(envPath) {
  if (!fs.existsSync(envPath)) {
    return {};
  }
  const result = {};
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    const value = line
      .slice(eqIndex + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
    if (ALLOWED_ENV_KEYS.has(key)) {
      result[key] = value;
    }
  }
  return result;
}

function inlineDotEnvPlugin({ types: t }) {
  const envPath = path.resolve(__dirname, '.env');
  const dotEnv = readDotEnv(envPath);

  return {
    visitor: {
      MemberExpression(memberPath) {
        const { node } = memberPath;
        if (
          !node.computed &&
          t.isMemberExpression(node.object) &&
          t.isIdentifier(node.object.object, { name: 'process' }) &&
          t.isIdentifier(node.object.property, { name: 'env' }) &&
          t.isIdentifier(node.property) &&
          ALLOWED_ENV_KEYS.has(node.property.name)
        ) {
          const key = node.property.name;
          const value = dotEnv[key] || process.env[key] || '';
          memberPath.replaceWith(t.stringLiteral(value));
        }
      },
    },
  };
}

module.exports = function (api) {
  const envPath = path.resolve(__dirname, '.env');
  api.cache.invalidate(() =>
    fs.existsSync(envPath) ? fs.statSync(envPath).mtimeMs : 0,
  );

  return {
    presets: ['babel-preset-expo'],
    plugins: [inlineDotEnvPlugin],
  };
};
