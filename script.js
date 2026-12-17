const messageEl = document.getElementById('message');
const passwordEl = document.getElementById('password');
const resultEl = document.getElementById('result');
const statusEl = document.getElementById('status');

const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const ITERATIONS = 310000;

function showStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.classList.toggle('error', isError);
}

function bytesToBase64(bytes) {
    let binary = '';
    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }
    return btoa(binary);
}

function base64ToBytes(base64) {
    const binary = atob(base64);
    return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function generateKey(password, salt) {
    const encoder = new TextEncoder();

    const passwordKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: ITERATIONS,
            hash: 'SHA-256'
        },
        passwordKey,
        {
            name: 'AES-GCM',
            length: 256
        },
        false,
        ['encrypt', 'decrypt']
    );
}

// ENCRYPT MESSAGE
async function encryptMessage(message, password) {
    const salt = crypto.getRandomValues(
        new Uint8Array(SALT_LENGTH)
    );

    const iv = crypto.getRandomValues(
        new Uint8Array(IV_LENGTH)
    );

    const key = await generateKey(password, salt);

    const encrypted = await crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv: iv,
            tagLength: 128
        },
        key,
        new TextEncoder().encode(message)
    );

    const encryptedBytes = new Uint8Array(encrypted);

    const output = new Uint8Array(
        1 + SALT_LENGTH + IV_LENGTH + encryptedBytes.length
    );

    output[0] = 1;
    output.set(salt, 1);
    output.set(iv, 1 + SALT_LENGTH);
    output.set(
        encryptedBytes,
        1 + SALT_LENGTH + IV_LENGTH
    );

    return bytesToBase64(output);
}

// DECRYPT MESSAGE
async function decryptMessage(envelope, password) {
    const input = base64ToBytes(envelope.trim());

    const minimumLength = 1 + SALT_LENGTH + IV_LENGTH + 16;

    if (input.length < minimumLength || input[0] !== 1) {
        throw new Error('Invalid encrypted message.');
    }

    const salt = input.slice(1, 1 + SALT_LENGTH);

    const iv = input.slice(
        1 + SALT_LENGTH,
        1 + SALT_LENGTH + IV_LENGTH
    );

    const encrypted = input.slice(
        1 + SALT_LENGTH + IV_LENGTH
    );

    const key = await generateKey(password, salt);

    const decrypted = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: iv,
            tagLength: 128
        },
        key,
        encrypted
    );

    return new TextDecoder().decode(decrypted);
}

// ENCRYPT BUTTON
document.getElementById('encryptBtn')
    .addEventListener('click', async () => {

        const message = messageEl.value.trim();
        const password = passwordEl.value;

        if (!message) {
            return showStatus('Enter a message first.', true);
        }

        if (password.length < 8) {
            return showStatus(
                'Password must contain at least 8 characters.',
                true
            );
        }

        if (!window.crypto || !crypto.subtle) {
            return showStatus(
                'Secure encryption requires HTTPS.',
                true
            );
        }

        showStatus('Encrypting securely...');

        try {
            const encrypted = await encryptMessage(
                message,
                password
            );

            resultEl.value = encrypted;

            showStatus(
                'Message encrypted successfully. Copy and share it!'
            );

        } catch (error) {
            showStatus('Encryption failed: ' + error.message, true);
        }
    });

// DECRYPT BUTTON
document.getElementById('decryptBtn')
    .addEventListener('click', async () => {

        const envelope = messageEl.value.trim();
        const password = passwordEl.value;

        if (!envelope) {
            return showStatus(
                'Paste encrypted data into the message box.',
                true
            );
        }

        if (!password) {
            return showStatus('Enter your password.', true);
        }

        showStatus('Decrypting securely...');

        try {
            const decrypted = await decryptMessage(
                envelope,
                password
            );

            resultEl.value = decrypted;

            showStatus('Message decrypted successfully!');

        } catch (error) {
            showStatus(
                'Decryption failed. Check your password or encrypted data.',
                true
            );
        }
    });

// COPY BUTTON
document.getElementById('copyBtn')
    .addEventListener('click', async () => {

        if (!resultEl.value) {
            return showStatus(
                'There is no output to copy.',
                true
            );
        }

        try {
            await navigator.clipboard.writeText(resultEl.value);
            showStatus('Output copied to clipboard!');

        } catch (error) {
            resultEl.select();

            const copied = document.execCommand('copy');

            showStatus(
                copied ? 'Output copied!' : 'Unable to copy output.',
                !copied
            );
        }
    });

// SHOW / HIDE PASSWORD
document.getElementById('togglePassword')
    .addEventListener('click', (event) => {

        const visible = passwordEl.type === 'text';

        passwordEl.type = visible ? 'password' : 'text';

        event.currentTarget.textContent =
            visible ? 'SHOW' : 'HIDE';
    });
