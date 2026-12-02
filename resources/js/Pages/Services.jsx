import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import IndexDesktop from './Services/IndexDesktop';
import IndexMobile from './Services/IndexMobile';

export default function Services(props) {
    const isMobile = useIsMobile();
    return isMobile ? <IndexMobile {...props} /> : <IndexDesktop {...props} />;
}
