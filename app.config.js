// La configuración está en `app.json`. Aquí solo se agrega lo que se calcula: el número interno de Android y cuándo se armó.
const { versionCode } = require('./scripts/version');

const two = (n) => String(n).padStart(2, '0');

module.exports = ({ config }) => {
  const d = new Date();
  const built = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  return {
    ...config,
    android: { ...config.android, versionCode: versionCode(config.version) },
    extra: { ...config.extra, built },
  };
};
