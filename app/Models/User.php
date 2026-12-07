<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens;
    use HasFactory;
    use HasRoles;
    use Notifiable;
    use SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',
        'whatsapp_opt_in',
        'expo_push_token',
        'status',
        'blacklist_reason',
        'google_id',
        'avatar',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'mpin_hash',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'mpin_set_at' => 'datetime',
            'mpin_attempts' => 'integer',
            'mpin_locked_until' => 'datetime',
            'role' => UserRole::class,
            'status' => UserStatus::class,
            'whatsapp_opt_in' => 'boolean',
            'two_factor_secret' => 'encrypted',
            'two_factor_recovery_codes' => 'encrypted:array',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * Staff WebAuthn / Biometric device credentials.
     */
    public function webauthnCredentials(): HasMany
    {
        return $this->hasMany(StaffWebauthnCredential::class);
    }

    /**
     * Get the name of the "remember me" token column.
     * Disabled as users schema does not have a remember_token column.
     */
    public function getRememberTokenName(): string
    {
        return '';
    }

    /**
     * Customer bookings.
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'user_id');
    }

    /**
     * Bookings created by this staff member.
     */
    public function createdBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'created_by');
    }

    /**
     * Bookings completed/returned by this staff member.
     */
    public function completedBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'completed_by');
    }

    /**
     * Stores where this user is assigned as staff.
     */
    public function stores(): BelongsToMany
    {
        return $this->belongsToMany(Store::class, 'staff_store', 'user_id', 'store_id')
            ->using(StaffStore::class)
            ->withTimestamps();
    }

    /**
     * KYC documents uploaded for this user.
     */
    public function kycDocuments(): HasMany
    {
        return $this->hasMany(KycDocument::class, 'user_id');
    }

    /**
     * KYC documents verified by this user.
     */
    public function verifiedKycDocuments(): HasMany
    {
        return $this->hasMany(KycDocument::class, 'verified_by');
    }

    /**
     * Bike documents uploaded by this user.
     */
    public function uploadedBikeDocuments(): HasMany
    {
        return $this->hasMany(BikeDocument::class, 'uploaded_by');
    }

    /**
     * Coupons used by this user.
     */
    public function couponUsages(): HasMany
    {
        return $this->hasMany(CouponUsage::class, 'user_id');
    }

    /**
     * Payments collected by this staff member.
     */
    public function collectedPayments(): HasMany
    {
        return $this->hasMany(Payment::class, 'collected_by');
    }

    /**
     * Refunds processed by this staff member.
     */
    public function processedRefunds(): HasMany
    {
        return $this->hasMany(Refund::class, 'processed_by');
    }

    /**
     * Customer reviews written by this user.
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'user_id');
    }

    /**
     * Condition logs recorded by this user.
     */
    public function bikeConditionLogs(): HasMany
    {
        return $this->hasMany(BikeConditionLog::class, 'logged_by');
    }

    /**
     * Activity logs recorded for this user.
     */
    public function activityLogs(): HasMany
    {
        return $this->hasMany(ActivityLog::class, 'user_id');
    }

    /**
     * Notification logs sent to this user.
     */
    public function notificationLogs(): HasMany
    {
        return $this->hasMany(NotificationLog::class, 'user_id');
    }

    /**
     * Route notifications for the WhatsApp channel.
     */
    public function routeNotificationForWhatsapp(): ?string
    {
        return $this->phone;
    }

    /**
     * Route notifications for the Expo Push channel.
     */
    public function routeNotificationForExpoPush(): ?string
    {
        return $this->expo_push_token;
    }

    public function isSuperAdmin(): bool
    {
        return $this->role instanceof UserRole
            ? $this->role->isSuperAdmin()
            : in_array((string) $this->role, ['superadmin', 'super_admin'], true);
    }

    public function isAdmin(): bool
    {
        return $this->role instanceof UserRole
            ? $this->role->isAdmin()
            : in_array((string) $this->role, ['admin', 'store_manager'], true);
    }

    public function isManager(): bool
    {
        return $this->role instanceof UserRole
            ? $this->role->isManager()
            : in_array((string) $this->role, ['manager', 'staff'], true);
    }

    public function isStaffOrAdmin(): bool
    {
        return $this->role instanceof UserRole
            ? $this->role->isStaffOrAdmin()
            : in_array((string) $this->role, ['superadmin', 'super_admin', 'admin', 'store_manager', 'manager', 'staff'], true);
    }

    /**
     * Services this staff member or manager is assigned to.
     * Table: service_user (user_id, service_type)
     *
     * @return array<string>
     */
    public function assignedServicesList(): array
    {
        if ($this->isSuperAdmin()) {
            return ['two_wheelers', 'taxi', 'boating', 'scuba', 'homestay', 'guide', 'tours'];
        }

        $assigned = \Illuminate\Support\Facades\DB::table('service_user')
            ->where('user_id', $this->id)
            ->pluck('service_type')
            ->toArray();

        // If no services explicitly assigned, fallback to two_wheelers for legacy store staff
        if (empty($assigned) && $this->isStaffOrAdmin()) {
            return ['two_wheelers'];
        }

        return $assigned;
    }

    /**
     * Check if user can manage a specific service.
     */
    public function canManageService(string $serviceType): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        if (! $this->isStaffOrAdmin()) {
            return false;
        }

        return in_array($serviceType, $this->assignedServicesList(), true);
    }

    /**
     * Sync assigned services for this staff/manager.
     *
     * @param array<string> $serviceTypes
     */
    public function syncAssignedServices(array $serviceTypes): void
    {
        \Illuminate\Support\Facades\DB::table('service_user')->where('user_id', $this->id)->delete();

        $validServices = ['two_wheelers', 'taxi', 'boating', 'scuba', 'homestay', 'guide', 'tours'];
        $inserts = [];
        $now = now();

        foreach ($serviceTypes as $st) {
            if (in_array($st, $validServices, true)) {
                $inserts[] = [
                    'user_id' => $this->id,
                    'service_type' => $st,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if (! empty($inserts)) {
            \Illuminate\Support\Facades\DB::table('service_user')->insert($inserts);
        }
    }

    /**
     * Check if user has platform-wide or explicit cross-store access.
     */
    public function canAccessAllStores(): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        try {
            if ($this->hasPermissionTo('bookings.cross_store')) {
                return true;
            }
        } catch (\Throwable) {
            // ignore if Spatie permission not registered
        }

        return false;
    }

    /**
     * Get IDs of stores this user is authorized to manage or act on.
     * Returns null for unrestricted access (Super Admin or explicit cross-store permission).
     *
     * @return list<int>|null
     */
    public function getAuthorizedStoreIds(): ?array
    {
        if ($this->canAccessAllStores()) {
            return null;
        }

        return $this->stores()
            ->where('stores.status', \App\Enums\StoreStatus::ACTIVE->value)
            ->pluck('stores.id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * Get IDs of all stores accessible to this user.
     * Returns all store IDs for SuperAdmin, or assigned store IDs for Admin/Manager.
     *
     * @return list<int>
     */
    public function accessibleStoreIds(): array
    {
        if ($this->canAccessAllStores()) {
            return Store::pluck('id')->map(fn ($id) => (int) $id)->all();
        }

        return $this->stores()
            ->pluck('stores.id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * Get the Sanctum token abilities for this user based on their role.
     *
     * @return list<string>
     */
    public function tokenAbilities(): array
    {
        if ($this->isSuperAdmin()) {
            return [
                'admin-access',
                'admin:manage',
                'admin:bikes',
                'admin:pricing',
                'admin:coupons',
                'admin:stores',
                'admin:staff',
                'admin:bookings',
                'admin:reports',
                'admin:services',
                'staff:bikes',
                'staff:bookings',
                'staff:service-bookings',
                'staff:customers',
                'staff:sync',
                'customer:bookings',
                'customer:kyc',
                'customer:profile',
            ];
        }

        if ($this->isAdmin()) {
            return [
                'admin-access',
                'staff:bikes',
                'staff:bookings',
                'staff:service-bookings',
                'staff:customers',
                'staff:sync',
                'store:manage',
                'reports:view',
                'customer:profile',
            ];
        }

        if ($this->isManager()) {
            return [
                'admin-access',
                'staff:bikes',
                'staff:bookings',
                'staff:service-bookings',
                'staff:customers',
                'staff:sync',
                'customer:profile',
            ];
        }

        try {
            if ($this->hasAnyRole(['super_admin', 'superadmin', 'admin', 'store_manager', 'staff', 'manager'])) {
                return [
                    'admin-access',
                    'staff:bikes',
                    'staff:bookings',
                    'staff:service-bookings',
                    'staff:customers',
                    'staff:sync',
                    'customer:profile',
                ];
            }
        } catch (\Throwable) {
        }

        return [
            'customer:bookings',
            'customer:kyc',
            'customer:profile',
        ];
    }

    /**
     * Determine if the current API token has a given ability.
     */
    public function tokenCan(string $ability): bool
    {
        $token = $this->currentAccessToken();

        if (! $token) {
            return false;
        }

        if ($token->can($ability)) {
            return true;
        }

        // If the token abilities are empty or wildcard, fallback to the user's role-scoped abilities
        if (empty($token->abilities) || in_array('*', (array) $token->abilities, true)) {
            return in_array($ability, $this->tokenAbilities(), true);
        }

        return false;
    }

    /**
     * Check if two-factor authentication is enabled and confirmed for this user.
     */
    public function hasTwoFactorEnabled(): bool
    {
        try {
            return $this->two_factor_confirmed_at !== null && ! empty($this->two_factor_secret);
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Check if two-factor authentication is required for this user's role.
     * Required at minimum for Super Admin and Store Manager / Admin.
     */
    public function requiresTwoFactor(): bool
    {
        if ($this->isSuperAdmin() || $this->isAdmin()) {
            return true;
        }

        try {
            return $this->hasAnyRole(['super_admin', 'superadmin', 'admin', 'store_manager']);
        } catch (\Throwable) {
            return false;
        }
    }
}

