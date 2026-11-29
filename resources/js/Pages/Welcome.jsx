import React from 'react';
import useIsMobile from '../Hooks/useIsMobile';
import WelcomeDesktop from './WelcomeDesktop';
import WelcomeMobile from './WelcomeMobile';

export default function Welcome(props) {
    const isMobile = useIsMobile();
    return isMobile ? <WelcomeMobile {...props} /> : <WelcomeDesktop {...props} />;
}
