import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import ConfirmationDesktop from './ConfirmationDesktop';
import ConfirmationMobile from './ConfirmationMobile';

export default function Confirmation(props) {
    const isMobile = useIsMobile();
    return isMobile ? <ConfirmationMobile {...props} /> : <ConfirmationDesktop {...props} />;
}
