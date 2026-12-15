# Skriver privacy.html och support.html (en + sv). Körs om texterna ändras: python tools/sidor.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STYLE = """<style>
  body { margin: 0; background: #3a2414; color: #fbe7a1; font: 16px/1.55 system-ui, -apple-system, Segoe UI, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { color: #f2b134; font-size: 28px; margin: 0 0 4px; }
  h2 { color: #7fb069; font-size: 20px; margin: 32px 0 8px; }
  .small { color: #d9b77a; font-size: 14px; }
  hr { border: 0; border-top: 2px dashed #8a5a2b; margin: 40px 0; }
  a { color: #f2b134; } code { color: #fff8ec; }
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
PRIV = """<h1>Combhollow Hive – Privacy Policy</h1>
<p class="small">8bitcat Productions · Last updated 15 December 2026</p>

<p>Combhollow Hive is a cozy pixel-art city builder about a bee colony, for iPhone and iPad. We collect as little as the
game needs, we never sell data, we show no ads and we do not track you across other apps or websites. There are no
accounts and no chat.</p>

<h2>Your hive</h2>
<p>Your cells, bees, honey, purchases and settings are stored on your device only.</p>

<h2>Friends and swarm bees</h2>
<p>To let friends visit each other's hives, the app registers a random install ID with our own server
<code>combhollow.8bitcat.io</code> and receives a six-digit hive code. The server stores that ID and code, a nickname
picked from a list built into the game (you cannot type your own), your language and time zone, your year and hive
level, your streak, a short text describing which cells your hive has, which friend codes you have added and how many
swarm bees are waiting for you. Friends only see your nickname, year, hive level, streak and hive. You can erase
everything on the server at any time with <em>Settings → Reset my friend code</em>; it is also removed automatically
after a long period without use.</p>

<h2>Notifications</h2>
<p>If you allow notifications, the game schedules at most two reminders a day on your phone (for example when your
honey stores are full or today's double-nectar flower is blooming), never between 21:00 and 08:00. The app also sends
its push token to <code>combhollow.8bitcat.io</code> so that we can tell you when a friend sent you a swarm bee (at
most once a day) and remind you once after three and once after seven days without play. The token is deleted when you
turn reminders off in the settings, or when Apple reports that it is no longer valid.</p>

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
<p>The game is suitable for all ages. It contains no ads, no chat, no free-text input and no links to social media.</p>

<h2>Contact</h2>
<p>Questions or requests about your data: <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a>.</p>

<hr>
<h1>Combhollow Hive – Integritetspolicy</h1>
<p class="small">8bitcat Productions · Senast uppdaterad 15 december 2026</p>
<p>Combhollow Hive är ett mysigt stadsbyggarspel i pixelgrafik om en bikoloni, för iPhone och iPad. Vi samlar in så
lite som spelet behöver, säljer aldrig uppgifter, visar ingen reklam och spårar dig inte i andra appar eller på webben.
Det finns inga konton och ingen chatt.</p>
<h2>Din kupa</h2>
<p>Celler, bin, honung, köp och inställningar sparas bara på din enhet.</p>
<h2>Vänner och svärmbin</h2>
<p>För att vänner ska kunna se varandras kupor registrerar appen ett slumpat installations-id hos vår egen server
<code>combhollow.8bitcat.io</code> och får en sexsiffrig kupkod. Servern sparar id:t och koden, ett smeknamn ur spelets
egen lista (du kan inte skriva ett eget), språk och tidszon, år och kupans nivå, din svit, en kort text om vilka celler
kupan har, vilka koder du lagt till och hur många svärmbin som väntar på dig. Vänner ser bara smeknamn, år, nivå, svit
och kupa. Du kan radera allt på servern när du vill med <em>Inställningar → Nollställ min vänkod</em>; det tas också
bort efter lång tid utan användning.</p>
<h2>Notiser</h2>
<p>Om du tillåter notiser lägger spelet högst två påminnelser om dagen på din telefon (till exempel när förrådet är
fullt eller dagens blomma ger dubbel nektar), aldrig mellan 21 och 08. Appen skickar också sin pushkod till
<code>combhollow.8bitcat.io</code> så att vi kan berätta när en vän skickat ett svärmbi (högst en gång om dagen) och
påminna dig en gång efter tre och en gång efter sju dagar utan spel. Pushkoden tas bort när du stänger av påminnelser.</p>
<h2>Statistik</h2>
<p>Appen skickar anonym statistik (ett slumpat id, vilka dagar appen används och vilka steg i spelet som nås, samt
version, plattform och språk) till vår egen server <code>stats.8bitcat.io</code>. Inget kopplas till dig, inga
IP-adresser sparas och inget delas med någon.</p>
<h2>Köp</h2>
<p>Köp i appen sköts av Apple. Vi ser aldrig dina betaluppgifter.</p>
<h2>Ålder</h2>
<p>Spelet passar alla åldrar. Det har ingen reklam, ingen chatt, ingen fritext och inga länkar till sociala medier.</p>
<h2>Kontakt</h2>
<p>Frågor om dina uppgifter: <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a>.</p>"""
SUP = """<h1>Combhollow Hive – Support</h1>
<p class="small">8bitcat Productions</p>
<p>Stuck, or did something go wrong? Write to <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a> and we will
help. Please include your iPhone or iPad model and the game version (shown at the bottom of the settings).</p>

<h2>How do I play?</h2>
<p>Tap an empty dashed hex, or the <em>Build</em> tab, to build a cell with wax. Wax workshops turn honey into wax,
nurseries raise new bees, stores hold honey and pollen. Open the <em>Meadow</em> tab and put bees on the flowers that
are blooming with + and −, or tap <em>Send all</em>. The bees fly home with honey by themselves.</p>

<h2>The winter</h2>
<p>A year has spring, summer and autumn. In autumn the <em>Winter</em> button appears. With enough honey the colony
gets through, the queen learns something new and a new meadow opens. Without it, you start a smaller spring and try
again. Build more honey stores if the red mark on the winter bar shows that your stores are too small.</p>

<h2>I want to see the guide again</h2>
<p>Open the settings and tap <em>Show the guide</em>.</p>

<h2>My purchase is missing</h2>
<p>Open the shop or the settings and tap <em>Restore purchases</em>. Purchases follow your Apple account.</p>

<h2>How do friends work?</h2>
<p>Open Friends, share your six-digit hive code, or enter a friend's code. You see each other's hives and can send one
swarm bee a day. No account is needed. <em>Reset my friend code</em> in the settings removes you from the server.</p>

<h2>Notifications</h2>
<p>Turn reminders on or off in the settings of the game.</p>

<p><a href="privacy.html">Privacy policy</a></p>
<hr>
<h2>På svenska</h2>
<p>Har du kört fast eller har något gått fel? Skriv till <a href="mailto:hello@8bitcat.io">hello@8bitcat.io</a> så
hjälper vi dig. Guiden visas igen med <em>Visa guiden</em> i inställningarna. Saknas ett köp: öppna butiken eller
inställningarna och tryck <em>Återställ köp</em>.</p>"""
open(os.path.join(ROOT, 'privacy.html'), 'w', encoding='utf-8', newline='\n').write(page('Combhollow Hive – Privacy Policy', PRIV))
open(os.path.join(ROOT, 'support.html'), 'w', encoding='utf-8', newline='\n').write(page('Combhollow Hive – Support', SUP))
print('ok')
