#!/usr/bin/env bash
# Costruisce ProcioniGolosi.apk con i soli strumenti dell'SDK Android. Uso: tv/costruisci.sh [numero versione]
# La chiave di firma viene creata sul momento e non finisce nel repository (che è pubblico).
set -euo pipefail
cd "$(dirname "$0")"
N="${1:-1}"
SDK="${ANDROID_HOME:?ANDROID_HOME non impostata}"
BT="$(ls -d "$SDK"/build-tools/* | grep -E '/[0-9.]+$' | sort -V | tail -1)"
JAR="$(ls -d "$SDK"/platforms/android-*/ | grep -E 'android-[0-9.]+/$' | sort -V | tail -1)android.jar"
rm -rf out; mkdir -p out/classi out/dex
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$N" --version-name "1.$N" out/res.zip
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -classpath "$JAR" -d out/classi $(find src -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output out/dex $(find out/classi -name '*.class')
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/allineato.apk
P="$(head -c 24 /dev/urandom | base64 | tr -dc A-Za-z0-9)"
keytool -genkeypair -keystore out/firma.jks -storepass "$P" -keypass "$P" -alias procioni -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Procioni Golosi" 2>/dev/null
"$BT/apksigner" sign --ks out/firma.jks --ks-pass "pass:$P" --out out/ProcioniGolosi.apk out/allineato.apk
rm -f out/firma.jks
"$BT/apksigner" verify --verbose out/ProcioniGolosi.apk
"$BT/aapt2" dump badging out/ProcioniGolosi.apk | grep -E "^package|launchable|leanback"
