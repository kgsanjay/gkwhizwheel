import React from 'react';
import AppLayout from './AppLayout';

export default function MobileAppLayout({ children, ...props }) {
    return (
        <AppLayout {...props}>
            <div className="w-full max-w-full overflow-x-hidden pb-24">
                {children}
            </div>
        </AppLayout>
    );
}
