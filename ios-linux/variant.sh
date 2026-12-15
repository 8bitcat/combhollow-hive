# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Combhollow Hive har bara en variant.
#   . ios-linux/variant.sh [combhollow]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-combhollow}
case "$VARIANT" in
  combhollow) APPNAMN=Combhollow; BUNDLE=io.eightbitcat.combhollowhive; APPID=6847474246; NAMN="Combhollow Hive"; SCHEMA=combhollow ;;
  *) echo "okänd variant «$VARIANT» (combhollow)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
