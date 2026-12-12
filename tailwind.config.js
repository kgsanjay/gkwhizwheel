import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/**/*.blade.php',
        './resources/**/*.js',
        './resources/**/*.jsx',
        './resources/**/*.vue',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', ...defaultTheme.fontFamily.sans],
                display: ['"Outfit"', '"Plus Jakarta Sans"', 'sans-serif'],
                heading: ['"Outfit"', '"Plus Jakarta Sans"', 'sans-serif'],
            },
        },
    },
    plugins: [],
};
