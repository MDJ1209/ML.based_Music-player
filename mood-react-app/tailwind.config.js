/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                outfit: ['Outfit', 'sans-serif'],
            },
            animation: {
                pulseFast: 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                gradient: 'gradientMove 15s ease infinite alternate',
            },
            keyframes: {
                gradientMove: {
                    '0%': { transform: 'scale(1) translate(0, 0)' },
                    '100%': { transform: 'scale(1.2) translate(-5%, -5%)' }
                }
            }
        },
    },
    plugins: [],
}
