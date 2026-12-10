const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const { ModuleFederationPlugin } = require('@module-federation/enhanced/webpack');

// Shared as singletons: only one copy of React is ever downloaded.
const shared = {
  react: { singleton: true, requiredVersion: '^19.0.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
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
    port: 3000,
    headers: { 'Access-Control-Allow-Origin': '*' },
    client: { webSocketURL: 'ws://localhost:3000/ws' },
  },
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      remotes: {}, // registered at runtime from config, see src/bootstrap.js
      shared,
      dts: false,
    }),
    new webpack.DefinePlugin({
      'process.env.PRODUCTS_URL': JSON.stringify(process.env.PRODUCTS_URL || 'http://localhost:3001'),
      'process.env.CART_URL': JSON.stringify(process.env.CART_URL || 'http://localhost:3002'),
      'process.env.DEALS_URL': JSON.stringify(process.env.DEALS_URL || 'http://localhost:3003'),
    }),
    new CopyPlugin({
      patterns: [{ from: 'public', globOptions: { ignore: ['**/index.html'] } }],
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
});
