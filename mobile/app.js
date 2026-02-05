/**
 * Main Mobile App
 * Controls the mobile PWA UI and coordinates between voice agent and WebSocket
 */

(function() {
  'use strict';
  
  // DOM Elements
  const connectScreen = document.getElementById('connect-screen');
  const mainScreen = document.getElementById('main-screen');
  const connectError = document.getElementById('connect-error');
  const headerTitle = document.getElementById('header-title');
  const connectionDot = document.querySelector('.connection-dot');
  const voiceToggle = document.getElementById('voice-toggle');
  const contentArea = document.getElementById('content-area');
  const voiceText = document.getElementById('voice-text');
  const speakBtn = document.getElementById('speak-btn');
  
  // State
  let currentState = null;
  let menuData = null;
  let sessionIdFromUrl = null;
  
  /**
   * Initialize the mobile app
   */
  function init() {
    console.log('📱 Mobile App Starting...');
    
    // Check for session in URL params (MANDATORY - no manual input allowed)
    const urlParams = new URLSearchParams(window.location.search);
    sessionIdFromUrl = urlParams.get('session');
    
    if (!sessionIdFromUrl || sessionIdFromUrl.trim().length < 4) {
      // No session ID in URL - show error, do NOT allow manual input
      showError('No session code found. Please scan the QR code on the kiosk.');
      console.error('Missing or invalid session parameter in URL');
      return; // Stop initialization - cannot proceed without session
    }
    
    // Session ID found in URL - proceed with auto-connect
    console.log('Session ID from URL:', sessionIdFromUrl);
    
    // Set up WebSocket callbacks
    MobileWSClient.setCallbacks({
      onSessionJoined: handleSessionJoined,
      onStateUpdate: handleStateUpdate,
      onConnectionChange: handleConnectionChange,
      onError: handleError,
      onKioskDisconnected: handleKioskDisconnected
    });
    
    // Set up Voice Agent callbacks
    VoiceAgent.setCallbacks({
      onCommand: handleVoiceCommand,
      onListeningChange: handleListeningChange
    });
    
    // Set up event listeners for main screen (not connect screen)
    voiceToggle.addEventListener('click', toggleVoice);
    speakBtn.addEventListener('click', handleMicClick);
    
    // Event delegation for content buttons
    contentArea.addEventListener('click', handleContentClick);
    
    // Auto-connect immediately using session from URL
    connectToSession(sessionIdFromUrl);
  }
  
  /**
   * Connect to session using session ID from URL
   * @param {string} sessionId - Session ID from URL parameter
   */
  function connectToSession(sessionId) {
    sessionId = sessionId.trim().toUpperCase();
    
    if (!sessionId || sessionId.length < 4) {
      showError('Invalid session code. Please scan the QR code again.');
      return;
    }
    
    console.log('Connecting to session:', sessionId);
    MobileWSClient.connect(sessionId);
  }
  
  /**
   * Handle successful session join
   * @param {string} sessionId 
   * @param {object} menu 
   * @param {object} state 
   */
  function handleSessionJoined(sessionId, menu, state) {
    console.log('✓ Joined session:', sessionId);
    
    menuData = menu;
    currentState = state;
    
    // Switch to main screen
    connectScreen.classList.add('hidden');
    mainScreen.classList.remove('hidden');
    
    // Update header
    headerTitle.textContent = `Session: ${sessionId}`;
    
    // Render and narrate
    renderScreen();
    narrateScreen();
  }
  
  /**
   * Handle state updates
   * @param {object} state 
   * @param {object} menu 
   */
  function handleStateUpdate(state, menu) {
    const screenChanged = currentState?.currentScreen !== state.currentScreen;
    
    currentState = state;
    if (menu) menuData = menu;
    
    renderScreen();
    
    // Narrate only if screen changed
    if (screenChanged) {
      narrateScreen();
    }
  }
  
  /**
   * Handle connection status change
   * @param {boolean} connected 
   */
  function handleConnectionChange(connected) {
    if (connected) {
      connectionDot.classList.add('connected');
      connectionDot.classList.remove('disconnected');
    } else {
      connectionDot.classList.remove('connected');
      connectionDot.classList.add('disconnected');
    }
  }
  
  /**
   * Handle errors
   * @param {string} message 
   */
  function handleError(message) {
    console.error('Error:', message);
    
    if (mainScreen.classList.contains('hidden')) {
      // Still on connect screen - show error
      showError(message);
      // Hide the loading spinner by adding a class
      const spinner = document.querySelector('.loading-spinner');
      if (spinner) spinner.style.display = 'none';
    } else {
      // On main screen
      VoiceAgent.speak('Error: ' + message);
    }
  }
  
  /**
   * Handle kiosk disconnection
   */
  function handleKioskDisconnected() {
    VoiceAgent.speak('The kiosk has disconnected. Please scan the QR code again.');
    
    // Return to connect screen
    mainScreen.classList.add('hidden');
    connectScreen.classList.remove('hidden');
    showError('Kiosk disconnected. Please scan the QR code again.');
  }
  
  /**
   * Handle voice command from Voice Agent
   * @param {object} command 
   */
  function handleVoiceCommand(command) {
    console.log('Voice command:', command);
    MobileWSClient.send(command);
  }
  
  /**
   * Handle listening state change
   * @param {boolean} isListening 
   */
  function handleListeningChange(isListening) {
    if (isListening) {
      speakBtn.classList.add('listening');
      voiceText.textContent = '🎤 Listening...';
    } else {
      speakBtn.classList.remove('listening');
      updateVoiceText();
    }
  }
  
  /**
   * Toggle voice on/off
   */
  function toggleVoice() {
    const enabled = VoiceAgent.toggle();
    voiceToggle.textContent = enabled ? '🔊' : '🔇';
    voiceToggle.classList.toggle('muted', !enabled);
  }
  
  /**
   * Handle microphone button click
   */
  function handleMicClick() {
    if (VoiceAgent.getIsListening()) {
      VoiceAgent.stopListening();
    } else {
      VoiceAgent.startListening();
    }
  }
  
  /**
   * Handle clicks in content area
   * @param {Event} event 
   */
  function handleContentClick(event) {
    const target = event.target.closest('[data-action], [data-category], [data-item]');
    if (!target) return;
    
    let message = null;
    
    if (target.dataset.category) {
      message = { type: 'SELECT_CATEGORY', categoryId: target.dataset.category };
    } else if (target.dataset.item) {
      message = { type: 'SELECT_ITEM', itemId: target.dataset.item };
    } else if (target.dataset.action) {
      message = { type: target.dataset.action };
      
      if (target.dataset.action === 'SELECT_PAYMENT') {
        message.method = target.dataset.method;
      }
    }
    
    if (message) {
      MobileWSClient.send(message);
    }
  }
  
  /**
   * Render current screen
   */
  function renderScreen() {
    if (!currentState) {
      contentArea.innerHTML = '<p class="text-center">Loading...</p>';
      return;
    }
    
    const screen = currentState.currentScreen;
    
    switch (screen) {
      case 'welcome':
        renderWelcome();
        break;
      case 'category':
        renderCategories();
        break;
      case 'items':
        renderItems();
        break;
      case 'confirm':
        renderConfirm();
        break;
      case 'cart':
        renderCart();
        break;
      case 'payment':
        renderPayment();
        break;
      case 'complete':
        renderComplete();
        break;
      default:
        renderWelcome();
    }
    
    updateVoiceText();
  }
  
  /**
   * Render welcome screen
   */
  function renderWelcome() {
    contentArea.innerHTML = `
      <div class="welcome-message">
        <div class="icon">🍔</div>
        <h1 class="screen-title">Welcome!</h1>
        <p class="mb-md">Tap the button below to start your order</p>
      </div>
      <div class="action-buttons">
        <button class="btn btn-primary" data-action="START_ORDER">
          Start Order
        </button>
      </div>
    `;
  }
  
  /**
   * Render category selection
   */
  function renderCategories() {
    const categories = menuData?.categories || [];
    
    contentArea.innerHTML = `
      <h2 class="screen-title">Select Category</h2>
      <div class="action-buttons">
        ${categories.map(cat => `
          <button class="category-btn" data-category="${cat.id}">
            <span class="category-icon">${cat.icon}</span>
            <span>${cat.name}</span>
          </button>
        `).join('')}
        <button class="btn btn-outline" data-action="GO_BACK">Back</button>
      </div>
    `;
  }
  
  /**
   * Render items for selected category
   */
  function renderItems() {
    const categories = menuData?.categories || [];
    const selectedCategoryId = currentState.selectedCategory || (categories[0]?.id || null);
    const category = getCategoryById(selectedCategoryId);
    const cartCount = getCartCount();
    
    if (!category) {
      renderCategories();
      return;
    }
    
    contentArea.innerHTML = `
      <div class="mobile-split-header">
        <h2 class="screen-title">${category.icon} ${category.name}</h2>
        <button class="cart-btn" data-action="VIEW_CART">
          🛒 ${cartCount > 0 ? `(${cartCount})` : ''}
        </button>
      </div>
      
      <!-- Category tabs for quick switching -->
      <div class="category-tabs">
        ${categories.map(cat => `
          <button class="category-tab ${cat.id === selectedCategoryId ? 'active' : ''}" 
                  data-category="${cat.id}">
            ${cat.icon}
          </button>
        `).join('')}
      </div>
      
      <div class="action-buttons">
        ${category.items.map((item, i) => `
          <div class="item-card" data-item="${item.id}">
            <div class="item-info">
              <div class="item-name">${i + 1}. ${item.name}</div>
              <div class="item-description">${item.description}</div>
            </div>
            <div class="item-price">${formatPrice(item.price)}</div>
          </div>
        `).join('')}
      </div>
    `;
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
   * Render item confirmation
   */
  function renderConfirm() {
    const item = getItemById(currentState.selectedItem);
    
    if (!item) {
      renderItems();
      return;
    }
    
    contentArea.innerHTML = `
      <h2 class="screen-title">Confirm Item</h2>
      <div class="confirm-details">
        <div class="confirm-item-name">${item.name}</div>
        <div class="confirm-item-price">${formatPrice(item.price)}</div>
      </div>
      <div class="action-buttons">
        <button class="btn btn-secondary" data-action="CONFIRM_ITEM">
          Add to Cart
        </button>
        <button class="btn btn-outline" data-action="CANCEL_ITEM">
          Cancel
        </button>
      </div>
    `;
  }
  
  /**
   * Render cart
   */
  function renderCart() {
    const cart = currentState.cart || [];
    const isEmpty = cart.length === 0;
    
    let cartHtml = '';
    
    if (isEmpty) {
      cartHtml = '<div class="empty-cart">Your cart is empty</div>';
    } else {
      const total = calculateCartTotal(cart);
      
      cartHtml = `
        ${cart.map(cartItem => {
          const item = getItemById(cartItem.itemId);
          if (!item) return '';
          return `
            <div class="cart-item">
              <span>${item.name} x${cartItem.quantity}</span>
              <span class="item-price">${formatPrice(item.price * cartItem.quantity)}</span>
            </div>
          `;
        }).join('')}
        <div class="cart-total">
          Total: <span class="cart-total-amount">${formatPrice(total)}</span>
        </div>
      `;
    }
    
    contentArea.innerHTML = `
      <h2 class="screen-title">🛒 Your Cart</h2>
      ${cartHtml}
      <div class="action-buttons">
        ${!isEmpty ? '<button class="btn btn-primary" data-action="CHECKOUT">Checkout</button>' : ''}
        <button class="btn btn-secondary" data-action="ADD_MORE">Add More</button>
      </div>
    `;
  }
  
  /**
   * Render payment options
   */
  function renderPayment() {
    contentArea.innerHTML = `
      <h2 class="screen-title">💳 Payment</h2>
      <p class="text-center mb-md">Choose payment method</p>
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
      <div class="action-buttons">
        <button class="btn btn-outline" data-action="GO_BACK">Back</button>
      </div>
    `;
  }
  
  /**
   * Render order complete
   */
  function renderComplete() {
    const orderNumber = currentState.orderNumber || '??';
    
    contentArea.innerHTML = `
      <div class="success-container">
        <div class="success-icon">✅</div>
        <h2 class="screen-title">Order Confirmed!</h2>
        <div class="order-number">#${orderNumber}</div>
        <p class="order-message">Please wait for your order</p>
      </div>
      <div class="action-buttons">
        <button class="btn btn-primary" data-action="NEW_ORDER">
          New Order
        </button>
      </div>
    `;
  }
  
  /**
   * Narrate current screen
   */
  function narrateScreen() {
    if (!currentState || !menuData) return;
    
    const narration = VoiceAgent.getNarration(currentState, menuData);
    VoiceAgent.speak(narration);
  }
  
  /**
   * Update voice panel text
   */
  function updateVoiceText() {
    if (!currentState) return;
    
    const hints = {
      welcome: "Say 'start order' or tap the button",
      category: "Say a category name like 'burgers'",
      items: "Say an item name to select it",
      confirm: "Say 'confirm' or 'cancel'",
      cart: "Say 'checkout' or 'add more'",
      payment: "Say 'card' or 'mobile pay'",
      complete: "Say 'new order' to start again"
    };
    
    voiceText.textContent = hints[currentState.currentScreen] || "Say a command or tap a button";
  }
  
  /**
   * Show error message
   * @param {string} message 
   */
  function showError(message) {
    connectError.textContent = message;
    connectError.classList.remove('hidden');
  }
  
  /**
   * Hide error message
   */
  function hideError() {
    connectError.classList.add('hidden');
  }
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
