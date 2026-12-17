const messageEl = document.getElementById('message');
const passwordEl = document.getElementById('password');
const resultEl = document.getElementById('result');
const statusEl = document.getElementById('status');

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

async function sendRequest(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

document.getElementById('encryptBtn').addEventListener('click', async () => {
  const message = messageEl.value.trim();
  const password = passwordEl.value;
  if (!message) return showStatus('Enter a message first.', true);
  if (password.length < 8) return showStatus('Password must contain at least 8 characters.', true);
  showStatus('Encrypting securely...');
  try {
    const data = await sendRequest('/api/encrypt', {message, password});
    resultEl.value = data.encryptedData;
    showStatus('Message encrypted. Copy and share the encrypted data.');
  } catch (error) {
    showStatus(error.message, true);
  }
});

document.getElementById('decryptBtn').addEventListener('click', async () => {
  const envelope = messageEl.value.trim();
  const password = passwordEl.value;
  if (!envelope) return showStatus('Paste encrypted data into the message box.', true);
  if (password.length < 8) return showStatus('Enter the password used for encryption.', true);
  showStatus('Decrypting...');
  try {
    const data = await sendRequest('/api/decrypt', {envelope, password});
    resultEl.value = data.message;
    showStatus('Message decrypted successfully.');
  } catch (error) {
    showStatus(error.message, true);
  }
});

document.getElementById('copyBtn').addEventListener('click', async () => {
  if (!resultEl.value) return showStatus('There is no output to copy.', true);
  try {
    await navigator.clipboard.writeText(resultEl.value);
    showStatus('Output copied to clipboard.');
  } catch {
    resultEl.select();
    document.execCommand('copy');
    showStatus('Output copied.');
  }
});

document.getElementById('togglePassword').addEventListener('click', (event) => {
  const visible = passwordEl.type === 'text';
  passwordEl.type = visible ? 'password' : 'text';
  event.currentTarget.textContent = visible ? 'SHOW' : 'HIDE';
});
