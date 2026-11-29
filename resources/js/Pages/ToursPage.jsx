import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import ToursPageDesktop from './ToursPageDesktop';
import ToursPageMobile from './ToursPageMobile';

export default function ToursPage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ToursPageMobile {...props} /> : <ToursPageDesktop {...props} />;
}
