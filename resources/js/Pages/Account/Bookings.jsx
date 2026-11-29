import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import BookingsDesktop from './BookingsDesktop';
import BookingsMobile from './BookingsMobile';

export default function Bookings(props) {
    const isMobile = useIsMobile();
    return isMobile ? <BookingsMobile {...props} /> : <BookingsDesktop {...props} />;
}
