/* === COSE RISERVATE ===
   Axton risponde grazie a Gemini (Google), che nella versione gratuita può usare i testi che riceve.
   Regola: niente salute e niente messaggi personali. Qui si controlla PRIMA che il messaggio lasci il telefono. */

// Ogni gruppo: le parole da riconoscere (senza accenti) e cosa risponde l'app da sola
const PRIVATE_TOPICS = [
  {
    words: /\b(suicid\w*|farla finita|farmi (del )?male|ammazzar\w*|voglio morire|autolesion\w*)\b/,
    reply: 'Quello che mi hai scritto è importante e non voglio che resti in una chat. Chiama adesso una persona di cui ti fidi e dille come stai. Se senti di essere in pericolo chiama il 112. Questo messaggio non è uscito dal telefono.'
  },
  {
    words: /\b(incinta|gravidanza|allatt\w*)\b/,
    reply: 'In gravidanza, o se la cerchi, i retinoidi come il retinolo si evitano: per il resto chiedi al medico o alla dermatologa. Questo messaggio non è uscito dal telefono.'
  },
  {
    words: /\b(mestru\w*|assorbent\w* (interno|intern\w*|esterno)|ciclo in ritardo|mi (e|sono) (arrivat\w|venut\w) (il ciclo|le mie cose)|le mie cose|pillola|contraccett\w*)\b/,
    reply: 'Per questo c\'è la pagina "Ciclo mestruale" nella Routine: resta nella tua app e a me non viene detto niente. Questo messaggio non è uscito dal telefono.'
  },
  {
    words: /\b(fibromialg\w*|anemi\w*|talassemi\w*|malatti\w*|diagnos\w*|farmac\w*|medicin\w*|antidolorific\w*|antibiotic\w*|cortison\w*|terapi\w*|integrator\w*|ricett\w* medic\w*|ospedal\w*|psicolog\w*|psichiatr\w*|depress\w*|ansia|ansios\w*|attacc\w* di panico|analisi del sangue|referto|esami del sangue|mal di \w+|dolor\w*|febbre|nausea)\b/,
    reply: 'Le cose di salute è meglio non scriverle qui: per terapie, visite e appunti c\'è la scheda Salute, e per i dubbi c\'è il tuo medico. Questo messaggio non è uscito dal telefono.'
  },
  {
    words: /\b(password|codice fiscale|iban|carta di credito|numero di telefono|il mio numero|abito in|il mio indirizzo|sesso|sessual\w*|litigat\w*|tradit\w*|ti amo|mi manchi|segreto)\b/,
    reply: 'Questa è una cosa tua, meglio non scriverla qui. Se è per me, mandamela su WhatsApp che la leggo io davvero. Questo messaggio non è uscito dal telefono.'
  }
];
const PRIVATE_DATA = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\+?\d[\s.-]?){9,}|\b[a-z]{6}\d{2}[a-z]\d{2}[a-z]\d{3}[a-z]\b/i;   // email, telefoni, carte, codice fiscale

// La risposta da dare senza mandare niente fuori (null = il messaggio può partire)
function getPrivateReply(text) {
  const clean = plainText(text);
  const topic = PRIVATE_TOPICS.find(function (item) { return item.words.test(clean); });
  if (topic !== undefined) { return topic.reply; }
  return PRIVATE_DATA.test(text) ? PRIVATE_TOPICS[PRIVATE_TOPICS.length - 1].reply : null;
}

// Toglie dal riassunto i nomi scritti da lei che dicono troppo (cicli e prodotti)
function hidePrivateNames(text) {
  let result = text;
  cycles.forEach(function (cycle, index) {
    if (cycle.name) { result = result.split(cycle.name).join('ciclo di prodotti ' + (index + 1)); }
  });
  products.forEach(function (product) {
    if (product.name && getPrivateReply(product.name) !== null) { result = result.split(product.name).join(getType(product.type).name); }
  });
  return result;
}
