// Las letras de Fortka en los widgets y la pantalla bloqueada del iPhone: van dentro de la extensión que los dibuja, que no
// alcanza a ver las de la app. En `app.json` va antes de `expo-widgets`, para correr cuando esa extensión ya existe.
const fs = require('node:fs');
const path = require('node:path');

const { default: plist } = require('@expo/plist');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const TARGET = 'ExpoWidgetsTarget';
const SOURCE = 'assets/fonts/widget';
const fonts = ['FortkaFuerte.ttf', 'FortkaTexto.ttf', 'FortkaTitulo.ttf'];

module.exports = function withWidgetFonts(config) {
  const withFiles = withDangerousMod(config, [
    'ios',
    (c) => {
      const { projectRoot, platformProjectRoot } = c.modRequest;
      const folder = path.join(platformProjectRoot, TARGET);
      for (const name of fonts) fs.copyFileSync(path.join(projectRoot, SOURCE, name), path.join(folder, name));
      const file = path.join(folder, 'Info.plist');
      const info = plist.parse(fs.readFileSync(file, 'utf8'));
      fs.writeFileSync(file, plist.build({ ...info, UIAppFonts: fonts }));
      return c;
    },
  ]);
  return withXcodeProject(withFiles, (c) => {
    const project = c.modResults;
    const targets = project.pbxNativeTargetSection();
    const targetUuid = Object.keys(targets).find((id) => String(targets[id].name).replaceAll('"', '') === TARGET);
    if (!targetUuid) throw new Error(`Falta ${TARGET}: «widget-fonts» va antes de «expo-widgets» en app.json`);
    // Sin esto, el paso de recursos que encuentra es el de la app y las letras quedarían allá.
    const own = targets[targetUuid].buildPhases.some(({ comment }) => comment === 'Resources');
    if (!own) project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', targetUuid);
    for (const filepath of fonts)
      IOSConfig.XcodeUtils.addResourceFileToGroup({
        filepath,
        groupName: TARGET,
        project,
        isBuildFile: true,
        targetUuid,
      });
    return c;
  });
};
