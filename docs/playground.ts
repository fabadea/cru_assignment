import {
    BuyNGetMFreeOffer,
    CheapestFreeGroupOffer,
    PercentageDiscountOffer,
    priceBasket,
    type Basket,
    type Catalogue,
} from '../src';

const catalogue: Catalogue = {
    'Baked Beans': 99,
    Biscuits: 120,
    Sardines: 189,
    'Shampoo (Small)': 200,
    'Shampoo (Medium)': 250,
    'Shampoo (Large)': 350,
};

const basket1: Basket = {
    items: [
        { productName: 'Baked Beans', quantity: 4 },
        { productName: 'Biscuits', quantity: 1 },
    ],
};

const basket2: Basket = {
    items: [
        { productName: 'Baked Beans', quantity: 2 },
        { productName: 'Biscuits', quantity: 1 },
        { productName: 'Sardines', quantity: 2 },
    ],
};

const shampooBasket: Basket = {
    items: [
        { productName: 'Shampoo (Large)', quantity: 3 },
        { productName: 'Shampoo (Medium)', quantity: 1 },
        { productName: 'Shampoo (Small)', quantity: 2 },
    ],
};

const standardOffers = [
    new BuyNGetMFreeOffer('Baked Beans', 2, 1),
    new PercentageDiscountOffer('Sardines', 25),
];

const shampooOffers = [
    new CheapestFreeGroupOffer(
        ['Shampoo (Large)', 'Shampoo (Medium)', 'Shampoo (Small)'],
        3,
    ),
];

console.log('Basket 1');
console.log(priceBasket(basket1, catalogue, standardOffers));

console.log('\nBasket 2');
console.log(priceBasket(basket2, catalogue, standardOffers));

console.log('\nShampoo basket');
console.log(priceBasket(shampooBasket, catalogue, shampooOffers));
