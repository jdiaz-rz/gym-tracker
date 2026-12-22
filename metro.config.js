// Configuración de Metro. Habilita los recursos .wasm y las cabeceras COOP/COEP
// que necesita expo-sqlite para funcionar en web.
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

// three trae dos copias (import y require) y las librerías mezclan ambas: se usa siempre la misma.
const threeFile = path.join(path.dirname(require.resolve('three')), 'three.module.js');
const { resolveRequest } = config.resolver;
config.resolver.resolveRequest = (context, name, platform) =>
  name === 'three'
    ? { type: 'sourceFile', filePath: threeFile }
    : (resolveRequest ?? context.resolveRequest)(context, name, platform);

config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
