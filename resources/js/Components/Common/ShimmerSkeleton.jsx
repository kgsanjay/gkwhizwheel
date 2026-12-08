import React, { useState } from 'react';

export default function ShimmerSkeleton({ className = 'h-4 w-full rounded-lg' }) {
    return <div aria-hidden="true" className={`ww-shimmer ${className}`} />;
}

export function ShimmerImage({ src, alt, className = '', imgClassName = 'w-full h-full object-cover', ...props }) {
    const [loaded, setLoaded] = useState(false);

    return (
        <div className={`relative overflow-hidden ${className}`}>
            {!loaded && <div aria-hidden="true" className="ww-shimmer absolute inset-0" />}
            <img
                src={src}
                alt={alt}
                onLoad={() => setLoaded(true)}
                className={`${imgClassName} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                {...props}
            />
        </div>
    );
}
