import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import ModelShowDesktop from './ModelShowDesktop';
import ModelShowMobile from './ModelShowMobile';

export default function ModelShow(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ModelShowMobile {...props} /> : <ModelShowDesktop {...props} />;
}
