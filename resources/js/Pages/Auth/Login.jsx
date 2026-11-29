import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import LoginDesktop from './LoginDesktop';
import LoginMobile from './LoginMobile';

export default function Login(props) {
    const isMobile = useIsMobile();
    return isMobile ? <LoginMobile {...props} /> : <LoginDesktop {...props} />;
}
