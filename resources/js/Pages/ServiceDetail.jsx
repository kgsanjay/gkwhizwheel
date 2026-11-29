import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import ServiceDetailDesktop from './ServiceDetailDesktop';
import ServiceDetailMobile from './ServiceDetailMobile';

export default function ServiceDetail(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ServiceDetailMobile {...props} /> : <ServiceDetailDesktop {...props} />;
}
