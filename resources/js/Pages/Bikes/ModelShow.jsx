import React, { lazy, Suspense, useState } from 'react';
import { Button } from '@mui/material';
import ViewInArIcon from '@mui/icons-material/ViewInAr';
import useIsMobile from '../../Hooks/useIsMobile';
import ModelShowDesktop from './ModelShowDesktop';
import ModelShowMobile from './ModelShowMobile';

const Model3DViewerModal = lazy(() => import('../../Components/Model3DViewerModal'));

export default function ModelShow(props) {
    const isMobile = useIsMobile();
    const [open3D, setOpen3D] = useState(false);
    const model3dUrl = props?.model?.model_3d_url || props?.bikeModel?.model_3d_url || props?.bike?.model_3d_url || null;

    return (
        <>
            {model3dUrl && (
                <div className="fixed bottom-24 right-4 z-40">
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<ViewInArIcon />}
                        onClick={() => setOpen3D(true)}
                        sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 99, boxShadow: 4 }}
                    >
                        360° 3D View
                    </Button>
                </div>
            )}
            {isMobile ? <ModelShowMobile {...props} /> : <ModelShowDesktop {...props} />}
            {open3D && model3dUrl && (
                <Suspense fallback={null}>
                    <Model3DViewerModal
                        open={open3D}
                        onClose={() => setOpen3D(false)}
                        modelUrl={model3dUrl}
                        title={`${props?.model?.name || props?.bikeModel?.name || 'Scooter'} · 360° 3D View`}
                    />
                </Suspense>
            )}
        </>
    );
}
