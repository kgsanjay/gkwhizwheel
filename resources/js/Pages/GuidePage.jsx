import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import GuidePageDesktop from './GuidePageDesktop';
import GuidePageMobile from './GuidePageMobile';

export default function GuidePage(props) {
    const isMobile = useIsMobile();
    return isMobile ? <GuidePageMobile {...props} /> : <GuidePageDesktop {...props} />;
}
