import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import CheckoutDesktop from './CheckoutDesktop';
import CheckoutMobile from './CheckoutMobile';

class CheckoutErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, message: '' };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, message: error?.message || 'Unable to render checkout.' };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                    <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-6 text-center shadow-sm">
                        <h1 className="text-lg font-extrabold text-slate-900">Checkout could not load</h1>
                        <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
                        <a
                            href={this.props.backUrl || '/honnavar/services/bikes'}
                            className="mt-4 inline-flex items-center justify-center h-10 px-5 rounded-xl bg-teal-800 text-white text-sm font-bold no-underline"
                        >
                            Return to Bike Rentals
                        </a>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export default function Checkout(props) {
    const isMobile = useIsMobile();
    return (
        <CheckoutErrorBoundary backUrl={props?.backUrl}>
            {isMobile ? <CheckoutMobile {...props} /> : <CheckoutDesktop {...props} />}
        </CheckoutErrorBoundary>
    );
}
