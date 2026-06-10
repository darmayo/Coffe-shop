export const categories = ['All', 'Coffee', 'Food', 'Snack', 'Tea'];
export const menuStatuses = ['Available', 'Sold Out', 'Hidden'];

export const products = [
    {
        id: 1,
        name: 'Americano',
        category: 'Coffee',
        price: 18000,
        image: '/images/products/americano.png',
        status: 'Available',
    },
    {
        id: 2,
        name: 'Bolognese',
        category: 'Food',
        price: 27000,
        image: '/images/products/bolognese.png',
        status: 'Available',
    },
    {
        id: 3,
        name: 'Chicken Karage',
        category: 'Food',
        price: 27000,
        image: '/images/products/chicken-karage.png',
        status: 'Sold Out',
    },
    {
        id: 4,
        name: 'Chocolate',
        category: 'Coffee',
        price: 25000,
        image: '/images/products/chocolate.png',
        status: 'Available',
    },
    {
        id: 5,
        name: 'Espresso',
        category: 'Coffee',
        price: 15000,
        image: '/images/products/espresso.png',
        status: 'Available',
    },
    {
        id: 6,
        name: 'French Fries',
        category: 'Snack',
        price: 20000,
        image: '/images/products/french-fries.png',
        status: 'Available',
    },
    {
        id: 7,
        name: 'Lemon Tea',
        category: 'Tea',
        price: 17000,
        image: '/images/products/lemon-tea.png',
        status: 'Available',
    },
    {
        id: 8,
        name: 'Sausage Fries',
        category: 'Food',
        price: 25000,
        image: '/images/products/sausage-fries.png',
        status: 'Hidden',
    },
    {
        id: 9,
        name: 'Vanilla Latte',
        category: 'Coffee',
        price: 25000,
        image: '/images/products/vanilla-latte.png',
        status: 'Available',
    },
];

export function formatRupiah(value) {
    return `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
}
