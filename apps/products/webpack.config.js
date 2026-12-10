const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('@module-federation/enhanced/webpack');

// Shared as singletons: only one copy of React is ever downloaded.
const shared = {
  react: { singleton: true, requiredVersion: '^19.0.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  // The shared UI library: one copy at runtime, whichever MFE loads first provides it.
  // A remote built against an incompatible version gets a console warning and still
  // uses the singleton (strictVersion: true would make it fail instead).
  '@shop/ui': { singleton: true, requiredVersion: '^1.0.0' },
};

module.exports = (env, argv) => ({
  entry: './src/index.js',
  mode: argv.mode || 'development',
  devtool: 'source-map',
  output: {
    path: path.resolve(__dirname, 'dist'),
    publicPath: 'auto',
    clean: true,
  },
  resolve: { extensions: ['.js', '.jsx'] },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: { presets: [['@babel/preset-react', { runtime: 'automatic' }]] },
        },
      },
      { test: /\.(png|jpe?g|svg)$/, type: 'asset/resource' },
    ],
  },
  devServer: {
    port: 3001,
    // No HMR for a remote: its hot updates run inside the host page, where they fail
    // ("webpackHotUpdateproducts is not a function"). Live reload refreshes the whole page instead.
    hot: false,
    liveReload: true,
    headers: { 'Access-Control-Allow-Origin': '*' },
    client: { webSocketURL: 'ws://localhost:3001/ws' },
  },
  plugins: [
    new ModuleFederationPlugin({
      name: 'products',
      filename: 'remoteEntry.js',
      exposes: { './ProductSection': './src/ProductSection' },
      shared,
      dts: false, // plain JS demo; turn on for TypeScript projects
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
});
