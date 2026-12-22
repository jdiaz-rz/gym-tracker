// Al armar la versión final, Android quita y renombra el código que cree que no se usa. expo-gl crea su vista y llama
// a `flush` por nombre, y sus reglas no lo dicen: sin esto, la app se cierra al mostrar el 3D.
const fs = require('node:fs');
const path = require('node:path');
const { CodeGenerator, withDangerousMod } = require('expo/config-plugins');

module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, 'app/proguard-rules.pro');
      const { contents } = CodeGenerator.mergeContents({
        tag: 'keep-expo-gl',
        src: fs.readFileSync(file, 'utf8'),
        newSrc: '-keep class expo.modules.gl.** { *; }',
        anchor: /^# Add any project specific keep options here:/m,
        offset: 1,
        comment: '#',
      });
      fs.writeFileSync(file, contents);
      return mod;
    },
  ]);
