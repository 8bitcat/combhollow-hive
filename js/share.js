// «Bjud in en vän»: koden står i texten och länken är appens riktiga App Store-sida (flerspel8.dela), aldrig vår server
// eller en webbsida. Kompisen skriver in koden under Vänner. Ingen belöning ges för att någon installerar.
import { L } from './i18n.js';
import { APP_STORE_ID } from './config.js';

export async function shareInvite(code) {
  const msg = L(['Visit my bee hive in Combhollow Hive and send me a swarm bee! My hive code: {0}', 'Hälsa på i min bikupa i Combhollow Hive och skicka ett svärmbi! Min kupkod: {0}'], code);
  try { return (await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'Combhollow Hive' })) !== 'avbruten'; } catch { return false; }
}
