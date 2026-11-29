import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import CheckoutDesktop from './CheckoutDesktop';
import CheckoutMobile from './CheckoutMobile';

export default function Checkout(props) {
    const isMobile = useIsMobile();
    return isMobile ? <CheckoutMobile {...props} /> : <CheckoutDesktop {...props} />;
}
