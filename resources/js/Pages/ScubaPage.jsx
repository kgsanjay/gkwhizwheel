import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import ScubaPageDesktop from './ScubaPageDesktop';
import ScubaPageMobile from './ScubaPageMobile';

export default function ScubaPage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ScubaPageMobile {...props} /> : <ScubaPageDesktop {...props} />;
}
