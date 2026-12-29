// De expo-camera solo se usa tomar fotos. El escáner de documentos y el lector de códigos de Google, que vienen con
// ella, quedan fuera: pesan y le piden a Google Play bajar sus piezas. (El lector también se apaga en app.json.)
const { AndroidConfig, withAndroidManifest, withGradleProperties } = require('expo/config-plugins');

const NAME = 'com.google.mlkit.vision.DEPENDENCIES';

module.exports = (config) =>
  withGradleProperties(
    withAndroidManifest(config, (mod) => {
      AndroidConfig.Manifest.ensureToolsAvailable(mod.modResults);
      const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
      const others = (app['meta-data'] ?? []).filter((x) => x.$['android:name'] !== NAME);
      app['meta-data'] = [...others, { $: { 'android:name': NAME, 'tools:node': 'remove' } }];
      return mod;
    }),
    (mod) => {
      AndroidConfig.BuildProperties.updateAndroidBuildProperty(
        mod.modResults,
        'expo.camera.document-scanner-enabled',
        'false',
      );
      return mod;
    },
  );
