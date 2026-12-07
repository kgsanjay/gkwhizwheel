import { useState, useRef, useEffect, useCallback } from 'react';
import { router } from '@inertiajs/react';

export function useQrCameraScanner(onDetected) {
    const [cameraStatus, setCameraStatus] = useState('requesting'); // requesting | active | prompt | denied | unsupported
    const [cameraError, setCameraError] = useState('');
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const rafRef = useRef(null);
    const onDetectedRef = useRef(onDetected);
    onDetectedRef.current = onDetected;

    const stopCamera = useCallback(() => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraStatus((prev) => (prev === 'active' ? 'prompt' : prev));
    }, []);

    const startCameraScan = useCallback(async () => {
        setCameraError('');

        if (typeof window === 'undefined' || !window.isSecureContext) {
            setCameraStatus('unsupported');
            setCameraError('Camera access requires a secure HTTPS connection. Enter the #BK-... reference below.');
            return;
        }

        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            setCameraStatus('unsupported');
            setCameraError('Camera API is not supported in this browser. Enter the #BK-... reference below.');
            return;
        }

        setCameraStatus('requesting');

        let permState = null;
        try {
            if (navigator.permissions && typeof navigator.permissions.query === 'function') {
                const status = await navigator.permissions.query({ name: 'camera' });
                permState = status.state;
            }
        } catch {
            // Safari does not support permissions.query({ name: 'camera' })
        }

        if (permState === 'denied') {
            setCameraStatus('denied');
            setCameraError('Camera permission is blocked in your browser settings.');
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: 'environment' },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });

            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
            }
            streamRef.current = stream;
            setCameraStatus('active');
        } catch (err) {
            const name = err?.name || '';
            if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
                setCameraStatus('unsupported');
                setCameraError('No rear camera was detected on this device. Enter the #BK-... reference manually.');
            } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
                if (permState === 'prompt') {
                    setCameraStatus('prompt');
                    setCameraError('Tap "Allow Camera Access to Scan QR Pass" to open the camera prompt.');
                } else {
                    setCameraStatus('denied');
                    setCameraError('Camera access was denied. Enable Camera permissions and tap Retry.');
                }
            } else {
                setCameraStatus('prompt');
                setCameraError('Tap "Allow Camera Access to Scan QR Pass" to start scanning.');
            }
        }
    }, []);

    // Attach stream to video element and run BarcodeDetector loop when active
    useEffect(() => {
        if (cameraStatus !== 'active' || !streamRef.current || !videoRef.current) {
            return;
        }

        const videoEl = videoRef.current;
        videoEl.srcObject = streamRef.current;
        videoEl.play().catch(() => {});

        if (!('BarcodeDetector' in window)) {
            setCameraError('Live QR auto-detect is unavailable in this browser; point camera or enter #BK-... below.');
            return;
        }

        let cancelled = false;
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

        const tick = async () => {
            if (cancelled || !streamRef.current || !videoRef.current) return;
            try {
                const codes = await detector.detect(videoRef.current);
                if (codes.length > 0 && codes[0].rawValue) {
                    stopCamera();
                    onDetectedRef.current?.(codes[0].rawValue);
                    return;
                }
            } catch {
                // keep scanning frames
            }
            if (!cancelled && streamRef.current) {
                rafRef.current = requestAnimationFrame(tick);
            }
        };

        rafRef.current = requestAnimationFrame(tick);
        return () => {
            cancelled = true;
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };
    }, [cameraStatus, stopCamera]);

    // Auto-request rear camera on mount + clean hardware teardown on unmount & Inertia navigation
    useEffect(() => {
        startCameraScan();
        const removeBeforeListener = router.on('before', () => {
            stopCamera();
        });

        return () => {
            removeBeforeListener();
            stopCamera();
        };
    }, [startCameraScan, stopCamera]);

    return {
        cameraStatus,
        cameraActive: cameraStatus === 'active',
        cameraError,
        videoRef,
        startCameraScan,
        stopCamera,
    };
}
