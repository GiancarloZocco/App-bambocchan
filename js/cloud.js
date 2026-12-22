import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, arrayUnion, arrayRemove }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getMessaging, getToken, isSupported }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js";

/* === CONFIGURAZIONE === */
const firebaseConfig = {
  apiKey: "AIzaSyCLCZ3-DeYAZ9y607XCXw3_8XcEUCbRxzw",
  authDomain: "bambocchan-app.firebaseapp.com",
  projectId: "bambocchan-app",
  storageBucket: "bambocchan-app.firebasestorage.app",
  messagingSenderId: "644308386286",
  appId: "1:644308386286:web:255a25b937622086090eff"
};
// Chiave pubblica per le notifiche (Cloud Messaging → Configurazione web push)
const VAPID_KEY = "BBOTMqNtQ6Vj-Oq5PUHz1_NkKuzZNI-ov52k1RsK5H7-1_hHYUNSXbiadoPJdmu5YgiBFU928KxOvG7PJsJh0Yg";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* === ELEMENTI DELLA PAGINA === */
const accountText = document.querySelector('#account-text');
const accountButton = document.querySelector('#account-button');
const authDialog = document.querySelector('#auth-dialog');
const authForm = document.querySelector('#auth-form');
const authEmail = document.querySelector('#auth-email');
const authPassword = document.querySelector('#auth-password');
const authMessage = document.querySelector('#auth-message');

let currentUser = null;

// La chat dell'assistente chiede qui il "biglietto" dell'utente collegato (serve al Worker per sapere chi è)
window.appBridge.getIdToken = function () {
  return currentUser === null ? Promise.resolve(null) : currentUser.getIdToken();
};
let lastSentAt = 0;       // ultimo promemoria già mandato dal server
let syncTimer = null;

/* === ACCESSO === */
function translateError(error) {
  const code = error.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Email o password sbagliate.';
  }
  if (code.includes('email-already-in-use')) { return 'Esiste già un account con questa email: premi Accedi.'; }
  if (code.includes('weak-password')) { return 'La password è troppo corta (almeno 6 caratteri).'; }
  if (code.includes('invalid-email')) { return 'L\'email non è scritta bene.'; }
  if (code.includes('too-many-requests')) { return 'Troppi tentativi: riprova tra qualche minuto.'; }
  if (code.includes('network')) { return 'Manca la connessione internet.'; }
  return 'Qualcosa è andato storto (' + code + ').';
}

function handleLogin(event) {
  event.preventDefault();
  authMessage.textContent = 'Un attimo...';
  signInWithEmailAndPassword(auth, authEmail.value.trim(), authPassword.value)
    .then(function () { authDialog.close(); })
    .catch(function (error) { authMessage.textContent = translateError(error); });
}

function handleSignup() {
  if (!authForm.reportValidity()) { return; }
  authMessage.textContent = 'Un attimo...';
  createUserWithEmailAndPassword(auth, authEmail.value.trim(), authPassword.value)
    .then(function () { authDialog.close(); })
    .catch(function (error) { authMessage.textContent = translateError(error); });
}

function handleAccountButton() {
  if (currentUser !== null) {
    const token = localStorage.getItem('care2-token');
    const cleaned = token ? setDoc(userDoc(), { tokens: arrayRemove(token) }, { merge: true }).catch(function () {}) : Promise.resolve();
    // aspetto al massimo 2 secondi (senza rete non deve bloccarsi), poi esco
    Promise.race([cleaned, new Promise(function (resolve) { setTimeout(resolve, 2000); })]).then(function () {
      localStorage.removeItem('care2-token');
      signOut(auth);
    });
    return;
  }
  authMessage.textContent = '';
  authDialog.showModal();
}

authForm.addEventListener('submit', handleLogin);
document.querySelector('#auth-signup').addEventListener('click', handleSignup);
document.querySelector('#auth-cancel').addEventListener('click', function () { authDialog.close(); });
accountButton.addEventListener('click', handleAccountButton);

function showAccountState() {
  if (currentUser === null) {
    accountText.textContent = 'Non hai ancora fatto l\'accesso.';
    accountButton.textContent = 'Accedi o crea account';
  } else {
    accountText.textContent = 'Collegata come ' + currentUser.email + '. I dati si sincronizzano da soli.';
    accountButton.textContent = 'Esci';
  }
}

/* === SINCRONIZZAZIONE === */
function userDoc() {
  return doc(db, 'users', currentUser.uid);
}

// Scrive nel cloud i dati e i promemoria dei prossimi giorni
function pushToCloud() {
  if (currentUser === null) { return Promise.resolve(); }

  const data = window.appBridge.getData();
  const reminders = window.appBridge.buildReminders().filter(function (item) { return item.at > lastSentAt; });
  const updatedAt = Number(localStorage.getItem('care2-updated')) || Date.now();

  return setDoc(userDoc(), {
    products: data.products,
    profile: data.profile,
    log: data.log,
    health: data.health,
    cycles: data.cycles,
    reminders: reminders,
    nextAt: reminders.length > 0 ? reminders[0].at : 9000000000000000,
    updatedAt: updatedAt
  }, { merge: true });
}

// Prende i dati dal cloud: se sono più recenti di quelli del dispositivo li usa
function pullFromCloud() {
  if (currentUser === null) { return Promise.resolve(); }

  return getDoc(userDoc()).then(function (snapshot) {
    const localUpdated = Number(localStorage.getItem('care2-updated')) || 0;
    // Il cloud vince se è più recente, oppure se questo telefono è ancora vuoto.
    // Un telefono che ha già dei dati più recenti non viene MAI sostituito
    const phoneIsEmpty = window.appBridge.isEmpty();

    if (snapshot.exists()) {
      const cloud = snapshot.data();
      lastSentAt = cloud.lastSentAt || 0;

      const cloudHasData = (cloud.products || []).length > 0 || cloud.health !== undefined;
      if ((phoneIsEmpty && cloudHasData) || (cloud.updatedAt || 0) > localUpdated) {
        window.appBridge.setData(cloud);
        localStorage.setItem('care2-updated', String(cloud.updatedAt || Date.now()));
      }
    }
    // Una volta sola: copia di sicurezza nel cloud dei dati com'erano, prima di riscriverli
    if (snapshot.exists() && localStorage.getItem('care2-cloud-copy') === null) {
      const old = snapshot.data();
      const copy = { savedAt: Date.now() };
      ['products', 'profile', 'log', 'health', 'cycles'].forEach(function (name) {
        if (old[name] !== undefined) { copy[name] = old[name]; }
      });
      return setDoc(userDoc(), { safetyCopy: JSON.stringify(copy) }, { merge: true }).then(function () {
        localStorage.setItem('care2-cloud-copy', '1');
      }).catch(function () {}).then(pushToCloud);
    }
    return pushToCloud();
  });
}

// Dopo ogni modifica aspetto 1,5 secondi e poi sincronizzo (così non scrivo a ogni tocco)
function scheduleSync() {
  if (currentUser === null) { return; }
  clearTimeout(syncTimer);
  syncTimer = setTimeout(function () { pushToCloud().catch(function () {}); }, 1500);
}

window.addEventListener('app-saved', scheduleSync);
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') { pullFromCloud().catch(function () {}); }
});

/* === NOTIFICHE AD APP CHIUSA === */
// Registra questo dispositivo: il server di notifiche userà il suo "token" per scrivergli
function registerPush() {
  if (currentUser === null || VAPID_KEY === '' || !('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  isSupported().then(function (supported) {
    if (!supported) { return; }

    return navigator.serviceWorker.ready.then(function (registration) {
      return getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
    }).then(function (token) {
      if (token) {
        localStorage.setItem('care2-token', token);
        return setDoc(userDoc(), { tokens: arrayUnion(token) }, { merge: true });
      }
    });
  }).catch(function () {});
}

window.addEventListener('notify-granted', registerPush);

/* === CAMBIO DI STATO (accesso / uscita) === */
onAuthStateChanged(auth, function (user) {
  currentUser = user;
  showAccountState();

  if (user !== null) {
    pullFromCloud().then(registerPush).catch(function () {});
  }
});
