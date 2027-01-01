// Las fotos del cuerpo (`src/db/body-photos.ts`) y la sesión de la nube (`src/ui/cloud-keep.ts`) no van en la copia de
// Google ni al pasar los datos a otro celular.
// Lo demás de la app sí. Android 12 o más nuevo lee un archivo de reglas y los anteriores, otro.
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const DB = 'SQLite/body-photos.db';
const excludes =
  ['', '-journal', '-wal', '-shm'].map((end) => `<exclude domain="file" path="${DB}${end}" />`).join('') +
  '<exclude domain="sharedpref" path="SecureStore" />';
const FILES = {
  'private_photos_backup.xml': `<full-backup-content>${excludes}</full-backup-content>`,
  'private_photos_extraction.xml': `<data-extraction-rules><cloud-backup>${excludes}</cloud-backup><device-transfer>${excludes}</device-transfer></data-extraction-rules>`,
};

const withFiles = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(folder, { recursive: true });
      for (const [name, text] of Object.entries(FILES))
        fs.writeFileSync(path.join(folder, name), `<?xml version="1.0" encoding="utf-8"?>\n${text}\n`);
      return mod;
    },
  ]);

module.exports = (config) =>
  withFiles(
    withAndroidManifest(config, (mod) => {
      const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
      app.$['android:fullBackupContent'] = '@xml/private_photos_backup';
      app.$['android:dataExtractionRules'] = '@xml/private_photos_extraction';
      return mod;
    }),
  );
