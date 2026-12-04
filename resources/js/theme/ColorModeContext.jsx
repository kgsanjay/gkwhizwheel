import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { getTheme } from './index';

const ColorModeContext = createContext({
    mode: 'dark',
    toggleColorMode: () => {},
});

export const useColorMode = () => useContext(ColorModeContext);

const STORAGE_KEY = 'whizwheel_color_mode';

const applyThemeToDom = (mode) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.dataset.theme = mode;
    root.style.colorScheme = mode;

    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'color-scheme');
        document.head.appendChild(meta);
    }
    meta.setAttribute('content', mode === 'dark' ? 'dark light' : 'light dark');
};

export function ColorModeProvider({ children }) {
    const [mode, setMode] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved === 'light' || saved === 'dark') {
                return saved;
            }
        }
        return 'dark'; // Default to sleek dark mode
    });

    const toggleColorMode = () => {
        setMode((prev) => {
            const next = prev === 'dark' ? 'light' : 'dark';
            if (typeof window !== 'undefined') {
                localStorage.setItem(STORAGE_KEY, next);
            }
            applyThemeToDom(next);
            return next;
        });
    };

    useEffect(() => {
        applyThemeToDom(mode);
    }, [mode]);

    const colorMode = useMemo(() => ({ mode, toggleColorMode }), [mode]);
    const theme = useMemo(() => getTheme(mode), [mode]);

    return (
        <ColorModeContext.Provider value={colorMode}>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                {children}
            </ThemeProvider>
        </ColorModeContext.Provider>
    );
}
