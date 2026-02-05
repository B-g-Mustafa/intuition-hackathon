/**
 * Shared Menu Schema
 * This file defines all menu data used by both kiosk and mobile apps.
 * Prices are in cents to avoid floating point issues.
 */

const MENU_DATA = {
  categories: [
    {
      id: 'burgers',
      name: 'Burgers',
      icon: '🍔',
      items: [
        { id: 'classic_burger', name: 'Classic Burger', price: 500, description: 'Juicy beef patty with fresh vegetables' },
        { id: 'cheese_burger', name: 'Cheese Burger', price: 600, description: 'Classic burger with melted cheese' },
        { id: 'veggie_burger', name: 'Veggie Burger', price: 500, description: 'Plant-based patty with fresh toppings' }
      ]
    },
    {
      id: 'fried_chicken',
      name: 'Fried Chicken',
      icon: '🍗',
      items: [
        { id: 'chicken_wings', name: 'Chicken Wings', price: 700, description: '6 crispy chicken wings' },
        { id: 'chicken_tenders', name: 'Chicken Tenders', price: 650, description: '4 golden chicken tenders' },
        { id: 'chicken_sandwich', name: 'Chicken Sandwich', price: 600, description: 'Crispy chicken with mayo' }
      ]
    },
    {
      id: 'sides',
      name: 'Sides',
      icon: '🍟',
      items: [
        { id: 'french_fries', name: 'French Fries', price: 300, description: 'Crispy golden fries' },
        { id: 'onion_rings', name: 'Onion Rings', price: 350, description: 'Crunchy breaded onion rings' },
        { id: 'coleslaw', name: 'Coleslaw', price: 250, description: 'Fresh creamy coleslaw' }
      ]
    },
    {
      id: 'drinks',
      name: 'Drinks',
      icon: '🥤',
      items: [
        { id: 'cola', name: 'Cola', price: 200, description: 'Refreshing cola drink' },
        { id: 'lemonade', name: 'Lemonade', price: 250, description: 'Fresh squeezed lemonade' },
        { id: 'water', name: 'Water', price: 150, description: 'Bottled mineral water' }
      ]
    }
  ]
};

/**
 * Helper function to format price from cents to dollars
 * @param {number} cents - Price in cents
 * @returns {string} Formatted price string
 */
function formatPrice(cents) {
  return '$' + (cents / 100).toFixed(0);
}

/**
 * Get category by ID
 * @param {string} categoryId 
 * @returns {object|null}
 */
function getCategoryById(categoryId) {
  return MENU_DATA.categories.find(cat => cat.id === categoryId) || null;
}

/**
 * Get item by ID across all categories
 * @param {string} itemId 
 * @returns {object|null}
 */
function getItemById(itemId) {
  for (const category of MENU_DATA.categories) {
    const item = category.items.find(item => item.id === itemId);
    if (item) return item;
  }
  return null;
}

/**
 * Calculate cart total
 * @param {Array} cartItems - Array of {itemId, quantity}
 * @returns {number} Total in cents
 */
function calculateCartTotal(cartItems) {
  return cartItems.reduce((total, cartItem) => {
    const item = getItemById(cartItem.itemId);
    return total + (item ? item.price * cartItem.quantity : 0);
  }, 0);
}

// Export for Node.js (WebSocket server)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MENU_DATA, formatPrice, getCategoryById, getItemById, calculateCartTotal };
}
