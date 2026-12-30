#!/usr/bin/env bash
# Monta o APK de teste. Uso: android/montar.sh <versão> <chave.jks> <senha> <saida.apk>
# Ferramentas (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
set -euo pipefail
cd "$(dirname "$0")/.."
V=$1; CHAVE=$2; SENHA=$3; SAIDA=$4; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
mkdir -p "$T/assets" "$T/classes"
cp -r dados.js motor.js jogo.js estilo.css arte android/fontes "$T/assets/"
sed 's#<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>#<link rel="stylesheet" href="fontes/fontes.css">#' index.html > "$T/assets/index.html"
! grep -q 'https://' "$T/assets/index.html"
aapt2 compile --dir android/res -o "$T/res.zip"
aapt2 link -I "$SDK" --manifest android/AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 --version-code "$V" --version-name "5.1.$V" -A "$T/assets" -o "$T/a.apk" "$T/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$SDK" -d "$T/classes" android/src/com/irontower/prototipo/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/classes"
(cd "$T" && zip -q a.apk classes.dex)
zipalign -f 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$CHAVE" --ks-pass "pass:$SENHA" --out "$SAIDA" "$T/b.apk"
apksigner verify --verbose "$SAIDA" | head -4
