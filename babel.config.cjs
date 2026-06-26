// filepath: babel.config.cjs
// Use CJS so Jest's synchronous Babel loader can read it, even though
// package.json declares "type": "module" for the app source.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
  ],
};
