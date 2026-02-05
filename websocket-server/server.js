/**
 * WebSocket Server for Kiosk-Phone Communication
 * Handles session management and message relay between kiosk and mobile devices.
 */

const WebSocket = require('ws');
const http = require('http');
const { MENU_DATA } = require('../shared/menu-schema.js');

// Configuration
const PORT = process.env.PORT || 8080;

// Create HTTP server
const server = http.createServer((req, res) => {
  // Enable CORS for all origins
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check endpoint
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', sessions: sessions.size }));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

// Create WebSocket server
const wss = new WebSocket.Server({ server });

// Session storage: sessionId -> { kiosk: WebSocket, phone: WebSocket, state: {} }
const sessions = new Map();

/**
 * Generate a short, readable session ID
 * @returns {string}
 */
function generateSessionId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/**
 * Get initial order state
 * @returns {object}
 */
function getInitialState() {
  return {
    currentScreen: 'welcome',
    selectedCategory: null,
    selectedItem: null,
    cart: [],
    orderNumber: null,
    paymentMethod: null
  };
}

/**
 * Send message to a WebSocket client
 * @param {WebSocket} ws 
 * @param {object} message 
 */
function sendMessage(ws, message) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
    console.log('→ Sent:', message.type);
  }
}

/**
 * Broadcast state to all connected clients in a session
 * @param {string} sessionId 
 */
function broadcastState(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) return;

  const stateMessage = {
    type: 'STATE_UPDATE',
    state: session.state,
    menu: MENU_DATA
  };

  sendMessage(session.kiosk, stateMessage);
  sendMessage(session.phone, stateMessage);
}

/**
 * Handle incoming WebSocket messages
 * @param {WebSocket} ws 
 * @param {string} sessionId 
 * @param {object} message 
 */
function handleMessage(ws, sessionId, message) {
  const session = sessions.get(sessionId);
  if (!session) {
    sendMessage(ws, { type: 'ERROR', message: 'Session not found' });
    return;
  }

  console.log(`← Received [${sessionId}]:`, message.type);

  switch (message.type) {
    case 'START_ORDER':
      session.state.currentScreen = 'category';
      session.state.cart = [];
      break;

    case 'SELECT_CATEGORY':
      session.state.currentScreen = 'items';
      session.state.selectedCategory = message.categoryId;
      break;

    case 'SELECT_ITEM':
      session.state.currentScreen = 'confirm';
      session.state.selectedItem = message.itemId;
      break;

    case 'CONFIRM_ITEM':
      // Add item to cart
      const existingItem = session.state.cart.find(i => i.itemId === session.state.selectedItem);
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        session.state.cart.push({ itemId: session.state.selectedItem, quantity: 1 });
      }
      session.state.selectedItem = null;
      // After adding to cart, return to items screen (split layout stays visible)
      session.state.currentScreen = 'items';
      break;

    case 'CANCEL_ITEM':
      session.state.selectedItem = null;
      session.state.currentScreen = 'items';
      break;

    case 'VIEW_CART':
      session.state.currentScreen = 'cart';
      break;

    case 'ADD_MORE':
      // Return to items screen (split layout)
      session.state.currentScreen = 'items';
      break;

    case 'CHECKOUT':
      session.state.currentScreen = 'payment';
      break;

    case 'SELECT_PAYMENT':
      session.state.paymentMethod = message.method;
      session.state.orderNumber = Math.floor(Math.random() * 100) + 1;
      session.state.currentScreen = 'complete';
      break;

    case 'GO_BACK':
      // Handle navigation back
      const screenOrder = ['welcome', 'category', 'items', 'confirm', 'cart', 'payment', 'complete'];
      const currentIndex = screenOrder.indexOf(session.state.currentScreen);
      if (currentIndex > 0) {
        // Special handling for back navigation
        if (session.state.currentScreen === 'items') {
          session.state.currentScreen = 'category';
          session.state.selectedCategory = null;
        } else if (session.state.currentScreen === 'confirm') {
          session.state.currentScreen = 'items';
          session.state.selectedItem = null;
        } else if (session.state.currentScreen === 'payment') {
          session.state.currentScreen = 'cart';
        } else if (session.state.currentScreen === 'cart') {
          session.state.currentScreen = 'category';
        } else {
          session.state.currentScreen = screenOrder[currentIndex - 1];
        }
      }
      break;

    case 'NEW_ORDER':
      session.state = getInitialState();
      break;

    default:
      console.log('Unknown message type:', message.type);
  }

  // Broadcast updated state to all clients
  broadcastState(sessionId);
}

// Handle WebSocket connections
wss.on('connection', (ws, req) => {
  // Parse URL parameters
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const clientType = url.searchParams.get('type'); // 'kiosk' or 'phone'
  let sessionId = url.searchParams.get('session');
  
  // Normalize session ID to uppercase for consistent lookup
  if (sessionId) {
    sessionId = sessionId.toUpperCase().trim();
  }

  console.log(`New connection: type=${clientType}, session=${sessionId}`);

  // Kiosk creates a new session
  if (clientType === 'kiosk') {
    sessionId = generateSessionId();
    sessions.set(sessionId, {
      kiosk: ws,
      phone: null,
      state: getInitialState()
    });
    
    // Send session info to kiosk
    sendMessage(ws, {
      type: 'SESSION_CREATED',
      sessionId: sessionId,
      menu: MENU_DATA,
      state: sessions.get(sessionId).state
    });
    
    console.log(`✓ Kiosk session created: ${sessionId}`);
  }
  // Phone joins an existing session
  else if (clientType === 'phone' && sessionId) {
    const session = sessions.get(sessionId);
    if (session) {
      session.phone = ws;
      
      // Send session info to phone
      sendMessage(ws, {
        type: 'SESSION_JOINED',
        sessionId: sessionId,
        menu: MENU_DATA,
        state: session.state
      });
      
      // Notify kiosk that phone connected
      sendMessage(session.kiosk, {
        type: 'PHONE_CONNECTED'
      });
      
      console.log(`✓ Phone joined session: ${sessionId}`);
    } else {
      sendMessage(ws, {
        type: 'ERROR',
        message: 'Session not found. Please scan QR code again.'
      });
      ws.close();
      return;
    }
  } else {
    sendMessage(ws, {
      type: 'ERROR',
      message: 'Invalid connection parameters'
    });
    ws.close();
    return;
  }

  // Handle incoming messages
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      handleMessage(ws, sessionId, message);
    } catch (error) {
      console.error('Error parsing message:', error);
      sendMessage(ws, { type: 'ERROR', message: 'Invalid message format' });
    }
  });

  // Handle disconnection
  ws.on('close', () => {
    const session = sessions.get(sessionId);
    if (session) {
      if (session.kiosk === ws) {
        console.log(`✗ Kiosk disconnected: ${sessionId}`);
        // Notify phone if connected
        sendMessage(session.phone, { type: 'KIOSK_DISCONNECTED' });
        sessions.delete(sessionId);
      } else if (session.phone === ws) {
        console.log(`✗ Phone disconnected: ${sessionId}`);
        session.phone = null;
        // Notify kiosk
        sendMessage(session.kiosk, { type: 'PHONE_DISCONNECTED' });
      }
    }
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Start server
server.listen(PORT, () => {
  console.log('═══════════════════════════════════════');
  console.log(`  🍔 Food Ordering WebSocket Server`);
  console.log(`  Running on port ${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/health`);
  console.log('═══════════════════════════════════════');
});
