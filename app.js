const $ = (id) => document.getElementById(id);
const fields = $("fields");

for (let i = 0; i < 6; i++) {
  const label = document.createElement("label");
  label.className = "field";
  label.innerHTML = `<span>${String(i + 1).padStart(2, "0")}</span><input required maxlength="80" autocomplete="off" placeholder="Imię i nazwisko ${i + 1}">`;
  fields.appendChild(label);
}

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
  // Repeated secure shuffles until nobody is assigned to themselves.
  // For six people this succeeds quickly in practice.
  for (let attempt = 0; attempt < 10000; attempt++) {
    const recipients = shuffled(names.map((_, i) => i));
    if (recipients.every((recipientIndex, giverIndex) => recipientIndex !== giverIndex)) {
      return recipients;
    }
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
  // Each recipient gets an independently encrypted payload and a random AES-256 key.
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify({ recipient: recipientName }));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  const rawKey = await crypto.subtle.exportKey("raw", key);

  // The fragment is not sent to GitHub Pages' web server in HTTP requests.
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
  } catch {
    return false;
  }
}

$("draw-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const names = [...fields.querySelectorAll("input")].map(input => input.value.trim());
  const error = $("error");
  error.hidden = true;

  if (names.some(name => !name)) {
    error.textContent = "Uzupełnij wszystkie 6 imion i nazwisk.";
    error.hidden = false;
    return;
  }
  if (new Set(names.map(name => name.toLocaleLowerCase("pl"))).size !== 6) {
    error.textContent = "Każda osoba musi mieć unikatowe imię i nazwisko.";
    error.hidden = false;
    return;
  }
  if (!window.crypto?.subtle || !window.isSecureContext) {
    error.textContent = "Szyfrowanie wymaga bezpiecznego połączenia HTTPS. Otwórz aplikację przez GitHub Pages.";
    error.hidden = false;
    return;
  }

  const button = event.submitter;
  button.disabled = true;
  button.textContent = "Przygotowuję losowanie…";
  try {
    const assignments = makeDerangement(names);
    const rows = await Promise.all(names.map(async (name, i) => ({
      name,
      url: await makePrivateLink(names[assignments[i]])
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
        } catch {
          copy.textContent = "Błąd kopiowania";
        }
      });
      item.append(person, copy);
      list.append(item);
    });
    showOnly("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    error.textContent = err.message || "Nie udało się utworzyć losowania.";
    error.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = "✦ Losuj prezenty";
  }
});

$("new-draw").addEventListener("click", () => {
  fields.querySelectorAll("input").forEach(input => input.value = "");
  history.replaceState(null, "", location.pathname);
  showOnly("organizer");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

(async () => {
  if (location.hash.length > 1) {
    const valid = await revealLink();
    if (!valid) showOnly("invalid");
  }
})();
