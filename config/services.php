<?php

declare(strict_types=1);

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'phonepe' => [
        'merchant_id' => env('PHONEPE_MERCHANT_ID', env('APP_ENV', 'production') === 'production' ? '' : 'PGTESTPAYUAT86'),
        'salt_key' => env('PHONEPE_SALT_KEY', env('APP_ENV', 'production') === 'production' ? '' : '96434309-7796-489d-8924-ab56988a6076'),
        'salt_index' => env('PHONEPE_SALT_INDEX', '1'),
        'client_id' => env('PHONEPE_CLIENT_ID', ''),
        'client_secret' => env('PHONEPE_CLIENT_SECRET', ''),
        'client_version' => env('PHONEPE_CLIENT_VERSION', '1'),
        'env' => env('PHONEPE_ENV', 'UAT'),
        'base_url' => env('PHONEPE_BASE_URL', env('APP_ENV', 'production') === 'production' ? 'https://api.phonepe.com/apis/hermes' : 'https://api-preprod.phonepe.com/apis/pg-sandbox'),
        'callback_url' => env('PHONEPE_CALLBACK_URL', rtrim((string) env('APP_URL', 'http://127.0.0.1:8000'), '/').'/webhooks/phonepe'),
        'redirect_url' => env('PHONEPE_REDIRECT_URL', rtrim((string) env('APP_URL', 'http://127.0.0.1:8000'), '/').'/payment/phonepe/callback'),
    ],

    'whatsapp' => [
        'token' => env('WHATSAPP_CLOUD_API_TOKEN'),
        'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'),
        'business_account_id' => env('WHATSAPP_BUSINESS_ACCOUNT_ID'),
        'webhook_verify_token' => env('WHATSAPP_WEBHOOK_VERIFY_TOKEN'),
        'app_secret' => env('WHATSAPP_APP_SECRET'),
        'api_version' => env('WHATSAPP_API_VERSION', 'v19.0'),
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', 'http://127.0.0.1:8000/auth/google/callback'),
    ],

    'webpush' => [
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'subject' => env('VAPID_SUBJECT', 'mailto:support@whizwheels.in'),
    ],

];
