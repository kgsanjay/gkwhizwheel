import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import HomestaysPageDesktop from './HomestaysPageDesktop';
import HomestaysPageMobile from './HomestaysPageMobile';

export default function HomestaysPage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <HomestaysPageMobile {...props} /> : <HomestaysPageDesktop {...props} />;
}
