import { useEffect, useRef } from 'react';

/**
 * Subscribe to the W3C WebOTP API (Android Chrome SMS auto-read) while `active` is true.
 */
export function useWebOtp(active, onCodeReceived) {
    const callbackRef = useRef(onCodeReceived);
    callbackRef.current = onCodeReceived;

    useEffect(() => {
        if (!active || typeof window === 'undefined') return;
        if (!('OTPCredential' in window) || !navigator.credentials?.get) return;

        const ac = new AbortController();

        navigator.credentials
            .get({
                otp: { transport: ['sms'] },
                signal: ac.signal,
            })
            .then((otp) => {
                const digits = String(otp?.code || '').replace(/\D/g, '').slice(0, 6);
                if (digits.length === 6) {
                    callbackRef.current?.(digits);
                }
            })
            .catch(() => {
                // Ignore AbortError or unsupported WebOTP environments
            });

        return () => ac.abort();
    }, [active]);
}
