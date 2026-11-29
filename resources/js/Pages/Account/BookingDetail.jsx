import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import BookingDetailDesktop from './BookingDetailDesktop';
import BookingDetailMobile from './BookingDetailMobile';

export default function BookingDetail(props) {
    const isMobile = useIsMobile();
    return isMobile ? <BookingDetailMobile {...props} /> : <BookingDetailDesktop {...props} />;
}
