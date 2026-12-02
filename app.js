const $ = (id) => document.getElementById(id);
const fields = $("fields");
const MIN_PEOPLE = 2;
const MAX_PEOPLE = 30;

function addPerson(value = "") {
  const count = fields.querySelectorAll("input").length;
  if (count >= MAX_PEOPLE) return;
  const row = document.createElement("div");
  row.className = "field-row";
  const label = document.createElement("label");
  label.className = "field";
  const number = document.createElement("span");
  number.textContent = String(count + 1).padStart(2, "0");
  const input = document.createElement("input");
  input.required = true;
  input.maxLength = 80;
  input.autocomplete = "off";
  input.placeholder = `Imię i nazwisko ${count + 1}`;
  input.value = value;
  label.append(number, input);

  const remove = document.createElement("button");
  remove.className = "remove-person";
  remove.type = "button";
  remove.title = "Usuń uczestnika";
  remove.setAttribute("aria-label", "Usuń uczestnika");
  remove.textContent = "×";
  remove.addEventListener("click", () => {
    if (fields.querySelectorAll("input").length <= MIN_PEOPLE) {
      showError("Muszą zostać co najmniej 2 osoby.");
      return;
    }
    row.remove();
    renumber();
  });
  row.append(label, remove);
  fields.append(row);
  renumber();
}

function renumber() {
  const rows = [...fields.querySelectorAll(".field-row")];
  rows.forEach((row, i) => {
    row.querySelector("label span").textContent = String(i + 1).padStart(2, "0");
    row.querySelector("input").placeholder = `Imię i nazwisko ${i + 1}`;
  });
  $("people-count").textContent = `👥 ${rows.length} ${rows.length === 1 ? "osoba" : rows.length < 5 ? "osoby" : "osób"}`;
  $("add-person").disabled = rows.length >= MAX_PEOPLE;
  $("add-person").textContent = rows.length >= MAX_PEOPLE ? "Limit 30 osób" : "＋ Dodaj osobę";
}

function showError(message) {
  const error = $("error");
  error.textContent = message;
  error.hidden = false;
}
function clearError() { $("error").hidden = true; }

function showOnly(id) {
  ["organizer", "results", "recipient", "invalid"].forEach(x => $(x).hidden = x !== id);
}

function randomInt(max) {
  const array = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let n;
  do { crypto.getRandomValues(array); n = array[0]; } while (n >= limit);
  return n % max;
}
function shuffled(values) {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function makeDerangement(names) {
  for (let attempt = 0; attempt < 10000; attempt++) {
    const recipients = shuffled(names.map((_, i) => i));
    if (recipients.every((recipientIndex, giverIndex) => recipientIndex !== giverIndex)) return recipients;
  }
  throw new Error("Nie udało się wykonać losowania. Spróbuj ponownie.");
}
function toBase64Url(bytes) {
  let binary = "";
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
async function makePrivateLink(recipientName) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify({ recipient: recipientName }));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  const rawKey = await crypto.subtle.exportKey("raw", key);
  const payload = `v=1&iv=${toBase64Url(iv)}&data=${toBase64Url(new Uint8Array(ciphertext))}&key=${toBase64Url(new Uint8Array(rawKey))}`;
  return `${location.origin}${location.pathname}#${payload}`;
}
async function revealLink() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (fragment.get("v") !== "1") return false;
  try {
    const iv = fromBase64Url(fragment.get("iv") || "");
    const data = fromBase64Url(fragment.get("data") || "");
    const rawKey = fromBase64Url(fragment.get("key") || "");
    if (iv.length !== 12 || rawKey.length !== 32 || data.length < 17) return false;
    const key = await crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"]);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    const result = JSON.parse(new TextDecoder().decode(plaintext));
    if (typeof result.recipient !== "string" || !result.recipient.trim()) return false;
    $("recipient-name").textContent = result.recipient;
    showOnly("recipient");
    return true;
  } catch { return false; }
}

$("add-person").addEventListener("click", () => {
  clearError();
  if (fields.querySelectorAll("input").length < MAX_PEOPLE) addPerson();
});
$("draw-form").addEventListener("submit", async event => {
  event.preventDefault();
  clearError();
  const names = [...fields.querySelectorAll("input")].map(input => input.value.trim());
  if (names.length < MIN_PEOPLE || names.length > MAX_PEOPLE) return showError("Dodaj od 2 do 30 uczestników.");
  if (names.some(name => !name)) return showError("Uzupełnij wszystkie imiona i nazwiska.");
  if (new Set(names.map(name => name.toLocaleLowerCase("pl"))).size !== names.length)
    return showError("Każdy uczestnik musi mieć unikatowe imię i nazwisko.");
  if (!window.crypto?.subtle || !window.isSecureContext)
    return showError("Szyfrowanie wymaga HTTPS. Otwórz aplikację przez GitHub Pages.");

  const button = event.submitter;
  button.disabled = true;
  button.textContent = "🎄 Mikołaj miesza losy…";
  try {
    const assignments = makeDerangement(names);
    const rows = await Promise.all(names.map(async (name, i) => ({
      name, url: await makePrivateLink(names[assignments[i]])
    })));
    const list = $("link-list");
    list.replaceChildren();
    rows.forEach((row, i) => {
      const item = document.createElement("div");
      item.className = "link-row";
      const person = document.createElement("div");
      person.className = "person";
      const number = document.createElement("span");
      number.textContent = String(i + 1).padStart(2, "0");
      const name = document.createElement("strong");
      name.textContent = row.name;
      person.append(number, name);
      const copy = document.createElement("button");
      copy.className = "copy";
      copy.type = "button";
      copy.textContent = "⧉ Kopiuj link";
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(row.url);
          copy.textContent = "✓ Skopiowano";
          setTimeout(() => copy.textContent = "⧉ Kopiuj link", 1600);
        } catch { copy.textContent = "Błąd kopiowania"; }
      });
      item.append(person, copy);
      list.append(item);
    });
    $("link-count").textContent = `🔗 ${rows.length}`;
    showOnly("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    showError(err.message || "Nie udało się utworzyć losowania.");
  } finally {
    button.disabled = false;
    button.textContent = "🎁 Odpal losowanie";
  }
});
$("new-draw").addEventListener("click", () => {
  fields.replaceChildren();
  for (let i = 0; i < 6; i++) addPerson();
  history.replaceState(null, "", location.pathname);
  clearError();
  showOnly("organizer");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

for (let i = 0; i < 6; i++) addPerson();
(async () => {
  if (location.hash.length > 1) {
    const valid = await revealLink();
    if (!valid) showOnly("invalid");
  }
})();
