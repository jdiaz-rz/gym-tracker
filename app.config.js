// La configuración está en `app.json`. Aquí solo se agrega cuándo se armó la app: la versión no cambia en cada APK, y al contar
// un problema hace falta saber cuál es.
const two = (n) => String(n).padStart(2, '0');

module.exports = ({ config }) => {
  const d = new Date();
  const built = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  return { ...config, extra: { ...config.extra, built } };
};
