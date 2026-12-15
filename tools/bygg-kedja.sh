#!/usr/bin/env bash
# Bygget hemma i tur och ordning (körs av jobbsystemet: node jobb.mjs kor bygg:<nr> -- bash tools/bygg-kedja.sh [version])
# 1. fas «bygge» i konceptet  2. ios-linux/bygg.sh i WSL (Windows-steg, xtool, signering, uppladdning, VALID)
# 3. TestFlight: intern grupp + Carls inbjudan (app/tools/asc-testflight.mjs)  4. fas «testflight»
set -euo pipefail
cd "$(dirname "$0")/.."
V="${1:-1.0}"
python tools/fas.py "bygge" "Bygger $V hemma (xtool i WSL) och laddar upp till App Store Connect" > /dev/null || true
export MSYS_NO_PATHCONV=1
# WSL-bash tål inte CRLF («set: pipefail: invalid option name», 1.1 15 dec): skripten ska ha LF (.gitattributes),
# men arbetskopian kan få CRLF av Windows-verktyg. Rensa före bygget.
sed -i 's/\r$//' ios-linux/*.sh
wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/combhollow-hive/ios-linux/bygg.sh combhollow "$V"
node app/tools/asc-testflight.mjs --bundle io.eightbitcat.combhollowhive
python tools/fas.py "testflight" "Bygget $V ligger i TestFlight (intern grupp, Carl inbjuden)" > /dev/null || true
echo "BYGGKEDJAN KLAR"
