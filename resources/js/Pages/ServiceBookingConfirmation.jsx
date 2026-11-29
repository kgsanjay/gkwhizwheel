import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import ServiceBookingConfirmationDesktop from './ServiceBookingConfirmationDesktop';
import ServiceBookingConfirmationMobile from './ServiceBookingConfirmationMobile';

export default function ServiceBookingConfirmation(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ServiceBookingConfirmationMobile {...props} /> : <ServiceBookingConfirmationDesktop {...props} />;
}
