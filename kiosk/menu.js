/**
 * Menu Renderer for Kiosk
 * Handles rendering of menu items and categories
 */

const MenuRenderer = (function() {
  
  /**
   * Render category buttons
   * @param {Array} categories 
   * @param {Function} onSelect 
   * @returns {string} HTML string
   */
  function renderCategories(categories, onSelect) {
    return categories.map(category => `
      <button class="btn category-btn" data-category="${category.id}">
        <span class="category-icon">${category.icon}</span>
        <span>${category.name}</span>
      </button>
    `).join('');
  }
  
  /**
   * Render item list for a category
   * @param {Array} items 
   * @returns {string} HTML string
   */
  function renderItems(items) {
    return `
      <ul class="item-list">
        ${items.map((item, index) => `
          <li class="item-card" data-item="${item.id}">
            <div class="item-info">
              <div class="item-name">${index + 1}. ${item.name}</div>
              <div class="item-description">${item.description}</div>
            </div>
            <div class="item-price">${formatPrice(item.price)}</div>
          </li>
        `).join('')}
      </ul>
    `;
  }
  
  /**
   * Render cart items
   * @param {Array} cartItems - Array of {itemId, quantity}
   * @param {object} menu - Menu data
   * @returns {string} HTML string
   */
  function renderCart(cartItems, menu) {
    if (!cartItems || cartItems.length === 0) {
      return '<div class="empty-cart">Your cart is empty</div>';
    }
    
    const total = calculateCartTotal(cartItems);
    
    return `
      <ul class="cart-list">
        ${cartItems.map(cartItem => {
          const item = getItemById(cartItem.itemId);
          if (!item) return '';
          return `
            <li class="cart-item">
              <span class="cart-item-name">
                ${item.name}
                <span class="cart-item-qty">x${cartItem.quantity}</span>
              </span>
              <span class="cart-item-price">${formatPrice(item.price * cartItem.quantity)}</span>
            </li>
          `;
        }).join('')}
      </ul>
      <div class="cart-total">
        <span class="cart-total-label">Total: </span>
        <span class="cart-total-amount">${formatPrice(total)}</span>
      </div>
    `;
  }
  
  /**
   * Get cart item count
   * @param {Array} cartItems 
   * @returns {number}
   */
  function getCartItemCount(cartItems) {
    if (!cartItems) return 0;
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }
  
  // Public API
  return {
    renderCategories,
    renderItems,
    renderCart,
    getCartItemCount
  };
})();
