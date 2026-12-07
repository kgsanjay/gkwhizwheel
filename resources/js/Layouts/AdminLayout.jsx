import React, { useState, useEffect, Component } from 'react';
import { usePage, Link, router } from '@inertiajs/react';
import InstallAppPrompt from '@/Components/Common/InstallAppPrompt';
import StaffPushToggle from '@/Components/Admin/StaffPushToggle';

class AdminErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('Admin OPS Console render error:', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/30 p-6 my-4">
                    <h2 className="text-base font-extrabold text-rose-900 dark:text-rose-200 mb-1">
                        Something went wrong while rendering this screen
                    </h2>
                    <p className="text-xs font-mono text-rose-700 dark:text-rose-300 break-words mb-4">
                        {this.state.error?.message || 'Unexpected UI error'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                        >
                            Reload Page
                        </button>
                        <a
                            href="/admin/dashboard"
                            className="px-3.5 py-2 rounded-lg text-xs font-bold border border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200"
                        >
                            Back to Dashboard
                        </a>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
import {
    AppBar,
    Box,
    CssBaseline,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Toolbar,
    Typography,
    Chip,
    Avatar,
    Menu,
    MenuItem,
    Paper,
    Stack,
    Tooltip,
    Collapse,
    Breadcrumbs,
    Button,
    Badge as MuiBadge,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    InputBase,
    BottomNavigation,
    BottomNavigationAction,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import StorefrontIcon from '@mui/icons-material/Storefront';
import BadgeIcon from '@mui/icons-material/Badge';
import AssessmentIcon from '@mui/icons-material/Assessment';
import LogoutIcon from '@mui/icons-material/Logout';
import StoreIcon from '@mui/icons-material/Store';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import AddIcon from '@mui/icons-material/Add';
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import ScubaDivingIcon from '@mui/icons-material/Pool';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import ExploreIcon from '@mui/icons-material/Explore';
import LuggageIcon from '@mui/icons-material/Luggage';
import SearchIcon from '@mui/icons-material/Search';
import CategoryIcon from '@mui/icons-material/Category';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import CloseIcon from '@mui/icons-material/Close';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import SwapHorizontalCircleIcon from '@mui/icons-material/SwapHorizontalCircle';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import InstallMobileIcon from '@mui/icons-material/InstallMobile';
import IosShareIcon from '@mui/icons-material/IosShare';
import AppShortcutIcon from '@mui/icons-material/AppShortcut';
import Alert from '@mui/material/Alert';
import PlaceIcon from '@mui/icons-material/Place';
import TuneIcon from '@mui/icons-material/Tune';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import DeleteIcon from '@mui/icons-material/Delete';
import TextField from '@mui/material/TextField';
import { isWebauthnSupported, registerStaffBiometric } from '../utils/webauthn';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useColorMode } from '../theme/ColorModeContext';

const DRAWER_WIDTH = 256;
const COLLAPSED_DRAWER_WIDTH = 72;

const MENU_SECTIONS = [
    {
        title: 'Daily Desk',
        roles: ['super_admin', 'store_manager', 'staff'],
        items: [
            {
                label: 'Dashboard',
                path: '/admin/dashboard',
                icon: <DashboardIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager', 'staff'],
            },
            {
                label: 'Bike Bookings',
                path: '/admin/bookings',
                serviceSlug: 'two_wheelers',
                icon: <ReceiptLongIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager', 'staff'],
            },
            {
                label: 'Cabs & Drivers',
                path: '/admin/cabs',
                serviceSlug: 'taxi',
                icon: <LocalTaxiIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager', 'staff'],
            },
            {
                label: 'Stays & Experiences',
                path: '/admin/services-hub',
                anyServiceSlugs: ['homestay', 'boating', 'scuba', 'guide', 'tours'],
                icon: <ExploreIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager', 'staff'],
            },
        ],
    },
    {
        title: 'Assets & Inventory',
        roles: ['super_admin', 'store_manager', 'staff'],
        items: [
            {
                label: 'Bike Fleet & Relocations',
                path: '/admin/bikes',
                serviceSlug: 'two_wheelers',
                icon: <TwoWheelerIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager', 'staff'],
            },
        ],
    },
    {
        title: 'Growth & Admin',
        roles: ['super_admin', 'store_manager'],
        items: [
            {
                label: 'Customers & Promos',
                path: '/admin/growth',
                icon: <CategoryIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager'],
            },
            {
                label: 'Branches & Settings',
                path: '/admin/settings',
                icon: <TuneIcon sx={{ fontSize: 20 }} />,
                roles: ['super_admin', 'store_manager'],
            },
        ],
    },
];

// Helper to resolve pending/today actionable count for sidebar items
const getCountForItem = (itemLabel, serviceSlug, sidebarCounts) => {
    if (!sidebarCounts) return 0;

    if (itemLabel === 'Bike Bookings') {
        return Number(sidebarCounts.bikes?.today_attention ?? sidebarCounts.bikes?.total ?? 0);
    }
    if (itemLabel === 'Stays & Experiences') {
        return Number(sidebarCounts.enquiries ?? 0);
    }

    return 0;
};

// Section headers never display floating badges
const getCountForSection = () => 0;

export default function AdminLayout({ children, title, currentStore }) {
    const { auth, sidebar_counts, flash, public_branches: publicBranches = [] } = usePage().props;
    const { url = '' } = usePage();
    const { mode, toggleColorMode } = useColorMode();
    const isDark = mode === 'dark';
    const user = auth?.admin || auth?.user;
    const rawRole = user?.role || 'staff';
    const isSuperAdmin = rawRole === 'superadmin' || rawRole === 'super_admin';
    const isAdmin = rawRole === 'admin' || rawRole === 'store_manager';
    const isManager = rawRole === 'manager' || rawRole === 'staff';
    const userRole = isSuperAdmin ? 'super_admin' : isAdmin ? 'store_manager' : 'staff';
    const assignedServices = user?.assigned_services || [];
    const assignedStores = user?.assigned_stores || [];
    const canAccessAllStores = Boolean(user?.can_access_all_stores || isSuperAdmin);

    // Branch context state
    const [selectedBranchId, setSelectedBranchId] = useState(() => {
        if (currentStore?.id) {
            return String(currentStore.id);
        }
        if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const urlStoreId = urlParams.get('store_id');
            if (urlStoreId) return urlStoreId;
        }
        if (!canAccessAllStores && assignedStores.length > 0) {
            return String(assignedStores[0].id);
        }
        return (typeof window !== 'undefined' ? localStorage.getItem('admin_active_branch_id') : null) || 'all';
    });
    const [branchAnchorEl, setBranchAnchorEl] = useState(null);

    const handleSelectBranch = (branchId) => {
        setSelectedBranchId(branchId);
        if (canAccessAllStores) {
            localStorage.setItem('admin_active_branch_id', branchId);
            if (typeof window !== 'undefined') {
                const currentUrl = new URL(window.location.href);
                if (branchId === 'all') {
                    currentUrl.searchParams.delete('store_id');
                } else {
                    currentUrl.searchParams.set('store_id', branchId);
                }
                router.visit(currentUrl.pathname + currentUrl.search, { preserveState: false });
            }
        }
        setBranchAnchorEl(null);
    };

    const isSectionAuthorized = (section) => {
        if (!section.roles.includes(userRole)) return false;
        if (isSuperAdmin) return true;
        if (section.serviceSlug) {
            return assignedServices.includes(section.serviceSlug);
        }
        return true;
    };

    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const [newBookingAnchor, setNewBookingAnchor] = useState(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [quickAuthOpen, setQuickAuthOpen] = useState(false);
    const [quickBannerDismissed, setQuickBannerDismissed] = useState(() =>
        typeof window !== 'undefined' && sessionStorage.getItem('ww_quick_auth_dismissed') === '1'
    );
    const [mpinValue, setMpinValue] = useState('');
    const [mpinConfirm, setMpinConfirm] = useState('');
    const [quickAuthSaving, setQuickAuthSaving] = useState(false);
    const [quickAuthMsg, setQuickAuthMsg] = useState('');
    const [quickAuthErr, setQuickAuthErr] = useState('');
    const quickAuth = auth?.quick_auth || null;

    const handleSaveMpin = async (e) => {
        e.preventDefault();
        setQuickAuthErr('');
        setQuickAuthMsg('');
        setQuickAuthSaving(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/admin/quick-auth/mpin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrf,
                    Accept: 'application/json',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ mpin: mpinValue, mpin_confirmation: mpinConfirm }),
            });
            const payload = await res.json();
            if (!res.ok) {
                setQuickAuthErr(payload.message || 'Could not save 4-digit MPIN.');
                return;
            }
            setMpinValue('');
            setMpinConfirm('');
            setQuickAuthMsg('4-digit MPIN saved for quick unlock on this device.');
            router.reload({ only: ['auth'] });
        } catch {
            setQuickAuthErr('Network error while saving MPIN.');
        } finally {
            setQuickAuthSaving(false);
        }
    };

    const handleEnrollBiometric = async () => {
        setQuickAuthErr('');
        setQuickAuthMsg('');
        setQuickAuthSaving(true);
        try {
            await registerStaffBiometric();
            setQuickAuthMsg('Fingerprint / Face ID enrolled on this device.');
            router.reload({ only: ['auth'] });
        } catch (err) {
            setQuickAuthErr(err?.message || 'Biometric enrollment failed.');
        } finally {
            setQuickAuthSaving(false);
        }
    };

    const handleRemoveBiometric = async (credId) => {
        setQuickAuthErr('');
        setQuickAuthMsg('');
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            await fetch(`/admin/quick-auth/webauthn/${credId}`, {
                method: 'DELETE',
                headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                credentials: 'same-origin',
            });
            router.reload({ only: ['auth'] });
        } catch {
            setQuickAuthErr('Could not remove biometric device.');
        }
    };
    const [searchQuery, setSearchQuery] = useState('');

    // PWA Install state
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const [showIosInstallModal, setShowIosInstallModal] = useState(false);

    useEffect(() => {
        const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        setIsStandalone(isStandaloneMode);

        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setInstallPrompt(e);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    }, []);

    const handleInstallClick = async () => {
        if (installPrompt) {
            installPrompt.prompt();
            const { outcome } = await installPrompt.userChoice;
            if (outcome === 'accepted') {
                setInstallPrompt(null);
            }
        } else {
            setShowIosInstallModal(true);
        }
    };

    // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K) and Sidebar Collapse (Cmd+B / Ctrl+B)
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('admin_sidebar_collapsed') === 'true';
        }
        return false;
    });

    const toggleSidebarCollapsed = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                localStorage.setItem('admin_sidebar_collapsed', String(next));
            }
            return next;
        });
    };

    const currentDrawerWidth = sidebarCollapsed ? COLLAPSED_DRAWER_WIDTH : DRAWER_WIDTH;

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
                e.preventDefault();
                toggleSidebarCollapsed();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Initial state: expand any submenu whose child matches current URL or starts with basePath
    const [openSubmenus, setOpenSubmenus] = useState(() => {
        const initialState = {};
        MENU_SECTIONS.filter(isSectionAuthorized).forEach((section) => {
            section.items.forEach((item) => {
                if (item.children) {
                    const hasActiveChild = item.children.some(
                        (child) => url === child.path || (item.basePath && url.startsWith(item.basePath))
                    );
                    initialState[item.label] = hasActiveChild;
                }
            });
        });
        return initialState;
    });

    // Keep active submenu expanded when URL changes
    useEffect(() => {
        MENU_SECTIONS.filter(isSectionAuthorized).forEach((section) => {
            section.items.forEach((item) => {
                if (item.children) {
                    const hasActiveChild = item.children.some(
                        (child) => url === child.path || (item.basePath && url.startsWith(item.basePath))
                    );
                    if (hasActiveChild) {
                        setOpenSubmenus((prev) => ({ ...prev, [item.label]: true }));
                    }
                }
            });
        });
    }, [url]);

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const toggleSubmenu = (label) => {
        setOpenSubmenus((prev) => ({
            ...prev,
            [label]: !prev[label],
        }));
    };

    const handleProfileMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleProfileMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        handleProfileMenuClose();
        router.post('/admin/logout');
    };

    const getRoleBadge = () => {
        if (isSuperAdmin) {
            return { label: 'Super Admin', color: 'secondary' };
        }
        if (isAdmin) {
            return { label: 'Admin', color: 'primary' };
        }
        if (isManager) {
            return { label: 'Manager', color: 'info' };
        }
        return { label: rawRole || 'Staff', color: 'default' };
    };

    const roleBadge = getRoleBadge();

    // Total actionable bookings across all services
    const totalActiveBookings = (sidebar_counts?.bikes?.total || 0) + (sidebar_counts?.services_total || 0);

    // Build intelligent breadcrumbs based on URL & title
    const getBreadcrumbs = () => {
        const crumbs = [{ label: 'Console', path: '/admin/dashboard' }];
        if (url.startsWith('/admin/bikes')) {
            crumbs.push({ label: 'Fleet & Bikes', path: '/admin/bikes' });
            if (url.includes('/create')) crumbs.push({ label: 'Add Bike', path: null });
            else if (url.includes('/edit')) crumbs.push({ label: 'Edit Vehicle', path: null });
        } else if (url.startsWith('/admin/bookings')) {
            crumbs.push({ label: 'Bookings', path: '/admin/bookings' });
            if (url.includes('status=confirmed')) crumbs.push({ label: 'Pickups', path: null });
            else if (url.includes('status=handed_over')) crumbs.push({ label: 'Returns', path: null });
        } else if (url.startsWith('/admin/stores')) {
            crumbs.push({ label: 'Stores & Hubs', path: '/admin/stores' });
        } else if (url.startsWith('/admin/pricing')) {
            crumbs.push({ label: 'Pricing Rules', path: '/admin/pricing' });
        } else if (url.startsWith('/admin/coupons')) {
            crumbs.push({ label: 'Discount Coupons', path: '/admin/coupons' });
        } else if (url.startsWith('/admin/staff')) {
            crumbs.push({ label: 'Staff Team', path: '/admin/staff' });
        } else if (url.startsWith('/admin/settings')) {
            crumbs.push({ label: 'Branches & Settings', path: '/admin/settings' });
        } else if (url.startsWith('/admin/cabs')) {
            crumbs.push({ label: 'Cabs & Drivers', path: '/admin/cabs' });
        } else if (url.startsWith('/admin/services-hub')) {
            crumbs.push({ label: 'Stays & Experiences', path: '/admin/services-hub' });
        } else if (url.startsWith('/admin/growth')) {
            crumbs.push({ label: 'Customers & Promos', path: '/admin/growth' });
        } else if (url.startsWith('/admin/logs')) {
            crumbs.push({ label: 'System Logs & Alerts', path: '/admin/logs' });
        } else if (url.startsWith('/admin/services/')) {
            const parts = url.split('/');
            const serviceSlug = parts[3] || '';
            const serviceTitles = {
                two_wheelers: 'Two-Wheelers',
                taxi: 'Taxi & Cabs',
                boating: 'Backwater Boating',
                scuba: 'Scuba Diving',
                homestay: 'Coastal Homestays',
                guide: 'Travel Guide',
                tours: 'Tour Packages',
            };
            const sTitle = serviceTitles[serviceSlug] || 'Service';
            crumbs.push({ label: sTitle, path: `/admin/services/${serviceSlug}/bookings` });
            if (url.includes('/items')) crumbs.push({ label: 'Inventory Items', path: `/admin/services/${serviceSlug}/items` });
            else if (url.includes('/bookings/create')) crumbs.push({ label: 'New Counter Booking', path: null });
            else if (url.includes('/bookings')) crumbs.push({ label: 'Bookings', path: `/admin/services/${serviceSlug}/bookings` });
        } else if (url.startsWith('/admin/reports')) {
            crumbs.push({ label: 'Reports & Analytics', path: '/admin/reports' });
        } else if (url === '/admin/dashboard' || url === '/admin') {
            crumbs.push({ label: 'Dashboard', path: null });
        }
        return crumbs;
    };

    const breadcrumbs = getBreadcrumbs();

    // Palette & Tokens for Professional Tool Design
    const sidebarBg = isDark ? '#0B0F19' : '#FFFFFF';
    const sidebarBorder = isDark ? '#1F2937' : '#E2E8F0';
    const subheaderColor = isDark ? '#64748B' : '#64748B';
    const parentInactiveColor = isDark ? '#94A3B8' : '#475569';
    const parentActiveColor = isDark ? '#F8FAFC' : '#0F172A';
    const parentHoverBg = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)';
    const childActiveColor = isDark ? '#FBBF24' : '#B45309';
    const childInactiveColor = isDark ? '#94A3B8' : '#64748B';
    const childActiveBg = isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.1)';
    const childHoverBg = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)';
    const footerBg = isDark ? '#0F172A' : '#F8FAFC';

    // Quick booking service items for the + New Booking dropdown
    const quickBookingServices = [
        { label: 'Two-Wheeler Rental', slug: 'two_wheelers', icon: <TwoWheelerIcon fontSize="small" /> },
        { label: 'Taxi & Cab Fleet', slug: 'taxi', icon: <LocalTaxiIcon fontSize="small" /> },
        { label: 'Backwater Boating', slug: 'boating', icon: <DirectionsBoatIcon fontSize="small" /> },
        { label: 'Netrani Scuba Diving', slug: 'scuba', icon: <ScubaDivingIcon fontSize="small" /> },
        { label: 'Coastal Homestay', slug: 'homestay', icon: <HomeWorkIcon fontSize="small" /> },
        { label: 'Travel Guide Trail', slug: 'guide', icon: <ExploreIcon fontSize="small" /> },
        { label: 'Tour Package', slug: 'tours', icon: <LuggageIcon fontSize="small" /> },
    ].filter(s => userRole === 'super_admin' || assignedServices.includes(s.slug));

    // Command palette search quick links
    const commandLinks = [
        { label: 'Dashboard & Live Operations', path: '/admin/dashboard', icon: <DashboardIcon fontSize="small" /> },
        { label: 'Visual Dispatch & Schedule Board', path: '/admin/dispatch', icon: <CalendarMonthIcon fontSize="small" /> },
        { label: 'Two-Wheeler Bookings', path: '/admin/bookings', icon: <ReceiptLongIcon fontSize="small" /> },
        { label: '+ New Two-Wheeler Rental', path: '/admin/services/two_wheelers/bookings/create', icon: <AddIcon fontSize="small" /> },
        { label: 'Taxi & Cab Bookings', path: '/admin/services/taxi/bookings', icon: <LocalTaxiIcon fontSize="small" /> },
        { label: 'Boating Cruises & Safaris', path: '/admin/services/boating/bookings', icon: <DirectionsBoatIcon fontSize="small" /> },
        { label: 'Netrani Scuba Batches', path: '/admin/services/scuba/bookings', icon: <ScubaDivingIcon fontSize="small" /> },
        { label: 'Coastal Homestay Rooms', path: '/admin/services/homestay/bookings', icon: <HomeWorkIcon fontSize="small" /> },
        { label: 'Local Guides & Trails', path: '/admin/services/guide/bookings', icon: <ExploreIcon fontSize="small" /> },
        { label: 'Tour Packages & Circuits', path: '/admin/services/tours/bookings', icon: <LuggageIcon fontSize="small" /> },
        { label: 'Staff Management & Access', path: '/admin/staff', icon: <BadgeIcon fontSize="small" /> },
        { label: 'Business Reports & Analytics', path: '/admin/reports', icon: <AssessmentIcon fontSize="small" /> },
    ].filter(link => searchQuery ? link.label.toLowerCase().includes(searchQuery.toLowerCase()) : true);

    const drawerContent = (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: sidebarBg, color: parentActiveColor }}>
            {/* Header Brand Workspace Header */}
            <Box
                sx={{
                    p: sidebarCollapsed ? 1.25 : 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sidebarCollapsed ? 'center' : 'space-between',
                    borderBottom: `1px solid ${sidebarBorder}`,
                    minHeight: 58,
                }}
            >
                {!sidebarCollapsed && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                        <Box
                            sx={{
                                width: 34,
                                height: 34,
                                bgcolor: isDark ? 'background.paper' : 'grey.900',
                                color: 'warning.main',
                                borderRadius: '9px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                                flexShrink: 0,
                            }}
                        >
                            <ElectricBoltIcon sx={{ fontSize: 18 }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.02em', color: 'text.primary' }}>
                                GK WhizWheel
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={0.6} sx={{ mt: 0.2 }}>
                                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'success.main', boxShadow: (t) => `0 0 6px ${t.palette.success.main}` }} />
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.66rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                    Ops Console
                                </Typography>
                            </Stack>
                        </Box>
                    </Box>
                )}
                <Tooltip title={sidebarCollapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'} placement="right">
                    <IconButton
                        size="small"
                        onClick={toggleSidebarCollapsed}
                        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        sx={{
                            display: { xs: 'none', md: 'inline-flex' },
                            color: 'text.secondary',
                            border: `1px solid ${sidebarBorder}`,
                            borderRadius: 1.5,
                            p: 0.5,
                            '&:hover': {
                                color: 'warning.main',
                                borderColor: 'warning.main',
                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.08)',
                            },
                        }}
                    >
                        {sidebarCollapsed ? <ChevronRightIcon sx={{ fontSize: 18 }} /> : <ChevronLeftIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                </Tooltip>
            </Box>

            {/* Quick Command Trigger in Sidebar */}
            {!sidebarCollapsed && (
                <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Box
                        onClick={() => setSearchOpen(true)}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            px: 1.2,
                            py: 0.7,
                            borderRadius: 1.8,
                            border: `1px solid ${sidebarBorder}`,
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC',
                            color: 'text.secondary',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            '&:hover': {
                                borderColor: 'warning.main',
                                color: 'text.primary',
                            },
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SearchIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                            <Typography sx={{ fontSize: '0.78rem', fontWeight: 500 }}>Quick Jump...</Typography>
                        </Box>
                        <Typography sx={{ fontSize: '0.66rem', fontWeight: 800, bgcolor: isDark ? '#1E293B' : '#E2E8F0', px: 0.6, py: 0.1, borderRadius: 1 }}>
                            ⌘K
                        </Typography>
                    </Box>
                </Box>
            )}

            {/* Navigation Lists */}
            <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 1 }}>
                {MENU_SECTIONS.filter(isSectionAuthorized).map((section) => {
                    return (
                        <Box key={section.title} sx={{ mb: sidebarCollapsed ? 1 : 1.4 }}>
                            {!sidebarCollapsed && (
                                <Box sx={{ display: 'flex', alignItems: 'center', px: 2.2, py: 0.4 }}>
                                    <Typography
                                        sx={{
                                            color: subheaderColor,
                                            fontSize: '0.66rem',
                                            fontWeight: 800,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.08em',
                                        }}
                                    >
                                        {section.title}
                                    </Typography>
                                </Box>
                            )}
                            <List dense disablePadding>
                                {section.items
                                    .filter((item) => {
                                        if (!item.roles.includes(userRole)) return false;
                                        if (isSuperAdmin) return true;
                                        if (item.serviceSlug && !assignedServices.includes(item.serviceSlug)) return false;
                                        if (item.anyServiceSlugs && !item.anyServiceSlugs.some((slug) => assignedServices.includes(slug))) return false;
                                        return true;
                                    })
                                    .map((item) => {
                                        const itemCount = getCountForItem(item.label, section.serviceSlug, sidebar_counts);

                                        // 1. If item has subpages/children -> Render as Collapsible Tree
                                        if (item.children && item.children.length > 0) {
                                            const visibleChildren = item.children.filter((child) => child.roles.includes(userRole));
                                            if (visibleChildren.length === 0) return null;

                                            const isParentActive = visibleChildren.some((child) =>
                                                child.path.includes('?')
                                                    ? url === child.path
                                                    : url === child.path || (item.basePath && url.startsWith(item.basePath))
                                            );
                                            const isOpen = Boolean(openSubmenus[item.label]);

                                            return (
                                                <React.Fragment key={item.label}>
                                                    <ListItem disablePadding sx={{ px: 1.2, py: 0.15 }}>
                                                        <ListItemButton
                                                            onClick={() => toggleSubmenu(item.label)}
                                                            sx={{
                                                                borderRadius: 1.8,
                                                                py: 0.8,
                                                                px: 1.2,
                                                                color: isParentActive ? parentActiveColor : parentInactiveColor,
                                                                bgcolor: isParentActive ? (isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)') : 'transparent',
                                                                borderLeft: isParentActive ? '3px solid #F59E0B' : '3px solid transparent',
                                                                '&:hover': {
                                                                    bgcolor: parentHoverBg,
                                                                    color: parentActiveColor,
                                                                },
                                                            }}
                                                        >
                                                            <ListItemIcon
                                                                sx={{
                                                                    minWidth: 32,
                                                                    color: isParentActive ? '#F59E0B' : parentInactiveColor,
                                                                }}
                                                            >
                                                                {item.icon}
                                                            </ListItemIcon>
                                                            <ListItemText
                                                                primary={item.label}
                                                                primaryTypographyProps={{
                                                                    fontSize: '0.84rem',
                                                                    fontWeight: isParentActive ? 700 : 500,
                                                                    color: isParentActive ? parentActiveColor : parentInactiveColor,
                                                                }}
                                                            />
                                                            {/* Count Badge on Parent Menu */}
                                                            {itemCount > 0 && (
                                                                <Box
                                                                    sx={{
                                                                        px: 0.8,
                                                                        py: 0.15,
                                                                        borderRadius: 10,
                                                                        fontSize: '0.68rem',
                                                                        fontWeight: 800,
                                                                        lineHeight: 1.2,
                                                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.14)',
                                                                        color: isDark ? '#FBBF24' : '#B45309',
                                                                        border: isDark ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid rgba(245, 158, 11, 0.25)',
                                                                        mr: 0.6,
                                                                        minWidth: 20,
                                                                        textAlign: 'center',
                                                                    }}
                                                                >
                                                                    {itemCount}
                                                                </Box>
                                                            )}
                                                            {isOpen ? (
                                                                <ExpandLessIcon sx={{ fontSize: '1.1rem', color: isParentActive ? '#F59E0B' : parentInactiveColor }} />
                                                            ) : (
                                                                <ExpandMoreIcon sx={{ fontSize: '1.1rem', color: parentInactiveColor }} />
                                                            )}
                                                        </ListItemButton>
                                                    </ListItem>

                                                    {/* Subpages Collapse with Vertical Guide Rail */}
                                                    <Collapse in={isOpen} timeout="auto" unmountOnExit>
                                                        <Box
                                                            sx={{
                                                                ml: 3.5,
                                                                pl: 1,
                                                                pr: 1.2,
                                                                py: 0.4,
                                                                borderLeft: `1.5px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
                                                            }}
                                                        >
                                                            {visibleChildren.map((child) => {
                                                                const isChildActive = child.path.includes('?')
                                                                    ? url === child.path
                                                                    : url === child.path || (child.path !== '/admin/dashboard' && url.startsWith(child.path) && !url.includes('?'));

                                                                const childCount = getCountForItem(child.label, section.serviceSlug, sidebar_counts);

                                                                return (
                                                                    <ListItemButton
                                                                        key={child.label}
                                                                        component={Link}
                                                                        href={child.path}
                                                                        selected={isChildActive}
                                                                        onClick={() => setMobileOpen(false)}
                                                                        sx={{
                                                                            borderRadius: 1.5,
                                                                            py: 0.65,
                                                                            px: 1.2,
                                                                            mb: 0.2,
                                                                            color: isChildActive ? childActiveColor : childInactiveColor,
                                                                            bgcolor: isChildActive ? childActiveBg : 'transparent',
                                                                            '&:hover': {
                                                                                bgcolor: childHoverBg,
                                                                                color: childActiveColor,
                                                                            },
                                                                            '&.Mui-selected': {
                                                                                bgcolor: childActiveBg,
                                                                                color: childActiveColor,
                                                                                '&:hover': {
                                                                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.16)',
                                                                                },
                                                                            },
                                                                        }}
                                                                    >
                                                                        <Box
                                                                            sx={{
                                                                                width: 5,
                                                                                height: 5,
                                                                                borderRadius: '50%',
                                                                                bgcolor: isChildActive ? '#F59E0B' : (isDark ? '#475569' : '#CBD5E1'),
                                                                                mr: 1.4,
                                                                                flexShrink: 0,
                                                                                boxShadow: isChildActive ? '0 0 6px #F59E0B' : 'none',
                                                                            }}
                                                                        />
                                                                        <ListItemText
                                                                            primary={child.label}
                                                                            primaryTypographyProps={{
                                                                                fontSize: '0.8rem',
                                                                                fontWeight: isChildActive ? 700 : 500,
                                                                                color: isChildActive ? childActiveColor : childInactiveColor,
                                                                            }}
                                                                        />
                                                                        {childCount > 0 && (
                                                                            <Box
                                                                                sx={{
                                                                                    px: 0.6,
                                                                                    py: 0.1,
                                                                                    borderRadius: 10,
                                                                                    fontSize: '0.64rem',
                                                                                    fontWeight: 800,
                                                                                    lineHeight: 1.2,
                                                                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.12)',
                                                                                    color: isDark ? '#FBBF24' : '#B45309',
                                                                                    ml: 'auto',
                                                                                    flexShrink: 0,
                                                                                }}
                                                                            >
                                                                                {childCount}
                                                                            </Box>
                                                                        )}
                                                                    </ListItemButton>
                                                                );
                                                            })}
                                                        </Box>
                                                    </Collapse>
                                                </React.Fragment>
                                            );
                                        }

                                        // 2. Direct Single Link
                                        const isCurrent = url === item.path || (item.path !== '/admin/dashboard' && url.startsWith(item.path));
                                        const navButton = (
                                            <ListItemButton
                                                component={Link}
                                                href={item.path}
                                                selected={isCurrent}
                                                onClick={() => setMobileOpen(false)}
                                                sx={{
                                                    position: 'relative',
                                                    borderRadius: 1.8,
                                                    py: 0.85,
                                                    px: sidebarCollapsed ? 0 : 1.4,
                                                    justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                                                    color: isCurrent ? (isDark ? '#FFFFFF' : '#0F172A') : parentInactiveColor,
                                                    bgcolor: isCurrent ? 'rgba(245, 158, 11, 0.1)' : 'transparent',
                                                    '&::before': isCurrent
                                                        ? {
                                                              content: '""',
                                                              position: 'absolute',
                                                              left: 0,
                                                              top: '50%',
                                                              transform: 'translateY(-50%)',
                                                              width: 4,
                                                              height: 20,
                                                              borderRadius: '0 9999px 9999px 0',
                                                              bgcolor: '#F59E0B',
                                                          }
                                                        : undefined,
                                                    '&:hover': {
                                                        bgcolor: parentHoverBg,
                                                        color: parentActiveColor,
                                                    },
                                                    '&.Mui-selected': {
                                                        bgcolor: 'rgba(245, 158, 11, 0.1)',
                                                        color: isDark ? '#FFFFFF' : '#0F172A',
                                                    },
                                                    '&.Mui-selected:hover': {
                                                        bgcolor: 'rgba(245, 158, 11, 0.15)',
                                                    },
                                                }}
                                            >
                                                <ListItemIcon
                                                    sx={{
                                                        minWidth: sidebarCollapsed ? 0 : 32,
                                                        justifyContent: 'center',
                                                        color: isCurrent ? '#F59E0B' : parentInactiveColor,
                                                    }}
                                                >
                                                    {item.icon}
                                                </ListItemIcon>
                                                {!sidebarCollapsed && (
                                                    <>
                                                        <ListItemText
                                                            primary={item.label}
                                                            primaryTypographyProps={{
                                                                fontSize: '0.84rem',
                                                                fontWeight: isCurrent ? 600 : 500,
                                                                color: isCurrent ? (isDark ? '#FFFFFF' : '#0F172A') : parentInactiveColor,
                                                            }}
                                                        />
                                                        {itemCount > 0 && (
                                                            <Box
                                                                sx={{
                                                                    px: 0.8,
                                                                    py: 0.15,
                                                                    borderRadius: 10,
                                                                    fontSize: '0.68rem',
                                                                    fontWeight: 800,
                                                                    lineHeight: 1.2,
                                                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.14)',
                                                                    color: isDark ? '#FBBF24' : '#B45309',
                                                                    border: isDark ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid rgba(245, 158, 11, 0.25)',
                                                                    ml: 'auto',
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                {itemCount}
                                                            </Box>
                                                        )}
                                                    </>
                                                )}
                                            </ListItemButton>
                                        );

                                        return (
                                            <ListItem key={item.label} disablePadding sx={{ px: sidebarCollapsed ? 1 : 1.2, py: 0.15 }}>
                                                {sidebarCollapsed ? (
                                                    <Tooltip
                                                        title={itemCount > 0 ? `${item.label} (${itemCount})` : item.label}
                                                        placement="right"
                                                    >
                                                        {navButton}
                                                    </Tooltip>
                                                ) : (
                                                    navButton
                                                )}
                                            </ListItem>
                                        );
                                    })}
                            </List>
                        </Box>
                    );
                })}
            </Box>

            {/* Sidebar User Footer */}
            <Divider sx={{ borderColor: sidebarBorder }} />
            <Box
                sx={{
                    p: sidebarCollapsed ? 1.2 : 1.8,
                    bgcolor: footerBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                    gap: sidebarCollapsed ? 0 : 1.5,
                }}
            >
                <Avatar
                    sx={{
                        bgcolor: isDark ? 'background.paper' : 'grey.900',
                        color: 'warning.main',
                        width: 34,
                        height: 34,
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                    }}
                >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </Avatar>
                {!sidebarCollapsed && (
                    <>
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, fontSize: '0.82rem', color: 'text.primary' }}>
                                {user?.name || 'Administrator'}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                                {roleBadge.label}
                            </Typography>
                        </Box>
                        <Tooltip title="Sign Out">
                            <IconButton
                                size="small"
                                onClick={handleLogout}
                                sx={{
                                    color: 'error.main',
                                    bgcolor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.08)',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(239, 68, 68, 0.25)' : 'rgba(239, 68, 68, 0.18)',
                                    },
                                }}
                            >
                                <LogoutIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                        </Tooltip>
                    </>
                )}
            </Box>
        </Box>
    );

    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default', overflowX: 'hidden', maxWidth: '100%' }}>
            <CssBaseline />

            {/* Top Professional Tool AppBar */}
            <AppBar
                position="fixed"
                elevation={0}
                sx={{
                    width: { md: `calc(100% - ${currentDrawerWidth}px)` },
                    ml: { md: `${currentDrawerWidth}px` },
                    transition: 'width 200ms cubic-bezier(0.4, 0, 0.2, 1), margin-left 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                    bgcolor: isDark ? 'rgba(11, 15, 25, 0.85)' : 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(16px)',
                    color: 'text.primary',
                    borderBottom: '1px solid',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)',
                    boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.02)',
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                }}
            >
                <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 1, sm: 2, md: 2.5 }, minHeight: { xs: '54px !important', sm: '58px !important' }, height: { xs: 54, sm: 58 } }}>
                    {/* Left: Mobile Toggle & Dynamic Breadcrumbs */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1.5 }, minWidth: 0 }}>
                        <IconButton
                            color="inherit"
                            aria-label="open drawer"
                            edge="start"
                            onClick={handleDrawerToggle}
                            sx={{ display: { md: 'none' }, p: { xs: 0.8, sm: 1 } }}
                        >
                            <MenuIcon />
                        </IconButton>

                        <Box sx={{ minWidth: 0 }}>
                            <Breadcrumbs
                                separator={<NavigateNextIcon sx={{ fontSize: '0.8rem', color: 'text.disabled' }} />}
                                sx={{ display: { xs: 'none', sm: 'flex' } }}
                            >
                                {breadcrumbs.map((crumb, idx) => {
                                    const isLast = idx === breadcrumbs.length - 1;
                                    return isLast ? (
                                        <Typography
                                            key={crumb.label}
                                            variant="caption"
                                            sx={{
                                                color: isDark ? '#FBBF24' : '#B45309',
                                                fontWeight: 800,
                                                fontSize: '0.74rem',
                                            }}
                                        >
                                            {crumb.label}
                                        </Typography>
                                    ) : (
                                        <Typography
                                            key={crumb.label}
                                            component={crumb.path ? Link : 'span'}
                                            href={crumb.path || undefined}
                                            variant="caption"
                                            sx={{
                                                color: 'text.secondary',
                                                textDecoration: 'none',
                                                fontSize: '0.74rem',
                                                fontWeight: 600,
                                                '&:hover': crumb.path ? { color: 'text.primary', textDecoration: 'underline' } : {},
                                            }}
                                        >
                                            {crumb.label}
                                        </Typography>
                                    );
                                })}
                            </Breadcrumbs>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                                <Typography
                                    variant="subtitle1"
                                    noWrap
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: { xs: '0.85rem', sm: '1.05rem' },
                                        lineHeight: 1.2,
                                        color: 'text.primary',
                                        maxWidth: { xs: 140, sm: 220, md: 350, lg: 'none' },
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {title || 'Operations Console'}
                                </Typography>
                                <Chip
                                    size="small"
                                    label={roleBadge.label}
                                    color={roleBadge.color}
                                    sx={{
                                        display: { xs: 'none', sm: 'inline-flex' },
                                        height: 20,
                                        fontSize: '0.66rem',
                                        fontWeight: 800,
                                        letterSpacing: '0.04em',
                                    }}
                                />
                            </Box>
                        </Box>
                    </Box>

                    {/* Branch Context Switcher (SuperAdmin can switch; Admin/Manager scoped) */}
                    <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
                        {canAccessAllStores ? (
                            <>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={(e) => setBranchAnchorEl(e.currentTarget)}
                                    startIcon={<StoreIcon sx={{ fontSize: 16, color: '#F59E0B' }} />}
                                    endIcon={<ArrowDropDownIcon sx={{ fontSize: 16 }} />}
                                    sx={{
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        fontSize: '0.78rem',
                                        py: 0.5,
                                        px: 1.5,
                                        borderColor: isDark ? 'rgba(245, 158, 11, 0.4)' : '#CBD5E1',
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB',
                                        color: isDark ? '#FBBF24' : '#B45309',
                                        '&:hover': {
                                            borderColor: '#F59E0B',
                                            bgcolor: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
                                        },
                                    }}
                                >
                                    {selectedBranchId === 'all'
                                        ? 'All Branches'
                                        : publicBranches.find((b) => String(b.id) === String(selectedBranchId))?.name || 'All Branches'}
                                </Button>
                                <Menu
                                    anchorEl={branchAnchorEl}
                                    open={Boolean(branchAnchorEl)}
                                    onClose={() => setBranchAnchorEl(null)}
                                    PaperProps={{
                                        sx: { minWidth: 260, borderRadius: 2.5, p: 0.5 },
                                    }}
                                >
                                    <MenuItem
                                        selected={selectedBranchId === 'all'}
                                        onClick={() => handleSelectBranch('all')}
                                        sx={{ borderRadius: 1.5, fontSize: '0.82rem', fontWeight: 700, gap: 1 }}
                                    >
                                        <ListItemIcon sx={{ minWidth: 26 }}>
                                            <StoreIcon fontSize="small" sx={{ color: '#F59E0B' }} />
                                        </ListItemIcon>
                                        All Branches (Global Overview)
                                    </MenuItem>
                                    <Divider sx={{ my: 0.5 }} />
                                    {publicBranches.map((branch) => (
                                        <MenuItem
                                            key={branch.id}
                                            selected={String(selectedBranchId) === String(branch.id)}
                                            onClick={() => handleSelectBranch(String(branch.id))}
                                            sx={{ borderRadius: 1.5, fontSize: '0.82rem', fontWeight: 600, gap: 1 }}
                                        >
                                            <ListItemIcon sx={{ minWidth: 26 }}>
                                                <PlaceIcon fontSize="small" sx={{ color: '#0284C7' }} />
                                            </ListItemIcon>
                                            {branch.public_name || branch.name}
                                        </MenuItem>
                                    ))}
                                </Menu>
                            </>
                        ) : (
                            <Tooltip title="Your operations are scoped to your assigned branch">
                                <Chip
                                    icon={<PlaceIcon sx={{ fontSize: '15px !important', color: '#0284C7 !important' }} />}
                                    size="small"
                                    label={assignedStores[0]?.name || (publicBranches[0]?.name ?? 'Assigned Branch')}
                                    sx={{
                                        height: 28,
                                        fontSize: '0.76rem',
                                        fontWeight: 700,
                                        bgcolor: isDark ? 'rgba(2, 132, 199, 0.12)' : '#F0F9FF',
                                        color: isDark ? '#7DD3FC' : '#0369A1',
                                        border: '1px solid rgba(2, 132, 199, 0.35)',
                                    }}
                                />
                            </Tooltip>
                        )}
                    </Box>

                    {/* Center: Interactive Search Trigger for Tool Feel */}
                    <Box
                        onClick={() => setSearchOpen(true)}
                        sx={{
                            display: { xs: 'none', lg: 'flex' },
                            alignItems: 'center',
                            gap: 1.5,
                            px: 1.8,
                            py: 0.6,
                            borderRadius: 2,
                            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0'}`,
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8FAFC',
                            color: 'text.secondary',
                            cursor: 'pointer',
                            minWidth: 260,
                            transition: 'all 0.15s ease',
                            '&:hover': {
                                borderColor: 'warning.main',
                                bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
                            },
                        }}
                    >
                        <SearchIcon sx={{ fontSize: 16 }} />
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 500, flexGrow: 1 }}>
                            Search bookings, fleet, guests...
                        </Typography>
                        <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, bgcolor: isDark ? '#1E293B' : '#E2E8F0', px: 0.7, py: 0.15, borderRadius: 1 }}>
                            ⌘K
                        </Typography>
                    </Box>

                    {/* Right Controls & Quick Actions */}
                    <Stack direction="row" spacing={{ xs: 0.5, sm: 1 }} alignItems="center">
                        {/* Compact Mobile Branch Pill */}
                        {canAccessAllStores && (
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={(e) => setBranchAnchorEl(e.currentTarget)}
                                endIcon={<ArrowDropDownIcon sx={{ fontSize: 14, ml: -0.5 }} />}
                                sx={{
                                    display: { xs: 'inline-flex', md: 'none' },
                                    borderRadius: 99,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: '0.7rem',
                                    py: 0.35,
                                    px: 1,
                                    minWidth: 0,
                                    borderColor: isDark ? 'rgba(245, 158, 11, 0.4)' : '#CBD5E1',
                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB',
                                    color: isDark ? '#FBBF24' : '#B45309',
                                }}
                            >
                                {selectedBranchId === 'all'
                                    ? 'All'
                                    : ((publicBranches.find((b) => String(b.id) === String(selectedBranchId))?.city ||
                                        publicBranches.find((b) => String(b.id) === String(selectedBranchId))?.name ||
                                        'Hub').replace(/\s+Hub$/i, ''))}
                            </Button>
                        )}
                        {/* Quick Ground Scanner Button (Hidden on Mobile because Scan Pass is in bottom navigation) */}
                        <Button
                            component={Link}
                            href="/admin/check-in"
                            variant="outlined"
                            size="small"
                            startIcon={<QrCodeScannerIcon sx={{ fontSize: 18 }} />}
                            sx={{
                                display: { xs: 'none', md: 'inline-flex' },
                                borderRadius: 1.8,
                                fontWeight: 800,
                                textTransform: 'none',
                                fontSize: '0.78rem',
                                color: isDark ? '#34D399' : '#059669',
                                borderColor: isDark ? 'rgba(52, 211, 153, 0.4)' : 'rgba(16, 185, 129, 0.4)',
                                bgcolor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5',
                                '&:hover': {
                                    bgcolor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5',
                                    borderColor: 'success.main',
                                },
                            }}
                        >
                            Scan Pass
                        </Button>

                        {/* Quick 1-Click New Booking Button - Desktop */}
                        <Button
                            variant="contained"
                            color="secondary"
                            size="small"
                            startIcon={<AddIcon />}
                            endIcon={<ArrowDropDownIcon />}
                            onClick={(e) => setNewBookingAnchor(e.currentTarget)}
                            sx={{
                                display: { xs: 'none', md: 'inline-flex' },
                                borderRadius: 1.8,
                                fontWeight: 800,
                                textTransform: 'none',
                                fontSize: '0.78rem',
                                px: 1.6,
                                py: 0.6,
                                boxShadow: 'none',
                                '&:hover': {
                                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                                },
                            }}
                        >
                            New Booking
                        </Button>

                        {/* Quick 1-Click New Booking Button - Mobile Icon */}
                        <Tooltip title="New Offline Reservation">
                            <IconButton
                                size="small"
                                onClick={(e) => setNewBookingAnchor(e.currentTarget)}
                                sx={{
                                    display: { xs: 'inline-flex', md: 'none' },
                                    width: 36,
                                    height: 36,
                                    bgcolor: isDark ? '#F59E0B' : '#0F172A',
                                    color: isDark ? '#0F172A' : '#FFFFFF',
                                    borderRadius: 2,
                                    '&:hover': { bgcolor: isDark ? '#D97706' : '#1E293B' },
                                }}
                            >
                                <AddIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Tooltip>

                        <Menu
                            anchorEl={newBookingAnchor}
                            open={Boolean(newBookingAnchor)}
                            onClose={() => setNewBookingAnchor(null)}
                            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                            PaperProps={{
                                sx: { width: 230, p: 0.5, borderRadius: 2.5 },
                            }}
                        >
                            <Typography variant="caption" sx={{ px: 1.5, py: 0.5, display: 'block', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase' }}>
                                Counter Reservation
                            </Typography>
                            {quickBookingServices.map((srv) => (
                                <MenuItem
                                    key={srv.slug}
                                    component={Link}
                                    href={`/admin/services/${srv.slug}/bookings/create`}
                                    onClick={() => setNewBookingAnchor(null)}
                                    sx={{ borderRadius: 1.5, gap: 1.2, py: 0.9, fontSize: '0.82rem', fontWeight: 600 }}
                                >
                                    <ListItemIcon sx={{ minWidth: 26, color: 'warning.main' }}>
                                        {srv.icon}
                                    </ListItemIcon>
                                    {srv.label}
                                </MenuItem>
                            ))}
                        </Menu>

                        {/* Notifications Bell with Total Unread Count (Desktop >= md) */}
                        <Tooltip title={`${totalActiveBookings} Active Reservations`}>
                            <IconButton
                                component={Link}
                                href="/admin/bookings"
                                size="small"
                                sx={{
                                    display: { xs: 'none', md: 'inline-flex' },
                                    color: 'text.secondary',
                                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'action.hover',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'action.selected',
                                        color: 'warning.main',
                                    },
                                }}
                            >
                                <MuiBadge
                                    badgeContent={totalActiveBookings}
                                    color="secondary"
                                    sx={{
                                        '& .MuiBadge-badge': {
                                            fontSize: '0.65rem',
                                            height: 16,
                                            minWidth: 16,
                                            fontWeight: 900,
                                        },
                                    }}
                                >
                                    <NotificationsNoneIcon sx={{ fontSize: 19 }} />
                                </MuiBadge>
                            </IconButton>
                        </Tooltip>

                        {/* Customer Live Portal Link (Desktop >= md) */}
                        <Tooltip title="Preview Live Guest Website">
                            <IconButton
                                component={Link}
                                href="/"
                                size="small"
                                sx={{
                                    display: { xs: 'none', md: 'inline-flex' },
                                    color: 'text.secondary',
                                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'action.hover',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'action.selected',
                                        color: 'primary.main',
                                    },
                                }}
                            >
                                <OpenInNewIcon sx={{ fontSize: 17 }} />
                            </IconButton>
                        </Tooltip>

                        {/* Dark / Light Mode Toggle (Desktop >= md) */}
                        <Tooltip title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
                            <IconButton
                                onClick={toggleColorMode}
                                size="small"
                                sx={{
                                    display: { xs: 'none', md: 'inline-flex' },
                                    color: isDark ? '#F59E0B' : 'text.secondary',
                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'action.hover',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : 'action.selected',
                                    },
                                }}
                            >
                                {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
                            </IconButton>
                        </Tooltip>

                        {/* User Profile Avatar with Menu (Desktop >= md) */}
                        <IconButton onClick={handleProfileMenuOpen} size="small" sx={{ p: 0.3, display: { xs: 'none', md: 'inline-flex' } }}>
                            <MuiBadge
                                overlap="circular"
                                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                variant="dot"
                                sx={{
                                    '& .MuiBadge-badge': {
                                        bgcolor: 'success.main',
                                        color: 'success.main',
                                        boxShadow: (t) => `0 0 0 2px ${t.palette.background.paper}`,
                                    },
                                }}
                            >
                                <Avatar
                                    sx={{
                                        width: 32,
                                        height: 32,
                                        bgcolor: isDark ? 'background.paper' : 'grey.900',
                                        color: 'warning.main',
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        border: '1px solid rgba(245, 158, 11, 0.4)',
                                    }}
                                >
                                    {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                                </Avatar>
                            </MuiBadge>
                        </IconButton>

                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={handleProfileMenuClose}
                            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                            PaperProps={{
                                sx: { width: 240, p: 1, borderRadius: 3 },
                            }}
                        >
                            <Box sx={{ px: 1.5, py: 1 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                                    {user?.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                    {user?.email || user?.phone}
                                </Typography>
                                <Chip
                                    label={roleBadge.label}
                                    color={roleBadge.color}
                                    size="small"
                                    sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800, mt: 0.5 }}
                                />
                            </Box>
                            <Divider sx={{ my: 1 }} />
                            <MenuItem onClick={() => { handleProfileMenuClose(); setQuickAuthOpen(true); }}>
                                <ListItemIcon>
                                    <FingerprintIcon fontSize="small" color="primary" />
                                </ListItemIcon>
                                Quick Unlock (MPIN &amp; Face ID)
                            </MenuItem>
                            <MenuItem onClick={() => { handleProfileMenuClose(); toggleColorMode(); }}>
                                <ListItemIcon>
                                    {isDark ? <LightModeIcon fontSize="small" sx={{ color: 'warning.main' }} /> : <DarkModeIcon fontSize="small" />}
                                </ListItemIcon>
                                {isDark ? 'Light Theme' : 'Dark Theme'}
                            </MenuItem>
                            <MenuItem component={Link} href="/" onClick={handleProfileMenuClose}>
                                <ListItemIcon>
                                    <OpenInNewIcon fontSize="small" />
                                </ListItemIcon>
                                Live Guest Website
                            </MenuItem>
                            {!isStandalone && Boolean(installPrompt) && (
                                <MenuItem onClick={() => { handleProfileMenuClose(); handleInstallClick(); }}>
                                    <ListItemIcon>
                                        <InstallMobileIcon fontSize="small" sx={{ color: 'warning.main' }} />
                                    </ListItemIcon>
                                    Install Ops Mobile App
                                </MenuItem>
                            )}
                            <Divider sx={{ my: 1 }} />
                            <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                                <ListItemIcon sx={{ color: 'error.main' }}>
                                    <LogoutIcon fontSize="small" />
                                </ListItemIcon>
                                Sign Out
                            </MenuItem>
                        </Menu>
                    </Stack>
                </Toolbar>
            </AppBar>

            {/* Sidebar Drawers */}
            <Box
                component="nav"
                sx={{
                    width: { md: currentDrawerWidth },
                    flexShrink: { md: 0 },
                    transition: 'width 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}
                aria-label="admin navigation"
            >
                {/* Mobile Drawer */}
                <Drawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{ keepMounted: true }}
                    sx={{
                        display: { xs: 'block', md: 'none' },
                        '& .MuiDrawer-paper': {
                            boxSizing: 'border-box',
                            width: DRAWER_WIDTH,
                            border: 'none',
                            bgcolor: sidebarBg,
                        },
                    }}
                >
                    {drawerContent}
                </Drawer>

                {/* Desktop Permanent Drawer */}
                <Drawer
                    variant="permanent"
                    sx={{
                        display: { xs: 'none', md: 'block' },
                        '& .MuiDrawer-paper': {
                            boxSizing: 'border-box',
                            width: currentDrawerWidth,
                            overflowX: 'hidden',
                            transition: 'width 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                            borderRight: `1px solid ${sidebarBorder}`,
                            borderTop: 'none',
                            borderBottom: 'none',
                            borderLeft: 'none',
                            bgcolor: sidebarBg,
                        },
                    }}
                    open
                >
                    {drawerContent}
                </Drawer>
            </Box>

            {/* Main Content Area */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: { xs: 1.5, sm: 2.5, md: 3 },
                    pb: { xs: 12, sm: 12, md: 4 },
                    width: { xs: '100%', md: `calc(100% - ${currentDrawerWidth}px)` },
                    transition: 'width 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                    maxWidth: '100%',
                    overflowX: 'hidden',
                    mt: { xs: '54px', sm: '58px' },
                    minHeight: { xs: 'calc(100vh - 54px)', sm: 'calc(100vh - 58px)' },
                }}
            >
                {/* Global Flash Alerts */}
                {flash?.success && (
                    <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2, fontWeight: 600 }}>
                        {flash.success}
                    </Alert>
                )}
                {flash?.error && (
                    <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2, fontWeight: 600 }}>
                        {flash.error}
                    </Alert>
                )}

                {quickAuth && !quickAuth.has_mpin && !quickBannerDismissed && (
                    <div className="mb-4 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/80 dark:bg-blue-950/30 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <FingerprintIcon sx={{ fontSize: 22 }} className="text-blue-600 dark:text-blue-400 shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                                    Set 4-Digit MPIN &amp; Enable Fingerprint / Face ID
                                </p>
                                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                    Unlock the OPS Console in 1 tap next time on this device.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <Button
                                size="small"
                                variant="contained"
                                onClick={() => setQuickAuthOpen(true)}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                            >
                                Setup Now
                            </Button>
                            <Button
                                size="small"
                                variant="text"
                                onClick={() => {
                                    setQuickBannerDismissed(true);
                                    if (typeof window !== 'undefined') {
                                        sessionStorage.setItem('ww_quick_auth_dismissed', '1');
                                    }
                                }}
                                sx={{ textTransform: 'none', fontWeight: 600 }}
                            >
                                Later
                            </Button>
                        </div>
                    </div>
                )}

                <AdminErrorBoundary>
                    {children}
                </AdminErrorBoundary>
            </Box>

            {/* Mobile Staff Quick Dock (Fixed 5-Slot App Bar with Centered Scan FAB) */}
            {(() => {
                const pendingBookingsCount = sidebar_counts?.bikes?.today_attention ?? sidebar_counts?.bikes?.total ?? 0;
                const isDash = url.startsWith('/admin/dashboard');
                const isBookings = url.startsWith('/admin/bookings');
                const isScan = url.startsWith('/staff/scan') || url.startsWith('/admin/check-in');
                const isFleet = url.startsWith('/admin/bikes');

                return (
                    <nav
                        aria-label="Mobile OPS navigation"
                        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
                    >
                        <div className="grid grid-cols-5 items-end h-16">
                            {/* 1. Dashboard */}
                            <Link
                                href="/admin/dashboard"
                                className={`h-16 flex flex-col items-center justify-center gap-1 transition-colors ${
                                    isDash
                                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                                        : 'text-slate-500 dark:text-slate-400 font-semibold'
                                }`}
                            >
                                <DashboardIcon sx={{ fontSize: 20 }} />
                                <span className="text-[11px] leading-none whitespace-nowrap">Dashboard</span>
                            </Link>

                            {/* 2. Bookings */}
                            <Link
                                href="/admin/bookings"
                                className={`relative h-16 flex flex-col items-center justify-center gap-1 transition-colors ${
                                    isBookings
                                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                                        : 'text-slate-500 dark:text-slate-400 font-semibold'
                                }`}
                            >
                                <span className="relative inline-flex">
                                    <ReceiptLongIcon sx={{ fontSize: 20 }} />
                                    {pendingBookingsCount > 0 && (
                                        <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold leading-4 text-center tabular-nums">
                                            {pendingBookingsCount > 99 ? '99+' : pendingBookingsCount}
                                        </span>
                                    )}
                                </span>
                                <span className="text-[11px] leading-none whitespace-nowrap">Bookings</span>
                            </Link>

                            {/* 3. Center Highlighted Scan FAB */}
                            <Link
                                href="/staff/scan"
                                className="h-16 flex flex-col items-center justify-center gap-1"
                                aria-label="Scan Pass"
                            >
                                <span
                                    className={`w-[52px] h-[52px] -mt-6 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-600/35 ring-4 ring-white dark:ring-slate-900 transition-transform active:scale-95 ${
                                        isScan ? 'bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                                >
                                    <QrCodeScannerIcon sx={{ fontSize: 24 }} />
                                </span>
                                <span className="text-[11px] leading-none font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                    Scan
                                </span>
                            </Link>

                            {/* 4. Fleet */}
                            <Link
                                href="/admin/bikes"
                                className={`h-16 flex flex-col items-center justify-center gap-1 transition-colors ${
                                    isFleet
                                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                                        : 'text-slate-500 dark:text-slate-400 font-semibold'
                                }`}
                            >
                                <TwoWheelerIcon sx={{ fontSize: 20 }} />
                                <span className="text-[11px] leading-none whitespace-nowrap">Fleet</span>
                            </Link>

                            {/* 5. Menu */}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(true)}
                                className={`h-16 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                                    mobileMenuOpen
                                        ? 'text-amber-600 dark:text-amber-400 font-bold'
                                        : 'text-slate-500 dark:text-slate-400 font-semibold'
                                }`}
                            >
                                <MenuIcon sx={{ fontSize: 20 }} />
                                <span className="text-[11px] leading-none whitespace-nowrap">Menu</span>
                            </button>
                        </div>
                    </nav>
                );
            })()}

            {/* Mobile Native Bottom-Sheet Menu Drawer */}
            <Drawer
                anchor="bottom"
                open={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                sx={{ display: { xs: 'block', md: 'none' } }}
                PaperProps={{
                    sx: {
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        p: 2.5,
                        pb: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
                        maxHeight: '85vh',
                        overflowY: 'auto',
                        overscrollBehavior: 'contain',
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                    },
                }}
            >
                <Box sx={{ width: 40, height: 4, borderRadius: 99, bgcolor: isDark ? 'rgba(255,255,255,0.18)' : '#CBD5E1', mx: 'auto', mb: 2 }} />

                {/* Menu Sheet Top Header: Profile + Notifications + Theme Toggle */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, pb: 2, mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                        <Avatar
                            sx={{
                                width: 36,
                                height: 36,
                                bgcolor: isDark ? 'background.default' : 'grey.900',
                                color: 'warning.main',
                                fontWeight: 800,
                                fontSize: '0.85rem',
                                border: '1px solid rgba(245, 158, 11, 0.4)',
                            }}
                        >
                            {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" fontWeight={800} noWrap>{user?.name || 'Admin'}</Typography>
                            <Chip size="small" label={roleBadge.label} color={roleBadge.color} sx={{ height: 18, fontSize: '0.64rem', fontWeight: 800 }} />
                        </Box>
                    </Box>
                    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                        <IconButton
                            component={Link}
                            href="/admin/bookings"
                            onClick={() => setMobileMenuOpen(false)}
                            size="small"
                            aria-label="Active reservations"
                            sx={{ minWidth: 38, minHeight: 38, bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'action.hover' }}
                        >
                            <MuiBadge badgeContent={totalActiveBookings} color="secondary" max={99}>
                                <NotificationsNoneIcon sx={{ fontSize: 18 }} />
                            </MuiBadge>
                        </IconButton>
                        <IconButton
                            onClick={toggleColorMode}
                            size="small"
                            aria-label="Toggle dark mode"
                            sx={{
                                minWidth: 38,
                                minHeight: 38,
                                color: isDark ? '#F59E0B' : 'text.secondary',
                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : 'action.hover',
                            }}
                        >
                            {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
                        </IconButton>
                    </Stack>
                </Box>

                {canAccessAllStores && (
                    <Box sx={{ mb: 2.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 1 }}>
                            Active Branch
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            <Chip
                                label="All Branches"
                                clickable
                                onClick={() => { setMobileMenuOpen(false); handleSelectBranch('all'); }}
                                color={selectedBranchId === 'all' ? 'warning' : 'default'}
                                variant={selectedBranchId === 'all' ? 'filled' : 'outlined'}
                                sx={{ fontWeight: 700 }}
                            />
                            {publicBranches.map((b) => (
                                <Chip
                                    key={b.id}
                                    label={b.name}
                                    clickable
                                    onClick={() => { setMobileMenuOpen(false); handleSelectBranch(String(b.id)); }}
                                    color={String(selectedBranchId) === String(b.id) ? 'warning' : 'default'}
                                    variant={String(selectedBranchId) === String(b.id) ? 'filled' : 'outlined'}
                                    sx={{ fontWeight: 700 }}
                                />
                            ))}
                        </Box>
                    </Box>
                )}

                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 1 }}>
                    OPS Workspaces
                </Typography>
                <div className="grid grid-cols-2 gap-2.5 mb-4">
                    {[
                        { label: 'Dashboard', path: '/admin/dashboard', icon: <DashboardIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Scan Pass', path: '/staff/scan', icon: <QrCodeScannerIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Bike Bookings', path: '/admin/bookings', serviceSlug: 'two_wheelers', icon: <ReceiptLongIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Bike Fleet', path: '/admin/bikes', serviceSlug: 'two_wheelers', icon: <TwoWheelerIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Cabs & Drivers', path: '/admin/cabs', serviceSlug: 'taxi', icon: <LocalTaxiIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Stays & Exp.', path: '/admin/services-hub', anyServiceSlugs: ['homestay', 'boating', 'scuba', 'guide', 'tours'], icon: <ExploreIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager', 'staff'] },
                        { label: 'Customers & Promos', path: '/admin/growth', icon: <CategoryIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager'] },
                        { label: 'Branches & Settings', path: '/admin/settings', icon: <TuneIcon sx={{ fontSize: 18 }} />, roles: ['super_admin', 'store_manager'] },
                    ]
                        .filter((tile) => {
                            if (!tile.roles.includes(userRole)) return false;
                            if (isSuperAdmin) return true;
                            if (tile.serviceSlug && !assignedServices.includes(tile.serviceSlug)) return false;
                            if (tile.anyServiceSlugs && !tile.anyServiceSlugs.some((s) => assignedServices.includes(s))) return false;
                            return true;
                        })
                        .map((tile) => {
                            const active = url === tile.path || (tile.path !== '/admin/dashboard' && url.startsWith(tile.path));
                            return (
                                <Link
                                    key={tile.label}
                                    href={tile.path}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`flex items-center gap-2.5 p-3 rounded-xl border min-h-[48px] transition active:scale-[0.98] ${
                                        active
                                            ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold'
                                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 font-semibold'
                                    }`}
                                >
                                    <span className={active ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'}>{tile.icon}</span>
                                    <span className="text-xs leading-tight truncate">{tile.label}</span>
                                </Link>
                            );
                        })}
                </div>

                <StaffPushToggle variant="menu" />

                <InstallAppPrompt variant="admin-menu" />

                <Button
                    component={Link}
                    href="/"
                    fullWidth
                    variant="outlined"
                    color="inherit"
                    startIcon={<StorefrontIcon />}
                    endIcon={<OpenInNewIcon sx={{ fontSize: 16 }} />}
                    onClick={() => setMobileMenuOpen(false)}
                    sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, minHeight: 44, mb: 1.5, borderColor: 'divider' }}
                >
                    View Customer Website
                </Button>

                <Button
                    fullWidth
                    variant="outlined"
                    color="primary"
                    startIcon={<FingerprintIcon />}
                    onClick={() => { setMobileMenuOpen(false); setQuickAuthOpen(true); }}
                    sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, minHeight: 44, mb: 1.5 }}
                >
                    Change MPIN / Manage Biometrics
                </Button>

                <Button
                    fullWidth
                    variant="outlined"
                    color="error"
                    startIcon={<LogoutIcon />}
                    onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                    sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, minHeight: 46 }}
                >
                    Sign Out ({user?.name || 'Staff'})
                </Button>
            </Drawer>

            {/* Quick Unlock (MPIN & WebAuthn Biometrics) Setup Dialog */}
            <Dialog
                open={quickAuthOpen}
                onClose={() => setQuickAuthOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, overflowX: 'hidden' } }}
            >
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800 }}>
                    <span className="flex items-center gap-2">
                        <FingerprintIcon color="primary" />
                        Quick Unlock Settings
                    </span>
                    <IconButton size="small" onClick={() => setQuickAuthOpen(false)}>
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers>
                    {quickAuthErr && <Alert severity="error" sx={{ mb: 2 }}>{quickAuthErr}</Alert>}
                    {quickAuthMsg && <Alert severity="success" sx={{ mb: 2 }}>{quickAuthMsg}</Alert>}

                    <form onSubmit={handleSaveMpin} className="space-y-3 mb-5">
                        <Typography variant="subtitle2" fontWeight={800}>
                            {quickAuth?.has_mpin ? 'Change 4-Digit Quick MPIN' : 'Set 4-Digit Quick MPIN'}
                        </Typography>
                        <TextField
                            fullWidth
                            size="small"
                            label="New 4-Digit MPIN"
                            type="password"
                            inputProps={{ maxLength: 4, inputMode: 'numeric', pattern: '[0-9]*' }}
                            value={mpinValue}
                            onChange={(e) => setMpinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            required
                        />
                        <TextField
                            fullWidth
                            size="small"
                            label="Confirm 4-Digit MPIN"
                            type="password"
                            inputProps={{ maxLength: 4, inputMode: 'numeric', pattern: '[0-9]*' }}
                            value={mpinConfirm}
                            onChange={(e) => setMpinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            required
                        />
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            disabled={quickAuthSaving || mpinValue.length !== 4 || mpinValue !== mpinConfirm}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 42 }}
                        >
                            {quickAuth?.has_mpin ? 'Update 4-Digit MPIN' : 'Save 4-Digit MPIN'}
                        </Button>
                    </form>

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>
                        Fingerprint / Face ID (WebAuthn)
                    </Typography>
                    {isWebauthnSupported() ? (
                        <Button
                            fullWidth
                            variant="outlined"
                            startIcon={<FingerprintIcon />}
                            disabled={quickAuthSaving}
                            onClick={handleEnrollBiometric}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 42, mb: 1.5 }}
                        >
                            Enable Fingerprint / Face ID on This Device
                        </Button>
                    ) : (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                            Biometric passkeys are unavailable in this browser; use your 4-digit MPIN instead.
                        </Typography>
                    )}

                    {(quickAuth?.biometric_devices || []).length > 0 && (
                        <div className="space-y-1.5">
                            {quickAuth.biometric_devices.map((dev) => (
                                <div key={dev.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10">
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold truncate">{dev.device_name}</p>
                                        <p className="text-[11px] text-slate-500">Enrolled device</p>
                                    </div>
                                    <IconButton size="small" color="error" onClick={() => handleRemoveBiometric(dev.id)}>
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 2.5, py: 1.5 }}>
                    <Button onClick={() => setQuickAuthOpen(false)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                        Done
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Quick Command Palette Dialog (⌘K) */}
            <Dialog
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        border: `1px solid ${sidebarBorder}`,
                        boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
                    },
                }}
            >
                <DialogContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1.5, borderBottom: `1px solid ${sidebarBorder}` }}>
                        <SearchIcon sx={{ color: 'warning.main' }} />
                        <InputBase
                            placeholder="Type to search sections, bookings, services..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                            fullWidth
                            sx={{ fontSize: '0.95rem', fontWeight: 600, color: 'text.primary' }}
                        />
                        <IconButton size="small" onClick={() => setSearchOpen(false)}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    <Typography variant="caption" sx={{ px: 1, py: 1, display: 'block', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase' }}>
                        Navigation Shortcuts
                    </Typography>

                    <List dense disablePadding sx={{ maxHeight: 320, overflowY: 'auto' }}>
                        {commandLinks.map((link) => (
                            <ListItemButton
                                key={link.path}
                                component={Link}
                                href={link.path}
                                onClick={() => setSearchOpen(false)}
                                sx={{
                                    borderRadius: 2,
                                    py: 1,
                                    px: 1.5,
                                    mb: 0.5,
                                    gap: 1.5,
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)',
                                    },
                                }}
                            >
                                <Box sx={{ color: 'warning.main' }}>{link.icon}</Box>
                                <Typography sx={{ fontSize: '0.85rem', fontWeight: 600 }}>{link.label}</Typography>
                            </ListItemButton>
                        ))}
                    </List>
                </DialogContent>
            </Dialog>

            {/* Mobile / iOS App Install Instructions Modal */}
            <Dialog
                open={showIosInstallModal}
                onClose={() => setShowIosInstallModal(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
            >
                <DialogTitle sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <InstallMobileIcon color="primary" /> Install WhizWheel Ops App
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                        Install the Ground Ops Console to your phone's home screen for fast camera pass scanning, offline access, and instant vehicle dispatch.
                    </Typography>
                    <Stack spacing={1.5}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                1
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Tap the <strong>Share</strong> button <IosShareIcon sx={{ fontSize: 16, verticalAlign: 'middle', mx: 0.3 }} /> in your browser toolbar (Safari or Chrome menu).
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                2
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Scroll down and tap <strong>"Add to Home Screen"</strong>.
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                3
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Tap <strong>"Add"</strong>. Launch <strong>WhizWheel Ops</strong> directly anytime!
                            </Typography>
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button variant="contained" onClick={() => setShowIosInstallModal(false)} sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2 }}>
                        Got it!
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
