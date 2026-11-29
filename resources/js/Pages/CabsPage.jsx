import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import CabsPageDesktop from './CabsPageDesktop';
import CabsPageMobile from './CabsPageMobile';

export default function CabsPage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <CabsPageMobile {...props} /> : <CabsPageDesktop {...props} />;
}
