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
    port: 3010,
    // No HMR for a remote: its hot updates run inside the host page, where they fail
    // ("webpackHotUpdatecart is not a function"). Live reload refreshes the whole page instead.
    hot: false,
    liveReload: true,
    headers: { 'Access-Control-Allow-Origin': '*' },
    client: { webSocketURL: 'ws://localhost:3010/ws' },
  },
  plugins: [
    new ModuleFederationPlugin({
      // Not just 'wishlist': the template has an SVG symbol with id="wishlist",
      // and the browser exposes element ids as globals (window.wishlist),
      // which would clash with the remote's global container name.
      name: 'wishlist_mfe',
      filename: 'remoteEntry.js',
      exposes: {
        './WishlistBadge': './src/WishlistBadge',
        './WishlistPanel': './src/WishlistPanel',
      },
      shared,
      dts: false,
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
});
