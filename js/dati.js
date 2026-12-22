/* === DATI: TIPI DI PRODOTTO (il "cervello" dell'app) === */
// Per ogni tipo: quando si usa (when), ogni quanto (freq), quante volte a settimana (perWeek),
// i giorni preferiti (preferred: 0 = lunedì ... 6 = domenica), con quali bisogni aumentano
// le volte (boost) e quali tipi NON vanno nello stesso giorno (avoid).
// fixedDays = prodotti che si usano sempre 1 volta a settimana: il giorno lo scegli tu.
const productTypes = [
  { id: 'struccante', name: 'Struccante', icon: 'clean_hands', color: 'gold', freq: 'daily', when: 'evening', avoid: [] },
  { id: 'detergente', name: 'Detergente viso', icon: 'clean_hands', color: 'pink', freq: 'daily', when: 'both', avoid: [] },
  { id: 'tonico', name: 'Tonico', icon: 'water_drop', color: 'gold', freq: 'daily', when: 'both', avoid: [] },
  { id: 'siero-vitc', name: 'Siero vitamina C', icon: 'science', color: 'pink', freq: 'daily', when: 'morning', avoid: [] },
  { id: 'siero-niacinamide', name: 'Siero niacinamide', icon: 'science', color: 'gold', freq: 'daily', when: 'morning', avoid: [] },
  { id: 'siero-idratante', name: 'Siero idratante (acido ialuronico)', icon: 'water_drop', color: 'pink', freq: 'daily', when: 'both', avoid: [] },
  { id: 'crema-giorno', name: 'Crema idratante giorno', icon: 'light_mode', color: 'gold', freq: 'daily', when: 'morning', avoid: [] },
  { id: 'spf', name: 'Protezione solare (SPF)', icon: 'sunny', color: 'pink', freq: 'daily', when: 'morning', avoid: [] },
  { id: 'contorno-occhi', name: 'Contorno occhi', icon: 'visibility', color: 'gold', freq: 'daily', when: 'both', avoid: [] },
  { id: 'crema-notte', name: 'Crema notte', icon: 'bedtime', color: 'pink', freq: 'daily', when: 'evening', avoid: [] },
  { id: 'balsamo-labbra', name: 'Balsamo labbra', icon: 'spa', color: 'gold', freq: 'daily', when: 'evening', avoid: [] },
  { id: 'azelaico', name: 'Acido azelaico', icon: 'science', color: 'pink', freq: 'daily', when: 'evening', avoid: [] },
  { id: 'benzoile', name: 'Benzoile perossido', icon: 'healing', color: 'gold', freq: 'daily', when: 'morning', avoid: ['esfoliante'] },
  { id: 'retinolo', name: 'Retinolo', icon: 'auto_fix_high', color: 'pink', freq: 'weekly', when: 'evening',
    perWeek: 2, preferred: [1, 4],
    boost: { needs: ['macchie', 'antieta'], perWeek: 3, preferred: [0, 2, 4] },
    avoid: ['acidi', 'esfoliante', 'maschera-argilla'] },
  { id: 'acidi', name: 'Acido esfoliante (AHA/BHA)', icon: 'experiment', color: 'gold', freq: 'weekly', when: 'evening',
    perWeek: 1, preferred: [3],
    boost: { needs: ['acne', 'macchie'], perWeek: 2, preferred: [3, 6] },
    avoid: ['retinolo', 'esfoliante', 'maschera-argilla'] },
  { id: 'esfoliante', name: 'Esfoliante / scrub viso', icon: 'cleaning_services', color: 'pink', freq: 'weekly', when: 'evening',
    perWeek: 1, preferred: [2],
    boost: { needs: ['grassa', 'acne'], perWeek: 2, preferred: [2, 5] },
    avoid: ['retinolo', 'acidi', 'maschera-argilla'] },
  { id: 'maschera-argilla', name: 'Maschera purificante (argilla)', icon: 'texture', color: 'gold', freq: 'weekly', when: 'evening',
    perWeek: 1, preferred: [6],
    boost: { needs: ['grassa'], perWeek: 2, preferred: [6, 3] },
    avoid: ['retinolo', 'acidi', 'esfoliante'] },
  { id: 'maschera-idratante', name: 'Maschera idratante', icon: 'face', color: 'pink', freq: 'weekly', when: 'evening',
    perWeek: 1, preferred: [0],
    boost: { needs: ['secca'], perWeek: 2, preferred: [0, 3] },
    avoid: [] },
  { id: 'scrub-capelli', name: 'Scrub capelli', icon: 'air', color: 'gold', freq: 'weekly', when: 'evening', fixedDays: [3], avoid: [] },
  { id: 'pennelli', name: 'Cambio pennelli', icon: 'brush', color: 'pink', freq: 'weekly', when: 'evening', fixedDays: [5], avoid: [] },
  { id: 'asciugamano', name: 'Cambio asciugamano', icon: 'dry_cleaning', color: 'gold', freq: 'weekly', when: 'evening', fixedDays: [6], avoid: [] },
  { id: 'al-bisogno', name: 'Al bisogno (quando capita)', icon: 'healing', color: 'pink', freq: 'asNeeded', when: 'asNeeded', avoid: [] }
];

// I bisogni che si possono scegliere nel profilo
const needsOptions = [
  { id: 'secca', label: 'Pelle secca' },
  { id: 'grassa', label: 'Pelle grassa' },
  { id: 'acne', label: 'Acne / imperfezioni' },
  { id: 'macchie', label: 'Macchie' },
  { id: 'antieta', label: 'Anti-età' }
];

// Giorni usati quando scegli tu quante volte a settimana (1, 2 o 3)
const genericPatterns = { 1: [2], 2: [1, 4], 3: [0, 2, 4] };

// Orari di partenza per i promemoria
const DEFAULT_TIMES = { morning: '08:15', evening: '21:30' };

// Nomi per le date. weekdayNames parte da domenica (come getDay), gli altri da lunedì
const weekdayNames = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const longDayNames = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
const shortDayNames = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const monthNames = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
