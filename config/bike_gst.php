<?php

declare(strict_types=1);

return [
    // Default statutory GST rate (%) when a bike model does not specify one.
    'rate_percent' => env('BIKE_GST_RATE_PERCENT', 18),

    // Tax-inclusive pricing is the default: listed tariffs are gross totals (incl. all taxes).
    'price_mode' => env('BIKE_GST_PRICE_MODE', 'inclusive'),

    // Indian GST SAC 9973 slabs (intra-state Karnataka: split 50/50 CGST + SGST).
    'slabs' => [
        'electric' => 5.00,
        'standard' => 18.00, // Petrol <= 350cc
        'above_350cc' => 40.00, // Petrol > 350cc
    ],

    'supplier_gstin' => env('BIKE_GST_SUPPLIER_GSTIN', '29BHQPC0339C1ZK'),
    'supplier_name' => env('BIKE_GST_SUPPLIER_NAME', 'G K WHIZWHEELS RENTAL BIKE'),
    'supplier_legal_name' => env('BIKE_GST_SUPPLIER_LEGAL_NAME', 'G VINAYAK'),
    'supplier_address' => env('BIKE_GST_SUPPLIER_ADDRESS', 'Ground Floor, 417/D Shop No 1, Venkatesh Nilaya, Palya Main Road, Honnavar, Karnataka - 581334'),
    'sac' => env('BIKE_GST_SAC', '997311'),
];
