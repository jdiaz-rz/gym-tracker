#!/bin/bash
# Prueba Fortka en un iPhone simulado y deja las fotos. Corre en un Mac (`.github/workflows/iphone.yml`); solo datos inventados.
# run.sh <modelo> <idioma> <region> <light|dark> <carpeta de las fotos> [pruebas: todas o el nombre de una]
# Antes: APP (la app armada), DATOS (lo que deja `data.test.ts`) y WORK (una carpeta para lo temporal).
set -uo pipefail
MODEL=$1 LANGUAGE_=$2 REGION=$3 LOOK=$4 OUT=$5 ONLY=${6:-todas}
ID_APP=com.jdiazrz.gymtracker
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT" "$WORK"
OUT=$(cd "$OUT" && pwd)

RUNTIME=$(xcrun simctl list runtimes -j | jq -r '[.runtimes[] | select(.platform == "iOS" and .isAvailable)] | sort_by(.version | split(".") | map(tonumber)) | last.identifier')
PHONE=$(xcrun simctl create "Fortka $MODEL" "$MODEL" "$RUNTIME") || exit 1
echo "$MODEL, $RUNTIME, $LANGUAGE_, $LOOK" | tee "$OUT/informe.txt"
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
# Corre por el parque a 4 m/s mientras dura la prueba.
if ! sim location start --speed=4 --interval=1 $(cat "$DATOS/camino.txt"); then
  echo "el GPS simulado no arrancó" | tee -a "$OUT/informe.txt"
  xcrun simctl help location 2>&1 | tee -a "$OUT/informe.txt"
fi

[ -d "$WORK/Pruebas.xcodeproj" ] || ruby "$HERE/project.rb" "$WORK" || exit 1
CHOSEN=()
[ "$ONLY" = todas ] || CHOSEN=(-only-testing:"Pruebas/Recorrido/$ONLY")
TEST_RUNNER_FOTOS=$OUT TEST_RUNNER_DATOS=$DATOS xcodebuild test \
  -project "$WORK/Pruebas.xcodeproj" -scheme Pruebas -destination "id=$PHONE" -derivedDataPath "$WORK/pruebas" \
  -parallel-testing-enabled NO ${CHOSEN[@]+"${CHOSEN[@]}"} >"$OUT/xcodebuild.log" 2>&1
echo "xcodebuild terminó con $?" | tee -a "$OUT/informe.txt"
grep -E "error:|Test Case.*(passed|failed)" "$OUT/xcodebuild.log" | sort -u | head -40 | tee -a "$OUT/informe.txt"

# Las fotos del cuerpo tienen que quedar en una carpeta que iCloud no copie.
HOME_APP=$(sim get_app_container "$ID_APP" data)
{
  echo "--- archivos de la app"
  (cd "$HOME_APP/Documents" && find . -type f | head -40)
  echo "--- marca de «no copiar» en la carpeta de las fotos"
  xattr -l "$HOME_APP/Documents/SQLite/private" 2>&1 | head -5
} >>"$OUT/informe.txt"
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
