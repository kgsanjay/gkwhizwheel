import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import BoatingPageDesktop from './BoatingPageDesktop';
import BoatingPageMobile from './BoatingPageMobile';

export default function BoatingPage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <BoatingPageMobile {...props} /> : <BoatingPageDesktop {...props} />;
}
