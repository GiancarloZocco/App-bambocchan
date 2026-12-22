/* === PROFILO === */
// Crea le caselle dei bisogni nella finestra del profilo
function fillNeedsList() {
  needsOptions.forEach(function (need) {
    const label = document.createElement('label');
    label.className = 'need-option';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = need.id;

    const text = document.createElement('span');
    text.textContent = need.label;

    label.appendChild(checkbox);
    label.appendChild(text);
    needsList.appendChild(label);
  });
}

/* === TEMI E AVATAR === */
const themes = [
  { id: 'rosa', name: 'Rosa', color: '#d4808c', meta: '#d4808c' },
  { id: 'gotico', name: 'Gotico', color: '#b3234f', meta: '#15101a' },
  { id: 'lavanda', name: 'Lavanda', color: '#8d73c9', meta: '#8d73c9' },
  { id: 'menta', name: 'Menta', color: '#4f9d7f', meta: '#4f9d7f' }
];
// Avatar disponibili. "gattino" è un disegno (SVG): gattino nero con gli occhi gialli
const catSvg = '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">' +
  '<circle cx="32" cy="32" r="32" fill="#6b5a7d"/>' +
  '<path d="M13 30 L15 8 L28 18 Z M51 30 L49 8 L36 18 Z" fill="#14111a"/>' +
  '<path d="M16 15 L17 11 L23 16 Z M48 15 L47 11 L41 16 Z" fill="#d9899b"/>' +
  '<ellipse cx="32" cy="38" rx="21" ry="19" fill="#14111a"/>' +
  '<ellipse cx="23.5" cy="35" rx="5" ry="5.5" fill="#f4c430"/>' +
  '<ellipse cx="40.5" cy="35" rx="5" ry="5.5" fill="#f4c430"/>' +
  '<ellipse cx="23.5" cy="35" rx="1.5" ry="4.5" fill="#14111a"/>' +
  '<ellipse cx="40.5" cy="35" rx="1.5" ry="4.5" fill="#14111a"/>' +
  '<circle cx="25" cy="33" r="1.1" fill="#ffffff"/><circle cx="42" cy="33" r="1.1" fill="#ffffff"/>' +
  '<path d="M29.5 43 L34.5 43 L32 46 Z" fill="#d9899b"/>' +
  '<path d="M32 46 Q29 50 26 48 M32 46 Q35 50 38 48" stroke="#a89bb5" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
  '<path d="M18 44 L8 42 M18 47 L9 50 M46 44 L56 42 M46 47 L55 50" stroke="#a89bb5" stroke-width="1" stroke-linecap="round"/>' +
  '</svg>';
const avatars = ['gattino', '🌸', '🦋', '🐰', '🌙', '🍓', '✨', '🖤'];

// Scelte fatte nella finestra, ancora da salvare
let draftTheme = 'rosa';
let draftAvatar = '';
let draftPhoto = '';
let draftNana = 'vera';

// Quale Nana mostrare nella sua pagina: realistica, se non ha scelto
function getNanaStyle() {
  return profile.nanaStyle === 'cartone' ? 'cartone' : 'vera';
}

function renderNanaChoices() {
  document.querySelectorAll('#nana-styles button').forEach(function (button) {
    button.classList.toggle('is-selected', button.dataset.nana === draftNana);
    button.setAttribute('aria-pressed', button.dataset.nana === draftNana);
  });
}

// Il saluto resta sempre lo stesso
function updateGreeting() {
  greeting.textContent = 'salve, cucciola!';
}

// Applica un tema: basta cambiare l'attributo data-theme, ci pensa il CSS
function applyTheme(themeId) {
  const theme = themes.find(function (item) { return item.id === themeId; }) || themes[0];
  document.documentElement.dataset.theme = theme.id;
  if (themeColorMeta !== null) {
    themeColorMeta.setAttribute('content', theme.meta);
  }
}

// Disegna dentro un elemento la foto, l'emoji o l'icona di default
function fillAvatar(element, avatar, photo) {
  element.innerHTML = '';

  if (photo !== '') {
    const image = document.createElement('img');
    image.src = photo;
    image.alt = '';
    element.appendChild(image);
  } else if (avatar === 'gattino') {
    element.innerHTML = catSvg;
  } else if (avatar !== '') {
    element.textContent = avatar;
  } else {
    element.innerHTML = iconSvg('person');
  }
}

function renderAvatar() {
  fillAvatar(profileButton, profile.avatar, profile.photo);
}

function renderAvatarChoices() {
  avatarList.innerHTML = '';

  avatars.forEach(function (emoji) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'avatar-option';
    button.dataset.avatar = emoji;
    fillAvatar(button, emoji, '');
    button.classList.toggle('is-selected', draftPhoto === '' && draftAvatar === emoji);
    avatarList.appendChild(button);
  });

  if (draftPhoto !== '') {
    const photoOption = document.createElement('button');
    photoOption.type = 'button';
    photoOption.className = 'avatar-option is-selected';
    fillAvatar(photoOption, '', draftPhoto);
    avatarList.appendChild(photoOption);
  }
}

function renderThemeChoices() {
  themeList.innerHTML = '';

  themes.forEach(function (theme) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-option';
    button.dataset.theme = theme.id;
    button.classList.toggle('is-selected', draftTheme === theme.id);

    const swatch = document.createElement('span');
    swatch.className = 'theme-option__swatch';
    swatch.style.background = theme.color;

    button.appendChild(swatch);
    button.appendChild(document.createTextNode(theme.name));
    themeList.appendChild(button);
  });
}

function handleAvatarClick(event) {
  const button = event.target.closest('.avatar-option');
  if (button === null || button.dataset.avatar === undefined) { return; }
  draftAvatar = button.dataset.avatar;
  draftPhoto = '';
  renderAvatarChoices();
}

function handleThemeClick(event) {
  const button = event.target.closest('.theme-option');
  if (button === null) { return; }
  draftTheme = button.dataset.theme;
  applyTheme(draftTheme); // anteprima subito: se annulli torna quello di prima
  renderThemeChoices();
}

// Foto: la ritaglio quadrata e la rimpicciolisco, così pesa poco nella memoria del telefono
function handlePhotoChosen() {
  const file = photoInput.files[0];
  if (file === undefined) { return; }

  const image = new Image();
  const url = URL.createObjectURL(file);

  image.addEventListener('load', function () {
    const size = 160;
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.getContext('2d').drawImage(
      image,
      (image.width - side) / 2, (image.height - side) / 2, side, side,
      0, 0, size, size
    );
    draftPhoto = canvas.toDataURL('image/jpeg', 0.85);
    URL.revokeObjectURL(url);
    renderAvatarChoices();
  });

  image.src = url;
  photoInput.value = '';
}

function openProfileDialog() {
  draftTheme = profile.theme;
  draftAvatar = profile.avatar;
  draftPhoto = profile.photo;
  draftNana = getNanaStyle();
  renderNanaChoices();
  renderAvatarChoices();
  renderThemeChoices();

  needsList.querySelectorAll('input').forEach(function (checkbox) {
    checkbox.checked = profile.needs.includes(checkbox.value);
  });

  profileDialog.showModal();
}

function handleProfileSubmit(event) {
  event.preventDefault();

  const selectedNeeds = [];
  needsList.querySelectorAll('input').forEach(function (checkbox) {
    if (checkbox.checked) {
      selectedNeeds.push(checkbox.value);
    }
  });

  profile.needs = selectedNeeds;
  profile.theme = draftTheme;
  profile.avatar = draftAvatar;
  profile.photo = draftPhoto;
  profile.nanaStyle = draftNana;
  saveProfile();
  applyTheme(profile.theme);
  renderAvatar();
  renderAll(); // i bisogni cambiano quante volte a settimana si usano i prodotti
  profileDialog.close();
  document.dispatchEvent(new CustomEvent('profilo'));   // se è aperta la pagina di Nana, si aggiorna
}

function closeProfileDialog() {
  applyTheme(profile.theme); // annulla l'anteprima del tema
  profileDialog.close();
}

profileButton.addEventListener('click', openProfileDialog);
profileForm.addEventListener('submit', handleProfileSubmit);
profileCancel.addEventListener('click', closeProfileDialog);
profileDialog.addEventListener('cancel', function () { applyTheme(profile.theme); });
avatarList.addEventListener('click', handleAvatarClick);
themeList.addEventListener('click', handleThemeClick);
document.querySelector('#nana-styles').addEventListener('click', function (event) {
  const button = event.target.closest('[data-nana]');
  if (button === null) { return; }
  draftNana = button.dataset.nana;
  renderNanaChoices();
});
photoButton.addEventListener('click', function () { photoInput.click(); });
photoInput.addEventListener('change', handlePhotoChosen);
photoRemove.addEventListener('click', function () {
  draftPhoto = '';
  renderAvatarChoices();
});
