/**
 * Main Kiosk Application
 * Controls the kiosk UI and handles user interactions
 * Supports lock mode when phone is connected (kiosk becomes read-only mirror)
 */

(function() {
  'use strict';
  
  // DOM Elements
  const mainContent = document.getElementById('main-content');
  const connectionStatus = document.getElementById('connection-status');
  const statusText = document.getElementById('status-text');
  const qrOverlay = document.getElementById('qr-overlay');
  const qrCodeContainer = document.getElementById('qr-code');
  const sessionIdDisplay = document.getElementById('session-id');
  const assistedModeBanner = document.getElementById('assisted-mode-banner');
  const kioskLockOverlay = document.getElementById('kiosk-lock-overlay');
  
  // State
  let currentState = null;
  let menuData = null;
  let isRemoteControlled = false; // True when phone is connected - kiosk becomes read-only
  
  /**
   * Initialize the kiosk application
   */
  function init() {
    console.log('🍔 Kiosk Application Starting...');
    
    // Set up WebSocket callbacks
    KioskWSClient.setCallbacks({
      onSessionCreated: handleSessionCreated,
      onStateUpdate: handleStateUpdate,
      onPhoneConnected: handlePhoneConnected,
      onPhoneDisconnected: handlePhoneDisconnected,
      onConnectionChange: handleConnectionChange,
      onError: handleError
    });
    
    // Connect to WebSocket server
    KioskWSClient.connect();
    
    // Set up event delegation for buttons (respects lock mode)
    mainContent.addEventListener('click', handleClick);
  }
  
  /**
   * Handle session creation
   * @param {string} sessionId 
   * @param {object} menu 
   * @param {object} state 
   */
  function handleSessionCreated(sessionId, menu, state) {
    console.log('Session created:', sessionId);
    menuData = menu;
    currentState = state;
    
    // Update session ID display
    sessionIdDisplay.textContent = sessionId;
    
    // Generate QR code
    generateQRCode(sessionId);
    
    // Show QR overlay
    qrOverlay.classList.remove('hidden');
    
    // Render initial screen
    renderScreen();
  }
  
  /**
   * Handle state updates from server
   * @param {object} state 
   * @param {object} menu 
   */
  function handleStateUpdate(state, menu) {
    currentState = state;
    if (menu) menuData = menu;
    renderScreen();
  }
  
  /**
   * Handle phone connection - LOCK the kiosk
   */
  function handlePhoneConnected() {
    isRemoteControlled = true;
    console.log('📱 Phone connected - Kiosk entering LOCK mode');
    
    // Show assisted mode banner
    assistedModeBanner.classList.remove('hidden');
    
    // Show lock overlay to block touch input
    kioskLockOverlay.classList.remove('hidden');
    
    // Hide QR overlay since phone is now connected
    qrOverlay.classList.add('hidden');
  }
  
  /**
   * Handle phone disconnection - UNLOCK the kiosk
   */
  function handlePhoneDisconnected() {
    isRemoteControlled = false;
    console.log('📱 Phone disconnected - Kiosk entering UNLOCKED mode');
    
    // Hide assisted mode banner
    assistedModeBanner.classList.add('hidden');
    
    // Hide lock overlay
    kioskLockOverlay.classList.add('hidden');
    
    // Show QR overlay again
    qrOverlay.classList.remove('hidden');
    
    // Reset to welcome screen (server will also send this)
    currentState = {
      currentScreen: 'welcome',
      selectedCategory: null,
      selectedItem: null,
      cart: [],
      orderNumber: null,
      paymentMethod: null
    };
    renderScreen();
  }
  
  /**
   * Handle WebSocket connection status changes
   * @param {boolean} connected 
   */
  function handleConnectionChange(connected) {
    if (connected) {
      connectionStatus.classList.remove('disconnected');
      connectionStatus.classList.add('connected');
      statusText.textContent = 'Connected';
    } else {
      connectionStatus.classList.remove('connected');
      connectionStatus.classList.add('disconnected');
      statusText.textContent = 'Disconnected - Reconnecting...';
    }
  }
  
  /**
   * Handle errors
   * @param {string} message 
   */
  function handleError(message) {
    console.error('Error:', message);
  }
  
  /**
   * Generate QR code for session
   * @param {string} sessionId 
   */
  function generateQRCode(sessionId) {
    // Build mobile app URL dynamically using current host
    const protocol = window.location.protocol;
    const host = window.location.hostname || 'localhost';
    const port = window.location.port ? `:${window.location.port}` : '';
    const mobileUrl = `${protocol}//${host}${port}/mobile/?session=${sessionId}`;
    
    console.log('QR Code URL:', mobileUrl);
    
    // Clear container
    qrCodeContainer.innerHTML = '';
    
    // Use qrcode-generator library (loaded from CDN)
    if (typeof qrcode !== 'undefined') {
      const qr = qrcode(0, 'M');
      qr.addData(mobileUrl);
      qr.make();
      
      const qrImg = document.createElement('img');
      qrImg.src = qr.createDataURL(6, 4);
      qrImg.alt = 'Scan this QR code with your phone';
      qrImg.style.display = 'block';
      qrImg.style.borderRadius = '8px';
      qrCodeContainer.appendChild(qrImg);
    } else {
      console.error('QR code library not loaded!');
      qrCodeContainer.innerHTML = `
        <div style="padding: 20px; background: white; border-radius: 8px;">
          <div style="font-size: 12px; color: #333; text-align: center; word-break: break-all;">
            ${mobileUrl}
          </div>
        </div>
      `;
    }
  }
  
  /**
   * Get cart item count
   * @returns {number}
   */
  function getCartCount() {
    if (!currentState || !currentState.cart) return 0;
    return currentState.cart.reduce((sum, item) => sum + item.quantity, 0);
  }
  
  /**
   * Render the current screen based on state
   */
  function renderScreen() {
    if (!currentState) {
      mainContent.innerHTML = '<div class="screen"><p>Loading...</p></div>';
      return;
    }
    
    const screen = currentState.currentScreen;
    
    // Welcome screen is separate
    if (screen === 'welcome') {
      renderWelcomeScreen();
      return;
    }
    
    // Order complete is separate
    if (screen === 'complete') {
      renderCompleteScreen();
      return;
    }
    
    // All other screens use McDonald's-style split layout
    renderSplitLayout();
  }
  
  /**
   * Render Welcome Screen
   */
  function renderWelcomeScreen() {
    mainContent.innerHTML = `
      <div class="screen">
        <div class="welcome-icon">🍔</div>
        <h1 class="screen-title">WELCOME</h1>
        <p class="screen-subtitle">Order food quickly and easily</p>
        <button class="btn btn-primary" data-action="START_ORDER">
          START ORDER
        </button>
      </div>
    `;
  }
  
  /**
   * Render McDonald's-style split layout with persistent categories
   */
  function renderSplitLayout() {
    const categories = menuData?.categories || [];
    const selectedCategoryId = currentState.selectedCategory || (categories[0]?.id || null);
    const selectedCategory = getCategoryById(selectedCategoryId);
    const cartCount = getCartCount();
    
    mainContent.innerHTML = `
      <div class="split-layout">
        <!-- Left Sidebar: Categories -->
        <nav class="category-sidebar">
          ${categories.map(cat => `
            <button class="category-sidebar-item ${cat.id === selectedCategoryId ? 'active' : ''}" 
                    data-category="${cat.id}">
              <span class="cat-icon">${cat.icon}</span>
              <span>${cat.name}</span>
            </button>
          `).join('')}
        </nav>
        
        <!-- Right Panel: Items -->
        <div class="items-panel">
          <div class="items-panel-header">
            <h1 class="items-panel-title">
              ${selectedCategory ? `${selectedCategory.icon} ${selectedCategory.name}` : 'Menu'}
            </h1>
            <button class="cart-summary-btn" data-action="VIEW_CART">
              🛒 Cart
              ${cartCount > 0 ? `<span class="cart-count">${cartCount}</span>` : ''}
            </button>
          </div>
          
          <div class="items-grid">
            ${selectedCategory ? selectedCategory.items.map(item => `
              <div class="item-grid-card" data-item="${item.id}">
                <div class="item-emoji">${getItemEmoji(selectedCategory.id)}</div>
                <div class="item-name">${item.name}</div>
                <div class="item-description">${item.description}</div>
                <div class="item-price">${formatPrice(item.price)}</div>
              </div>
            `).join('') : '<p>Select a category</p>'}
          </div>
        </div>
      </div>
      
      ${renderModalOverlay()}
    `;
  }
  
  /**
   * Get emoji for item based on category
   * @param {string} categoryId 
   * @returns {string}
   */
  function getItemEmoji(categoryId) {
    const emojis = {
      burgers: '🍔',
      fried_chicken: '🍗',
      sides: '🍟',
      drinks: '🥤'
    };
    return emojis[categoryId] || '🍽️';
  }
  
  /**
   * Render modal overlay for confirm, cart, payment screens
   * @returns {string}
   */
  function renderModalOverlay() {
    const screen = currentState.currentScreen;
    
    if (screen === 'confirm') {
      const item = getItemById(currentState.selectedItem);
      if (!item) return '';
      
      return `
        <div class="modal-overlay">
          <div class="modal-content">
            <h2 class="modal-title">Add to Order?</h2>
            <div class="confirm-details">
              <div class="confirm-item-name">${item.name}</div>
              <div class="confirm-item-price">${formatPrice(item.price)}</div>
            </div>
            <div class="modal-buttons">
              <button class="btn btn-secondary" data-action="CONFIRM_ITEM">
                ✓ Add to Cart
              </button>
              <button class="btn btn-outline" data-action="CANCEL_ITEM">
                ✕ Cancel
              </button>
            </div>
          </div>
        </div>
      `;
    }
    
    if (screen === 'cart') {
      const cart = currentState.cart || [];
      const isEmpty = cart.length === 0;
      const total = calculateCartTotal(cart);
      
      return `
        <div class="modal-overlay">
          <div class="modal-content">
            <h2 class="modal-title">🛒 Your Cart</h2>
            ${isEmpty ? '<div class="empty-cart">Your cart is empty</div>' : `
              <ul class="cart-list">
                ${cart.map(cartItem => {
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
            `}
            <div class="modal-buttons">
              ${!isEmpty ? '<button class="btn btn-primary" data-action="CHECKOUT">Checkout</button>' : ''}
              <button class="btn btn-secondary" data-action="ADD_MORE">Continue Shopping</button>
            </div>
          </div>
        </div>
      `;
    }
    
    if (screen === 'payment') {
      return `
        <div class="modal-overlay">
          <div class="modal-content">
            <h2 class="modal-title">💳 Payment</h2>
            <p class="screen-subtitle" style="text-align: center; margin-bottom: 1rem;">Choose payment method</p>
            <div class="payment-options">
              <button class="payment-btn" data-action="SELECT_PAYMENT" data-method="card">
                <span class="payment-icon">💳</span>
                Card
              </button>
              <button class="payment-btn" data-action="SELECT_PAYMENT" data-method="mobile_pay">
                <span class="payment-icon">📱</span>
                Mobile Pay
              </button>
            </div>
            <div class="modal-buttons">
              <button class="btn btn-outline" data-action="GO_BACK">Back</button>
            </div>
          </div>
        </div>
      `;
    }
    
    return '';
  }
  
  /**
   * Render Order Complete Screen
   */
  function renderCompleteScreen() {
    const orderNumber = currentState.orderNumber || '??';
    
    mainContent.innerHTML = `
      <div class="screen">
        <div class="success-icon">✅</div>
        <h1 class="screen-title">ORDER CONFIRMED</h1>
        <p class="screen-subtitle">Your Order Number</p>
        <div class="order-number">#${orderNumber}</div>
        <p class="order-message">Please wait for your order to be called</p>
        <button class="btn btn-primary" data-action="NEW_ORDER" style="margin-top: 2rem;">
          New Order
        </button>
      </div>
    `;
  }
  
  /**
   * Handle click events via event delegation
   * RESPECTS LOCK MODE - ignores clicks when phone is connected
   * @param {Event} event 
   */
  function handleClick(event) {
    // ====== LOCK MODE CHECK ======
    // If kiosk is being controlled remotely, ignore all local input
    if (isRemoteControlled) {
      console.log('🔒 Input blocked - kiosk is in remote control mode');
      return;
    }
    // ==============================
    
    const target = event.target.closest('[data-action], [data-category], [data-item]');
    if (!target) return;
    
    // Handle category selection
    if (target.dataset.category) {
      KioskWSClient.send({
        type: 'SELECT_CATEGORY',
        categoryId: target.dataset.category
      });
      return;
    }
    
    // Handle item selection
    if (target.dataset.item) {
      KioskWSClient.send({
        type: 'SELECT_ITEM',
        itemId: target.dataset.item
      });
      return;
    }
    
    // Handle actions
    const action = target.dataset.action;
    if (action) {
      // Special handling for VIEW_CART
      if (action === 'VIEW_CART') {
        // Navigate to cart screen
        KioskWSClient.send({ type: 'VIEW_CART' });
        return;
      }
      
      const message = { type: action };
      
      // Add payment method if selecting payment
      if (action === 'SELECT_PAYMENT') {
        message.method = target.dataset.method;
      }
      
      KioskWSClient.send(message);
    }
  }
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
