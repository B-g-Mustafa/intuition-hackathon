/**
 * Kiosk WebSocket Client
 * Handles connection to WebSocket server and message handling
 */

const KioskWSClient = (function() {
  // Configuration - dynamically determine WebSocket URL based on current host
  const WS_HOST = window.location.hostname || 'localhost';
  const WS_PORT = 8080;
  const WS_URL = `ws://${WS_HOST}:${WS_PORT}`;
  
  // State
  let socket = null;
  let sessionId = null;
  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 5;
  const RECONNECT_DELAY = 2000;
  
  // Callbacks
  let onStateUpdate = null;
  let onSessionCreated = null;
  let onPhoneConnected = null;
  let onPhoneDisconnected = null;
  let onConnectionChange = null;
  let onError = null;
  
  /**
   * Initialize WebSocket connection
   */
  function connect() {
    console.log('Connecting to WebSocket server...');
    updateConnectionStatus(false);
    
    try {
      socket = new WebSocket(`${WS_URL}?type=kiosk`);
      
      socket.onopen = handleOpen;
      socket.onmessage = handleMessage;
      socket.onclose = handleClose;
      socket.onerror = handleError;
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      scheduleReconnect();
    }
  }
  
  /**
   * Handle WebSocket open event
   */
  function handleOpen() {
    console.log('✓ WebSocket connected');
    reconnectAttempts = 0;
    updateConnectionStatus(true);
  }
  
  /**
   * Handle incoming messages
   * @param {MessageEvent} event 
   */
  function handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      console.log('← Received:', message.type);
      
      switch (message.type) {
        case 'SESSION_CREATED':
          sessionId = message.sessionId;
          if (onSessionCreated) onSessionCreated(message.sessionId, message.menu, message.state);
          break;
          
        case 'STATE_UPDATE':
          if (onStateUpdate) onStateUpdate(message.state, message.menu);
          break;
          
        case 'PHONE_CONNECTED':
          if (onPhoneConnected) onPhoneConnected();
          break;
          
        case 'PHONE_DISCONNECTED':
          if (onPhoneDisconnected) onPhoneDisconnected();
          break;
          
        case 'ERROR':
          console.error('Server error:', message.message);
          if (onError) onError(message.message);
          break;
          
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  }
  
  /**
   * Handle WebSocket close event
   */
  function handleClose() {
    console.log('✗ WebSocket disconnected');
    updateConnectionStatus(false);
    scheduleReconnect();
  }
  
  /**
   * Handle WebSocket error
   * @param {Event} error 
   */
  function handleError(error) {
    console.error('WebSocket error:', error);
    updateConnectionStatus(false);
  }
  
  /**
   * Schedule reconnection attempt
   */
  function scheduleReconnect() {
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts++;
      console.log(`Reconnecting in ${RECONNECT_DELAY}ms (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
      setTimeout(connect, RECONNECT_DELAY);
    } else {
      console.error('Max reconnection attempts reached');
      if (onError) onError('Unable to connect to server. Please refresh the page.');
    }
  }
  
  /**
   * Update connection status UI
   * @param {boolean} connected 
   */
  function updateConnectionStatus(connected) {
    if (onConnectionChange) onConnectionChange(connected);
  }
  
  /**
   * Send a message to the server
   * @param {object} message 
   */
  function send(message) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
      console.log('→ Sent:', message.type);
    } else {
      console.error('Cannot send message: WebSocket not connected');
    }
  }
  
  /**
   * Get current session ID
   * @returns {string|null}
   */
  function getSessionId() {
    return sessionId;
  }
  
  /**
   * Set callback handlers
   * @param {object} callbacks 
   */
  function setCallbacks(callbacks) {
    onStateUpdate = callbacks.onStateUpdate || null;
    onSessionCreated = callbacks.onSessionCreated || null;
    onPhoneConnected = callbacks.onPhoneConnected || null;
    onPhoneDisconnected = callbacks.onPhoneDisconnected || null;
    onConnectionChange = callbacks.onConnectionChange || null;
    onError = callbacks.onError || null;
  }
  
  // Public API
  return {
    connect,
    send,
    getSessionId,
    setCallbacks
  };
})();
