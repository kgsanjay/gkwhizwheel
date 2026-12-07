import React, { useEffect, useRef, useState } from 'react';
import GestureRoundedIcon from '@mui/icons-material/GestureRounded';
import ClearRoundedIcon from '@mui/icons-material/ClearRounded';

export default function SignaturePad({
    onChange,
    label = 'Customer Signature (Required)',
    required = true,
    height = 140,
}) {
    const canvasRef = useRef(null);
    const drawingRef = useRef(false);
    const hasStrokeRef = useRef(false);
    const [hasSigned, setHasSigned] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.max(280, Math.floor(rect.width || 320));
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.scale(dpr, dpr);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 2.4;
            ctx.strokeStyle = '#0F172A';
        }
    }, [height]);

    const getPoint = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    const handlePointerDown = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.setPointerCapture?.(e.pointerId);
        const { x, y } = getPoint(e);
        drawingRef.current = true;
        hasStrokeRef.current = true;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.01, y + 0.01);
        ctx.stroke();
    };

    const handlePointerMove = (e) => {
        if (!drawingRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx) return;
        const { x, y } = getPoint(e);
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const finishStroke = (e) => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        const canvas = canvasRef.current;
        canvas?.releasePointerCapture?.(e.pointerId);
        if (hasStrokeRef.current && canvas) {
            setHasSigned(true);
            onChange?.(canvas.toDataURL('image/png'));
        }
    };

    const handleClear = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        drawingRef.current = false;
        hasStrokeRef.current = false;
        setHasSigned(false);
        onChange?.('');
    };

    return (
        <div className="w-full">
            <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <GestureRoundedIcon sx={{ fontSize: 16, color: '#2563EB' }} />
                    <span>{label}</span>
                    {required && <span className="text-red-500">*</span>}
                </span>
                <button
                    type="button"
                    onClick={handleClear}
                    disabled={!hasSigned}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <ClearRoundedIcon sx={{ fontSize: 14 }} />
                    <span>Clear Signature</span>
                </button>
            </div>
            <div className="relative rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 bg-white overflow-hidden">
                {!hasSigned && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-semibold text-slate-400 select-none">
                        Sign here with finger or mouse
                    </span>
                )}
                <canvas
                    ref={canvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishStroke}
                    onPointerCancel={finishStroke}
                    style={{ width: '100%', height: `${height}px`, touchAction: 'none', display: 'block', cursor: 'crosshair' }}
                />
            </div>
        </div>
    );
}
