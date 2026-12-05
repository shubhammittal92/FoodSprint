// Built-in menu — loads instantly, no network needed. Used as a guaranteed
// fallback so the app never hangs or shows an empty screen. Images use a
// keyword photo service; Card has an onError fallback if any image fails.

const img = (kw, lock) => `https://loremflickr.com/500/350/${kw}?lock=${lock}`;
const opts = (p) => [{ Regular: p, Large: p + Math.round(p * 0.5) }];

const RAW = [
  // Pizza
  ['Margherita Pizza', 'Pizza', 199, true, 'Classic San Marzano tomato, mozzarella & basil.', 'margherita,pizza', 11],
  ['Farmhouse Pizza', 'Pizza', 329, true, 'Onion, capsicum, mushroom & sweet corn.', 'veggie,pizza', 12],
  ['Peri Peri Paneer Pizza', 'Pizza', 349, true, 'Spicy peri-peri paneer with extra cheese.', 'paneer,pizza', 13],
  ['Chicken Tikka Pizza', 'Pizza', 399, false, 'Tandoori chicken tikka, onion & mint mayo.', 'chicken,pizza', 14],
  // Burgers & Rolls
  ['Aloo Tikki Burger', 'Burgers & Rolls', 99, true, 'Crispy potato patty, tangy sauces, fresh veggies.', 'veggie,burger', 21],
  ['Paneer Makhani Burger', 'Burgers & Rolls', 149, true, 'Grilled paneer in rich makhani sauce.', 'paneer,burger', 22],
  ['Crispy Chicken Burger', 'Burgers & Rolls', 179, false, 'Fried chicken fillet, lettuce & mayo.', 'chicken,burger', 23],
  ['Chicken Seekh Roll', 'Burgers & Rolls', 159, false, 'Spiced chicken seekh in a soft paratha roll.', 'kathi,roll', 24],
  // Biryani & Rice
  ['Veg Dum Biryani', 'Biryani & Rice', 229, true, 'Fragrant basmati layered with spiced vegetables.', 'veg,biryani', 31],
  ['Paneer Biryani', 'Biryani & Rice', 259, true, 'Dum-cooked biryani with marinated paneer.', 'biryani,rice', 32],
  ['Hyderabadi Chicken Biryani', 'Biryani & Rice', 299, false, 'Classic dum biryani with tender chicken.', 'chicken,biryani', 33],
  ['Mutton Biryani', 'Biryani & Rice', 349, false, 'Slow-cooked mutton with long-grain basmati.', 'mutton,biryani', 34],
  // Starters
  ['Paneer Tikka', 'Starters', 219, true, 'Char-grilled paneer in smoky tandoori spices.', 'paneer,tikka', 41],
  ['Veg Manchurian', 'Starters', 179, true, 'Crispy veg balls in spicy Indo-Chinese gravy.', 'manchurian', 42],
  ['Chilli Chicken', 'Starters', 249, false, 'Crispy chicken tossed in chilli-garlic sauce.', 'chilli,chicken', 43],
  ['Tandoori Chicken (Half)', 'Starters', 279, false, 'Yogurt-marinated chicken from the tandoor.', 'tandoori,chicken', 44],
  // Desserts
  ['Gulab Jamun (2 pcs)', 'Desserts', 79, true, 'Soft milk dumplings in rose-cardamom syrup.', 'gulab,jamun', 51],
  ['Chocolate Brownie', 'Desserts', 129, true, 'Fudgy brownie with molten chocolate centre.', 'chocolate,brownie', 52],
  ['Gajar Ka Halwa', 'Desserts', 149, true, 'Slow-cooked carrot halwa with ghee & nuts.', 'carrot,halwa', 53],
  ['Rasmalai', 'Desserts', 99, true, 'Soft chhena discs in saffron-cardamom milk.', 'rasmalai', 54],
  // Beverages
  ['Masala Chai', 'Beverages', 49, true, 'Spiced Indian tea brewed with ginger & cardamom.', 'masala,chai', 61],
  ['Sweet Lassi', 'Beverages', 69, true, 'Thick, creamy yogurt drink.', 'lassi,drink', 62],
  ['Cold Coffee', 'Beverages', 99, true, 'Chilled blended coffee with cream.', 'iced,coffee', 63],
  ['Fresh Lime Soda', 'Beverages', 59, true, 'Zesty lime with soda — sweet or salted.', 'lemonade,drink', 64],
];

const ITEMS = RAW.map(([name, cat, price, veg, description, kw, lock], i) => ({
  _id: `local_${i}`,
  name,
  CategoryName: cat,
  img: img(kw, lock),
  description,
  veg,
  options: opts(price),
}));

const CATS = [...new Set(ITEMS.map((x) => x.CategoryName))].map((c, i) => ({ _id: `lcat_${i}`, CategoryName: c }));

export const LOCAL_MENU = [ITEMS, CATS];
