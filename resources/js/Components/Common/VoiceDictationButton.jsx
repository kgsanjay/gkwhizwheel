import React, { useEffect, useRef, useState } from 'react';
import MicNoneRoundedIcon from '@mui/icons-material/MicNoneRounded';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';

export default function VoiceDictationButton({ onTranscript, className = '' }) {
    const [supported, setSupported] = useState(false);
    const [listening, setListening] = useState(false);
    const [interimText, setInterimText] = useState('');
    const recognitionRef = useRef(null);
    const onTranscriptRef = useRef(onTranscript);
    onTranscriptRef.current = onTranscript;

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        setSupported(Boolean(SpeechRecognition));

        return () => {
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.abort();
                } catch {
                    // ignore cleanup errors
                }
                recognitionRef.current = null;
            }
        };
    }, []);

    if (!supported) {
        return null;
    }

    const handleToggle = () => {
        if (listening && recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch {
                // ignore stop errors
            }
            setListening(false);
            setInterimText('');
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        try {
            const recognition = new SpeechRecognition();
            recognition.lang = 'en-IN';
            recognition.interimResults = true;
            recognition.continuous = false;

            recognition.onstart = () => {
                setListening(true);
                setInterimText('');
            };

            recognition.onresult = (event) => {
                let finalChunk = '';
                let interimChunk = '';

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0]?.transcript || '';
                    if (event.results[i].isFinal) {
                        finalChunk += transcript;
                    } else {
                        interimChunk += transcript;
                    }
                }

                setInterimText(interimChunk.trim());

                const cleanFinal = finalChunk.trim();
                if (cleanFinal) {
                    onTranscriptRef.current?.(cleanFinal);
                    setInterimText('');
                }
            };

            recognition.onerror = () => {
                setListening(false);
                setInterimText('');
            };

            recognition.onend = () => {
                setListening(false);
                setInterimText('');
                recognitionRef.current = null;
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch {
            setListening(false);
        }
    };

    return (
        <div className={`inline-flex items-center gap-2 ${className}`}>
            <button
                type="button"
                onClick={handleToggle}
                aria-label={listening ? 'Stop voice dictation' : 'Dictate inspection note'}
                className={`min-h-[34px] px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    listening
                        ? 'bg-red-600 text-white animate-pulse shadow-sm shadow-red-600/30'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
            >
                {listening ? (
                    <>
                        <StopCircleOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Listening...</span>
                    </>
                ) : (
                    <>
                        <MicNoneRoundedIcon sx={{ fontSize: 15 }} />
                        <span>Dictate</span>
                    </>
                )}
            </button>
            {listening && interimText && (
                <span className="text-[11px] italic text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                    {interimText}
                </span>
            )}
        </div>
    );
}
