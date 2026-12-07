const getCsrfToken = () =>
    document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

export const isWebauthnSupported = () =>
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials);

export const isPlatformBiometricAvailable = async () => {
    if (!isWebauthnSupported()) return false;
    try {
        if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
            return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        }
    } catch {
        return false;
    }
    return false;
};

const base64UrlToBuffer = (base64url) => {
    const padded = base64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64url.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
};

const bufferToBase64Url = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export async function registerStaffBiometric(deviceName = '') {
    if (!isWebauthnSupported()) {
        throw new Error('Biometric / Passkey unlock is not supported in this browser.');
    }

    const optRes = await fetch('/admin/quick-auth/webauthn/register-options', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        credentials: 'same-origin',
    });
    const options = await optRes.json();
    if (!optRes.ok) {
        throw new Error(options.message || 'Could not start biometric enrollment.');
    }

    const publicKey = {
        ...options,
        challenge: base64UrlToBuffer(options.challenge),
        user: {
            ...options.user,
            id: base64UrlToBuffer(options.user.id),
        },
        excludeCredentials: (options.excludeCredentials || []).map((c) => ({
            ...c,
            id: base64UrlToBuffer(c.id),
        })),
    };

    const credential = await navigator.credentials.create({ publicKey });
    if (!credential) {
        throw new Error('Biometric enrollment was cancelled.');
    }

    const spkiBuffer = typeof credential.response.getPublicKey === 'function'
        ? credential.response.getPublicKey()
        : null;

    if (!spkiBuffer) {
        throw new Error('Your browser did not return a readable public key.');
    }

    const verifyRes = await fetch('/admin/quick-auth/webauthn/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
            credential_id: credential.id,
            clientDataJSON: bufferToBase64Url(credential.response.clientDataJSON),
            public_key_spki: bufferToBase64Url(spkiBuffer),
            device_name: deviceName || `${navigator.platform || 'Device'} Biometric`,
        }),
    });

    const data = await verifyRes.json();
    if (!verifyRes.ok) {
        throw new Error(data.message || 'Biometric registration failed.');
    }
    return data;
}

export async function unlockWithStaffBiometric() {
    if (!isWebauthnSupported()) {
        throw new Error('Biometric unlock is not supported in this browser.');
    }

    const optRes = await fetch('/admin/quick-auth/webauthn/login-options', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        credentials: 'same-origin',
    });
    const options = await optRes.json();
    if (!optRes.ok) {
        throw new Error(options.message || 'Could not initiate biometric unlock.');
    }

    const publicKey = {
        ...options,
        challenge: base64UrlToBuffer(options.challenge),
        allowCredentials: (options.allowCredentials || []).map((c) => ({
            ...c,
            id: base64UrlToBuffer(c.id),
        })),
    };

    const assertion = await navigator.credentials.get({ publicKey });
    if (!assertion) {
        throw new Error('Biometric prompt was cancelled.');
    }

    const verifyRes = await fetch('/admin/quick-auth/webauthn/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
            credential_id: assertion.id,
            clientDataJSON: bufferToBase64Url(assertion.response.clientDataJSON),
            authenticatorData: bufferToBase64Url(assertion.response.authenticatorData),
            signature: bufferToBase64Url(assertion.response.signature),
        }),
    });

    const data = await verifyRes.json();
    if (!verifyRes.ok) {
        throw new Error(data.message || 'Biometric unlock failed.');
    }
    return data;
}
