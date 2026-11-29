import React from 'react';
import useIsMobile from '../../Hooks/useIsMobile';
import BranchServiceLandingDesktop from './BranchServiceLandingDesktop';
import BranchServiceLandingMobile from './BranchServiceLandingMobile';

export default function BranchServiceLanding(props) {
    const isMobile = useIsMobile();
    return isMobile ? <BranchServiceLandingMobile {...props} /> : <BranchServiceLandingDesktop {...props} />;
}
