#!/bin/bash
# Prueba Fortka en un iPhone simulado y deja las fotos. Corre en un Mac (`.github/workflows/iphone.yml`); solo datos inventados.
# run.sh <modelo> <idioma> <region> <light|dark> <tema de la app: auto|claro|oscuro> <carpeta de las fotos> [pruebas: todas o sus nombres]
# Antes: APP (la app armada), DATOS (lo que deja `data.test.ts`) y WORK (una carpeta para lo temporal).
set -uo pipefail
MODEL=$1 LANGUAGE_=$2 REGION=$3 LOOK=$4 THEME=$5 OUT=$6 ONLY=${7:-todas}
ID_APP=com.jdiazrz.gymtracker
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT" "$WORK"
OUT=$(cd "$OUT" && pwd)

RUNTIME=$(xcrun simctl list runtimes -j | jq -r '[.runtimes[] | select(.platform == "iOS" and .isAvailable)] | sort_by(.version | split(".") | map(tonumber)) | last.identifier')
PHONE=$(xcrun simctl create "Fortka $MODEL" "$MODEL" "$RUNTIME") || exit 1
echo "$MODEL, $RUNTIME, $LANGUAGE_, $LOOK, la app en $THEME" | tee "$OUT/informe.txt"
sim() { xcrun simctl "$1" "$PHONE" "${@:2}"; }

# Idioma y teclado, antes de volver a prenderlo: así lo toma todo el sistema.
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false
sim bootstatus -b >/dev/null
sim spawn defaults write -g AppleLanguages -array "$LANGUAGE_-$REGION" "$LANGUAGE_"
sim spawn defaults write -g AppleLocale -string "${LANGUAGE_}_$REGION"
sim spawn defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
sim shutdown
sim bootstatus -b >/dev/null
sim ui appearance "$LOOK"

sim install "$APP" || exit 1
HOME_APP=$(sim get_app_container "$ID_APP" data)
mkdir -p "$HOME_APP/Documents/SQLite"
cp "$DATOS/gym.db" "$HOME_APP/Documents/SQLite/gym.db"
sqlite3 "$HOME_APP/Documents/SQLite/gym.db" "INSERT OR REPLACE INTO setting (key, value) VALUES ('theme', '$THEME')"

# Los widgets y la pantalla bloqueada leen una carpeta que comparten con la app: sin ella no salen.
GROUP=$(sim get_app_container "$ID_APP" groups 2>&1)
echo "carpeta de los widgets: $GROUP" | tee -a "$OUT/informe.txt"

# Una cara registrada, para desbloquear las fotos.
sim spawn notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
sim spawn notifyutil -p com.apple.BiometricKit.enrollmentChanged

# La primera vez que abre tarda más de lo que esperan las pruebas. La foto dice si abrió o se cerró.
# La lista se guarda antes de buscar: con `pipefail`, `grep -q` corta al que la escribe y parecía que la app se había cerrado.
for n in 1 2 3; do
  if sim launch "$ID_APP" | tee -a "$OUT/informe.txt"; then
    sleep 20
    sim io screenshot "$OUT/00-primera-vez-$n.png" >/dev/null 2>&1
    OPEN=$(sim spawn launchctl list)
    grep -q "$ID_APP" <<<"$OPEN" && echo "abrió bien" | tee -a "$OUT/informe.txt" && break
    echo "SE CERRÓ al abrir por primera vez" | tee -a "$OUT/informe.txt"
  fi
  sleep 15
done
sim terminate "$ID_APP"

# Una carpeta en «En mi iPhone», para elegirla en la prueba de la copia automática.
LOCAL=$(find ~/Library/Developer/CoreSimulator/Devices/"$PHONE"/data/Containers/Shared/AppGroup -maxdepth 2 -name 'File Provider Storage' 2>/dev/null | head -1)
[ -n "$LOCAL" ] && mkdir -p "$LOCAL/Copias"
echo "carpeta «En mi iPhone»: ${LOCAL:-todavía no existe}" | tee -a "$OUT/informe.txt"

[ -d "$WORK/Pruebas.xcodeproj" ] || ruby "$HERE/project.rb" "$WORK" || exit 1
CHOSEN=()
# La prueba pide la cara dejando un archivo.
while sleep 1; do
  [ -f "$OUT/cara.pedir" ] || continue
  rm "$OUT/cara.pedir"
  sim spawn notifyutil -p com.apple.BiometricKit_Sim.pearl.match
done &
FACE=$!
# Qué tan ocupado está el Mac: si no da abasto, el iPhone demora los toques y no alcanza a dibujar las tarjetas.
while sleep 5; do
  echo "$(date +%T) $(sysctl -n vm.loadavg) $(ps -Aro %cpu=,comm= | head -5 | awk '{n=split($0,a,"/"); printf "%s %s; ", $1, a[n]}')"
done >"$OUT/carga.log" 2>/dev/null &
LOAD=$!
if [ "$ONLY" != todas ]; then
  for test in $ONLY; do CHOSEN+=(-only-testing:"Pruebas/Recorrido/$test"); done
fi
TEST_RUNNER_FOTOS=$OUT TEST_RUNNER_DATOS=$DATOS xcodebuild test \
  -project "$WORK/Pruebas.xcodeproj" -scheme Pruebas -destination "id=$PHONE" -derivedDataPath "$WORK/pruebas" \
  -parallel-testing-enabled NO -retry-tests-on-failure -test-iterations 2 ${CHOSEN[@]+"${CHOSEN[@]}"} >"$OUT/xcodebuild.log" 2>&1
echo "xcodebuild terminó con $?" | tee -a "$OUT/informe.txt"
kill $FACE $LOAD
grep -E "error:|Test Case.*(passed|failed)" "$OUT/xcodebuild.log" | sort -u | head -40 | tee -a "$OUT/informe.txt"

# Los avisos de datos y de salud, como los ve quien todavía no ha respondido.
HOME_APP=$(sim get_app_container "$ID_APP" data)
for ask in health_consent data_consent; do
  sim terminate "$ID_APP" >/dev/null 2>&1
  sqlite3 "$HOME_APP/Documents/SQLite/gym.db" "DELETE FROM setting WHERE key = '$ask'"
  sim launch "$ID_APP" >/dev/null
  sleep 12
  sim io screenshot "$OUT/aviso-$ask.png" >/dev/null 2>&1
done

# Las fotos del cuerpo tienen que quedar en una carpeta que iCloud no copie.
HOME_APP=$(sim get_app_container "$ID_APP" data)
{
  echo "--- archivos de la app"
  (cd "$HOME_APP/Documents" && find . -type f | head -40)
  echo "--- dibujos de los widgets"
  GROUP_DIR=$(cut -f2 <<<"$GROUP" | head -1)
  [ -d "$GROUP_DIR" ] && find "$GROUP_DIR" -name '*.png' -size +0 | wc -l
  echo "--- marca de «no copiar» en la carpeta de las fotos"
  xattr -l "$HOME_APP/Documents/SQLite/private" 2>&1 | head -5
  echo "--- copia automática: hora, tamaño, nombre y cuántas series trae"
  find ~/Library/Developer/CoreSimulator/Devices/"$PHONE"/data/Containers -name 'fortka-auto-*' 2>/dev/null | while read -r copy; do
    echo "$(stat -f '%Sm %z' -t '%H:%M:%S' "$copy") ${copy#*/Containers/} $(jq -r '.format + " " + (.tables.exercise_set | length | tostring)' "$copy" 2>&1 | head -1)"
  done
} >>"$OUT/informe.txt"
# Lo que dijo la app por dentro: si le llegó la ubicación, y los errores.
sim spawn log show --last 45m --style compact --predicate 'process == "Fortka" OR process == "ExpoWidgetsTarget"' 2>/dev/null |
  grep -iE "EXTaskService|ExpoWidgets|property-list|location|error|fault|exception|javascript" |
  grep -vE "dt\.xctest|ChildIdentity|state dumps" | tail -2500 | cut -c1-400 >"$OUT/registro.log"
# Si la app habló en la salida, y a qué hora.
sim spawn log show --last 45m --style compact --predicate 'subsystem == "fortka"' 2>/dev/null | cut -c1-200 >"$OUT/voz.log"
{
  echo "--- voz de las salidas"
  grep "Fortka voz" "$OUT/voz.log" || echo "No habló. Es normal si esta vuelta no pasó por «voz»."
  echo "--- pantalla privada: «no sale» al abrir las fotos y «ya sale» al dejarlas"
  grep "Fortka privada" "$OUT/voz.log" || echo "No se usó. Es normal si esta vuelta no pasó por «fotos»."
} >>"$OUT/informe.txt"
# Lo que hizo el iPhone con los botones de las tarjetas: cuándo los tocaron y cuándo despertó a la app.
sim spawn log show --last 45m --style compact --predicate 'process IN {"SpringBoard", "chronod", "linkd", "liveactivitiesd", "runningboardd"} AND (eventMessage CONTAINS "gymtracker" OR eventMessage CONTAINS "LiveActivityUserInteraction")' 2>/dev/null |
  grep -iE "LiveActivity|intent|LinkConnection|stale|suspend|resum|assertion|background" | tail -4000 | cut -c1-300 >"$OUT/botones.log"
xcrun simctl shutdown "$PHONE"
# Lo que haya fallado por dentro.
cp ~/Library/Logs/DiagnosticReports/*Fortka* "$OUT/" 2>/dev/null
LOGS=~/Library/Logs/CoreSimulator/$PHONE
[ -d "$LOGS" ] && find "$LOGS" -name "*Fortka*" -exec cp {} "$OUT/" \; 2>/dev/null

# Más livianas, para que bajen rápido.
for f in "$OUT"/*.png; do
  [ -f "$f" ] && sips -s format jpeg -s formatOptions 80 --resampleHeight 1500 "$f" --out "${f%.png}.jpg" >/dev/null 2>&1 && rm "$f"
done
echo "fotos: $(find "$OUT" -name '*.jpg' | wc -l)"
