import React, { useEffect, useState } from 'react';
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

let modelViewerScriptPromise = null;
function loadModelViewerScript() {
    if (typeof window === 'undefined') return Promise.resolve();
    if (window.customElements?.get('model-viewer')) return Promise.resolve();
    if (!modelViewerScriptPromise) {
        modelViewerScriptPromise = new Promise((resolve) => {
            const script = document.createElement('script');
            script.type = 'module';
            script.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
            script.onload = resolve;
            script.onerror = resolve;
            document.head.appendChild(script);
        });
    }
    return modelViewerScriptPromise;
}

export default function Model3DViewerModal({ open, onClose, modelUrl, title = '360° 3D Scooter Preview' }) {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (!open || !modelUrl) return;
        loadModelViewerScript().then(() => setReady(true));
    }, [open, modelUrl]);

    if (!modelUrl) return null;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{ sx: { borderRadius: 3, overflowX: 'hidden' } }}
        >
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
                <Typography variant="subtitle1" fontWeight={800}>
                    {title}
                </Typography>
                <IconButton onClick={onClose} size="small" aria-label="Close 3D preview">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent sx={{ overflowX: 'hidden', pt: 1 }}>
                {!ready ? (
                    <Box sx={{ height: 380, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                            Loading interactive 3D scooter model…
                        </Typography>
                    </Box>
                ) : (
                    <Box sx={{ width: '100%', height: 420, borderRadius: 2, overflow: 'hidden', bgcolor: '#0F172A' }}>
                        <model-viewer
                            src={modelUrl}
                            alt={title}
                            auto-rotate
                            camera-controls
                            shadow-intensity="1"
                            style={{ width: '100%', height: '100%' }}
                        />
                    </Box>
                )}
                <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button onClick={onClose} variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                        Close
                    </Button>
                </Box>
            </DialogContent>
        </Dialog>
    );
}
