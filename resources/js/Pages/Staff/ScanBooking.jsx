import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import ScanBookingDesktop from './ScanBookingDesktop';
import ScanBookingMobile from './ScanBookingMobile';

export default function ScanBooking(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ScanBookingMobile {...props} /> : <ScanBookingDesktop {...props} />;
}
