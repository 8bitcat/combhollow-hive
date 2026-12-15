# Skriver privacy.html och support.html (en + sv). Körs om texterna ändras: python tools/sidor.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE = """<style>
  body { margin: 0; background: #0f1416; color: #d9e3c9; font: 16px/1.55 system-ui, -apple-system, Segoe UI, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { color: #c8b45a; font-size: 28px; margin: 0 0 4px; }
  h2 { color: #d6544a; font-size: 20px; margin: 32px 0 8px; }
  .small { color: #8a9a88; font-size: 14px; }
  hr { border: 0; border-top: 2px dashed #3d4f4a; margin: 40px 0; }
  a { color: #c8b45a; } code { color: #f0de8c; }
</style>"""
def page(title, body):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
{STYLE}
</head>
<body>
<main>
{body}
</main>
</body>
</html>
"""
PRIV = """<h1>Combhollow Hive Motel: Night Desk – Privacy Policy</h1>
<p class="small">8bitcat Productions · Last updated 14 December 2026</p>

<p>Combhollow Hive Motel: Night Desk is a pixel horror puzzle game for iPhone and iPad. We collect as little as the game
needs, we never sell data, we show no ads and we do not track you across other apps or websites. There are no accounts
and no chat.</p>

<h2>Your progress</h2>
<p>Survived nights, stars, wages, equipment, endings and your settings are stored on your device only.</p>

<h2>Friends and the daily guest</h2>
<p>To let friends compare results, the app registers a random install ID with our own server
<code>combhollow.8bitcat.io</code> and receives a six-digit friend code. The server stores that ID and code, a nickname
picked from a list built into the game (you cannot type your own), your language and time zone, the night you have
reached and your streak, your result tonight (stars and mistakes) and which friend codes you have added. Friends only
ever see your nickname, night, streak and tonight's result. You can erase everything on the server at any time with
<em>Settings → Reset my friend code</em>; it is also removed automatically after a long period without use.</p>

<h2>Notifications</h2>
<p>If you allow notifications, the game schedules at most one reminder a day on your phone (for example when a new
daily guest is waiting), never at night. The app also sends its push token to <code>combhollow.8bitcat.io</code> so
that we can tell you when a friend survived tonight (at most once a day) and remind you once after three and once after
seven days without play. The token is deleted when you turn reminders off in the settings, or when Apple reports that
it is no longer valid.</p>

<h2>Usage statistics</h2>
<p>The app sends anonymous usage statistics (a random ID, which days the app is used and which steps in the game are
reached, plus the game version, platform and language) to our own server <code>stats.8bitcat.io</code> to improve the
game. Nothing is linked to you, no IP addresses are stored and nothing is shared with anyone.</p>

<h2>Purchases</h2>
<p>In-app purchases are handled by Apple. We never see your payment details.</p>

<h2>Updates</h2>
<p>The app checks <code>8bitcat.github.io</code> for a newer version of the game content and downloads it in the
background. No personal data is sent.</p>

<h2>Age</h2>
<p>The game has a mild horror theme (darkness, knocking, strange guests) and is meant for teens and adults. It contains
no ads, no chat, no free-text input and no links to social media.</p>

<h2>Contact</h2>
<p>Questions or requests about your data: <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a>.</p>

<hr>
<h1>Combhollow Hive Motel: Night Desk – Integritetspolicy</h1>
<p class="small">8bitcat Productions · Senast uppdaterad 14 december 2026</p>
<p>Combhollow Hive Motel: Night Desk är ett skräckspel i pixelstil för iPhone och iPad. Vi samlar in så lite som spelet
behöver, säljer aldrig uppgifter, visar ingen reklam och spårar dig inte i andra appar eller på webben. Det finns inga
konton och ingen chatt.</p>
<h2>Dina framsteg</h2>
<p>Klarade nätter, stjärnor, lön, utrustning, slut och inställningar sparas bara på din enhet.</p>
<h2>Vänner och dagens gäst</h2>
<p>För att vänner ska kunna jämföra resultat registrerar appen ett slumpat installations-id hos vår egen server
<code>combhollow.8bitcat.io</code> och får en sexsiffrig kompiskod. Servern sparar id:t och koden, ett smeknamn ur spelets
egen lista (du kan inte skriva ett eget), språk och tidszon, vilken natt du kommit till och din svit, ditt resultat i
natt (stjärnor och fel) och vilka kompiskoder du lagt till. Vänner ser bara smeknamn, natt, svit och nattens resultat.
Du kan radera allt på servern när du vill med <em>Inställningar → Nollställ min vänkod</em>; det tas också bort efter
lång tid utan användning.</p>
<h2>Notiser</h2>
<p>Om du tillåter notiser lägger spelet högst en påminnelse om dagen på din telefon (till exempel när en ny gäst
väntar), aldrig på natten. Appen skickar också sin pushkod till <code>combhollow.8bitcat.io</code> så att vi kan berätta
när en vän klarat natten (högst en gång om dagen) och påminna dig en gång efter tre och en gång efter sju dagar utan
spel. Pushkoden tas bort när du stänger av påminnelser i inställningarna.</p>
<h2>Statistik</h2>
<p>Appen skickar anonym statistik (ett slumpat id, vilka dagar appen används och vilka steg i spelet som nås, samt
version, plattform och språk) till vår egen server <code>stats.8bitcat.io</code>. Inget kopplas till dig, inga
IP-adresser sparas och inget delas med någon.</p>
<h2>Köp</h2>
<p>Köp i appen sköts av Apple. Vi ser aldrig dina betaluppgifter.</p>
<h2>Ålder</h2>
<p>Spelet har ett milt skräcktema (mörker, knackningar, märkliga gäster) och är gjort för tonåringar och vuxna. Det har
ingen reklam, ingen chatt, ingen fritext och inga länkar till sociala medier.</p>
<h2>Kontakt</h2>
<p>Frågor om dina uppgifter: <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a>.</p>"""
SUP = """<h1>Combhollow Hive Motel: Night Desk – Support</h1>
<p class="small">8bitcat Productions</p>
<p>Stuck on a night, or did something go wrong? Write to <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a> and we
will help. Please include your iPhone or iPad model and the game version (shown at the bottom of the settings).</p>

<h2>How do I play a night?</h2>
<p>A guest rings the bell. Check the three tabs below the scene: <em>ID</em> (name, photo, dates, signature),
<em>Bookings</em> (tonight's ledger) and <em>Rules</em> (a new rule every night). Anyone who breaks a rule is not
human: tap <em>No Vacancy</em>. A real guest gets <em>Give Key</em>. Survive until 06:00.</p>

<h2>The lamp runs out</h2>
<p>The lamp lights the wall behind the guest and drains the light meter at the top. Use it briefly, only when a rule
needs it (shadows, reflections). Wages buy a stronger lamp and a coffee machine under <em>Equipment for your wages</em>.</p>

<h2>Something is knocking</h2>
<p>If you give a key to the wrong guest, doors start knocking in the hallway. Watch which doors light up and tap them
in the same order.</p>

<h2>I want to see the guide again</h2>
<p>Open the settings and tap <em>Show the guide</em>.</p>

<h2>My purchase is missing</h2>
<p>Open the shop or the settings and tap <em>Restore purchases</em>. Purchases follow your Apple account.</p>

<h2>How do friends work?</h2>
<p>Open Friends, share your six-digit code, or enter a friend's code. You will see each other's result tonight. No
account is needed. <em>Reset my friend code</em> in the settings removes you from the server.</p>

<h2>Notifications</h2>
<p>Turn reminders on or off in the settings of the game.</p>

<p><a href="privacy.html">Privacy policy</a></p>
<hr>
<h2>På svenska</h2>
<p>Har du kört fast eller har något gått fel? Skriv till <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a> så
hjälper vi dig. Guiden visas igen med <em>Visa guiden</em> i inställningarna. Saknas ett köp: öppna butiken eller
inställningarna och tryck <em>Återställ köp</em>.</p>"""
open(os.path.join(ROOT, 'privacy.html'), 'w', encoding='utf-8', newline='\n').write(page('Combhollow Hive Motel: Night Desk – Privacy Policy', PRIV))
open(os.path.join(ROOT, 'support.html'), 'w', encoding='utf-8', newline='\n').write(page('Combhollow Hive Motel: Night Desk – Support', SUP))
print('ok')
