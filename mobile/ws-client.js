/**
 * Mobile WebSocket Client
 * Handles connection to WebSocket server from mobile device
 */

const MobileWSClient = (function() {
  // Configuration - dynamically determine WebSocket URL based on current host
  const WS_HOST = window.location.hostname || 'localhost';
  const WS_PORT = 8080;
  const WS_URL = `ws://${WS_HOST}:${WS_PORT}`;
  
  // State
  let socket = null;
  let sessionId = null;
  let isConnected = false;
  
  // Callbacks
  let onSessionJoined = null;
  let onStateUpdate = null;
  let onConnectionChange = null;
  let onError = null;
  let onKioskDisconnected = null;
  
  /**
   * Connect to a session
   * @param {string} session - Session ID from QR code
   */
  function connect(session) {
    sessionId = session.toUpperCase().trim();
    console.log('Connecting to session:', sessionId);
    
    try {
      socket = new WebSocket(`${WS_URL}?type=phone&session=${sessionId}`);
      
      socket.onopen = handleOpen;
      socket.onmessage = handleMessage;
      socket.onclose = handleClose;
      socket.onerror = handleError;
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      if (onError) onError('Failed to connect. Please try again.');
    }
  }
  
  /**
   * Handle WebSocket open event
   */
  function handleOpen() {
    console.log('✓ WebSocket connected');
    isConnected = true;
    if (onConnectionChange) onConnectionChange(true);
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
        case 'SESSION_JOINED':
          if (onSessionJoined) {
            onSessionJoined(message.sessionId, message.menu, message.state);
          }
          break;
          
        case 'STATE_UPDATE':
          if (onStateUpdate) {
            onStateUpdate(message.state, message.menu);
          }
          break;
          
        case 'KIOSK_DISCONNECTED':
          if (onKioskDisconnected) onKioskDisconnected();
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
    isConnected = false;
    if (onConnectionChange) onConnectionChange(false);
  }
  
  /**
   * Handle WebSocket error
   * @param {Event} error 
   */
  function handleError(error) {
    console.error('WebSocket error:', error);
    if (onError) onError('Connection error. Please try again.');
  }
  
  /**
   * Send a message to the server
   * @param {object} message 
   */
  function send(message) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
      console.log('→ Sent:', message.type);
      return true;
    } else {
      console.error('Cannot send message: WebSocket not connected');
      if (onError) onError('Not connected. Please reconnect.');
      return false;
    }
  }
  
  /**
   * Check if connected
   * @returns {boolean}
   */
  function getIsConnected() {
    return isConnected;
  }
  
  /**
   * Get current session ID
   * @returns {string|null}
   */
  function getSessionId() {
    return sessionId;
  }
  
  /**
   * Disconnect from server
   */
  function disconnect() {
    if (socket) {
      socket.close();
      socket = null;
    }
    isConnected = false;
    sessionId = null;
  }
  
  /**
   * Set callback handlers
   * @param {object} callbacks 
   */
  function setCallbacks(callbacks) {
    onSessionJoined = callbacks.onSessionJoined || null;
    onStateUpdate = callbacks.onStateUpdate || null;
    onConnectionChange = callbacks.onConnectionChange || null;
    onError = callbacks.onError || null;
    onKioskDisconnected = callbacks.onKioskDisconnected || null;
  }
  
  // Public API
  return {
    connect,
    disconnect,
    send,
    getIsConnected,
    getSessionId,
    setCallbacks
  };
})();
