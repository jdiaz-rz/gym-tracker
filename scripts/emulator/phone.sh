# Ayudas para el celular simulado «fortka» (Android 16, 1080 × 2340 a 480 dpi). Se cargan con `. scripts/emulator/phone.sh`.
# Encenderlo: emulator.exe -avd fortka -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot -gpu host
# Siempre van con `-s emulator-5554`, para no tocar un celular de verdad conectado. Solo datos inventados.
export MSYS_NO_PATHCONV=1 ANDROID_HOME="$LOCALAPPDATA/Android/Sdk"
A="$ANDROID_HOME/platform-tools/adb.exe" E=emulator-5554 P=com.jdiazrz.gymtracker
D=/data/data/$P/files/SQLite
adb() { timeout "${TO:-15}" "$A" -s $E "$@"; }
sh_() { adb shell "$@"; }
# Captura en scripts/.tmp/shots/<nombre>.png
shot() { adb exec-out screencap -p >"scripts/.tmp/shots/$1.png"; }
# Los textos de la pantalla. No sirve mientras algo cambie cada segundo, como una cuenta: ahí, tocar por posición.
ui() { sh_ "uiautomator dump /sdcard/u.xml >/dev/null; cat /sdcard/u.xml" | tr '>' '\n'; }
tapHas() {
  local at
  at=$(ui | grep -F "$1" | grep -oE 'bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ')
  set -- "$1" $at
  [ -n "$5" ] || { echo "no está: $1"; return 1; }
  sh_ input tap $((($2 + $4) / 2)) $((($3 + $5) / 2))
}
open() { sh_ am start -a android.intent.action.VIEW -d "$1" $P >/dev/null; sleep "${2:-4}"; }
# Cambia los datos por los de un archivo SQL (hace falta `adb root`).
fill() {
  sh_ am force-stop $P
  adb push "$1" /data/local/tmp/f.sql >/dev/null
  sh_ "sqlite3 $D/gym.db < /data/local/tmp/f.sql; chown \$(stat -c %u:%g $D) $D/*"
}
# Un paso del GPS: longitud y latitud. La hora del celular debe ser la del PC, o la app descarta los puntos.
step() { adb emu geo fix "$1" "$2" 35 >/dev/null; }
