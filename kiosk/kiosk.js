/**
 * Main Kiosk Application
 * Controls the kiosk UI and handles user interactions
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
  const phoneIndicator = document.getElementById('phone-indicator');
  
  // State
  let currentState = null;
  let menuData = null;
  let phoneConnected = false;
  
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
    
    // Set up event delegation for buttons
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
   * Handle phone connection
   */
  function handlePhoneConnected() {
    phoneConnected = true;
    phoneIndicator.classList.remove('hidden');
    console.log('📱 Phone connected');
  }
  
  /**
   * Handle phone disconnection
   */
  function handlePhoneDisconnected() {
    phoneConnected = false;
    phoneIndicator.classList.add('hidden');
    console.log('📱 Phone disconnected');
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
    alert('Error: ' + message);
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
      // Create QR code using qrcode-generator library
      const qr = qrcode(0, 'M'); // Type 0 = auto, Error correction M
      qr.addData(mobileUrl);
      qr.make();
      
      // Create image from QR code
      const qrImg = document.createElement('img');
      qrImg.src = qr.createDataURL(6, 4); // cell size 6, margin 4
      qrImg.alt = 'Scan this QR code with your phone';
      qrImg.style.display = 'block';
      qrImg.style.borderRadius = '8px';
      qrCodeContainer.appendChild(qrImg);
    } else {
      // Fallback: show URL as text (should not happen if CDN loads)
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
   * Render the current screen based on state
   */
  function renderScreen() {
    if (!currentState) {
      mainContent.innerHTML = '<div class="screen"><p>Loading...</p></div>';
      return;
    }
    
    const screen = currentState.currentScreen;
    
    switch (screen) {
      case 'welcome':
        renderWelcomeScreen();
        break;
      case 'category':
        renderCategoryScreen();
        break;
      case 'items':
        renderItemsScreen();
        break;
      case 'confirm':
        renderConfirmScreen();
        break;
      case 'cart':
        renderCartScreen();
        break;
      case 'payment':
        renderPaymentScreen();
        break;
      case 'complete':
        renderCompleteScreen();
        break;
      default:
        renderWelcomeScreen();
    }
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
   * Render Category Selection Screen
   */
  function renderCategoryScreen() {
    const categories = menuData?.categories || [];
    
    mainContent.innerHTML = `
      <div class="screen">
        <h1 class="screen-title">SELECT CATEGORY</h1>
        <div class="button-container">
          ${MenuRenderer.renderCategories(categories)}
          <button class="btn btn-outline" data-action="GO_BACK">Back</button>
        </div>
      </div>
    `;
  }
  
  /**
   * Render Items Screen
   */
  function renderItemsScreen() {
    const category = getCategoryById(currentState.selectedCategory);
    
    if (!category) {
      renderCategoryScreen();
      return;
    }
    
    mainContent.innerHTML = `
      <div class="screen">
        <h1 class="screen-title">${category.icon} ${category.name.toUpperCase()}</h1>
        ${MenuRenderer.renderItems(category.items)}
        <button class="btn btn-outline" data-action="GO_BACK">Back</button>
      </div>
    `;
  }
  
  /**
   * Render Confirm Item Screen
   */
  function renderConfirmScreen() {
    const item = getItemById(currentState.selectedItem);
    
    if (!item) {
      renderItemsScreen();
      return;
    }
    
    mainContent.innerHTML = `
      <div class="screen">
        <h1 class="screen-title">CONFIRM ITEM</h1>
        <div class="confirm-details">
          <div class="confirm-item-name">${item.name}</div>
          <div class="confirm-item-price">${formatPrice(item.price)}</div>
        </div>
        <div class="button-container">
          <button class="btn btn-secondary" data-action="CONFIRM_ITEM">
            Add to Cart
          </button>
          <button class="btn btn-outline" data-action="CANCEL_ITEM">
            Cancel
          </button>
        </div>
      </div>
    `;
  }
  
  /**
   * Render Cart Screen
   */
  function renderCartScreen() {
    const cart = currentState.cart || [];
    const isEmpty = cart.length === 0;
    
    mainContent.innerHTML = `
      <div class="screen">
        <h1 class="screen-title">🛒 YOUR CART</h1>
        ${MenuRenderer.renderCart(cart, menuData)}
        <div class="button-container">
          ${!isEmpty ? '<button class="btn btn-primary" data-action="CHECKOUT">Checkout</button>' : ''}
          <button class="btn btn-secondary" data-action="ADD_MORE">Add More Items</button>
        </div>
      </div>
    `;
  }
  
  /**
   * Render Payment Screen
   */
  function renderPaymentScreen() {
    mainContent.innerHTML = `
      <div class="screen">
        <h1 class="screen-title">💳 PAYMENT</h1>
        <p class="screen-subtitle">Choose payment method</p>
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
        <button class="btn btn-outline" data-action="GO_BACK">Back</button>
      </div>
    `;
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
   * @param {Event} event 
   */
  function handleClick(event) {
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
