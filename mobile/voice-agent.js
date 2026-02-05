/**
 * AI Voice Agent
 * Handles text-to-speech narration and speech recognition
 * Uses Web Speech API
 */

const VoiceAgent = (function() {
  // State
  let isEnabled = true;
  let isSpeaking = false;
  let isListening = false;
  let recognition = null;
  
  // Callbacks
  let onCommand = null;
  let onListeningChange = null;
  
  // Speech synthesis
  const synth = window.speechSynthesis;
  
  // Command mappings for each screen
  const COMMAND_PATTERNS = {
    // Welcome screen
    'start order': 'START_ORDER',
    'start': 'START_ORDER',
    'begin': 'START_ORDER',
    'order': 'START_ORDER',
    
    // Categories
    'burgers': 'SELECT_CATEGORY:burgers',
    'burger': 'SELECT_CATEGORY:burgers',
    'chicken': 'SELECT_CATEGORY:fried_chicken',
    'fried chicken': 'SELECT_CATEGORY:fried_chicken',
    'sides': 'SELECT_CATEGORY:sides',
    'side': 'SELECT_CATEGORY:sides',
    'drinks': 'SELECT_CATEGORY:drinks',
    'drink': 'SELECT_CATEGORY:drinks',
    'beverages': 'SELECT_CATEGORY:drinks',
    
    // Items - Burgers
    'classic burger': 'SELECT_ITEM:classic_burger',
    'classic': 'SELECT_ITEM:classic_burger',
    'cheese burger': 'SELECT_ITEM:cheese_burger',
    'cheeseburger': 'SELECT_ITEM:cheese_burger',
    'cheese': 'SELECT_ITEM:cheese_burger',
    'veggie burger': 'SELECT_ITEM:veggie_burger',
    'veggie': 'SELECT_ITEM:veggie_burger',
    'vegetarian': 'SELECT_ITEM:veggie_burger',
    
    // Items - Chicken
    'chicken wings': 'SELECT_ITEM:chicken_wings',
    'wings': 'SELECT_ITEM:chicken_wings',
    'chicken tenders': 'SELECT_ITEM:chicken_tenders',
    'tenders': 'SELECT_ITEM:chicken_tenders',
    'chicken sandwich': 'SELECT_ITEM:chicken_sandwich',
    'sandwich': 'SELECT_ITEM:chicken_sandwich',
    
    // Items - Sides
    'french fries': 'SELECT_ITEM:french_fries',
    'fries': 'SELECT_ITEM:french_fries',
    'onion rings': 'SELECT_ITEM:onion_rings',
    'rings': 'SELECT_ITEM:onion_rings',
    'coleslaw': 'SELECT_ITEM:coleslaw',
    'slaw': 'SELECT_ITEM:coleslaw',
    
    // Items - Drinks
    'cola': 'SELECT_ITEM:cola',
    'coke': 'SELECT_ITEM:cola',
    'lemonade': 'SELECT_ITEM:lemonade',
    'lemon': 'SELECT_ITEM:lemonade',
    'water': 'SELECT_ITEM:water',
    
    // Confirmation
    'confirm': 'CONFIRM_ITEM',
    'add': 'CONFIRM_ITEM',
    'add to cart': 'CONFIRM_ITEM',
    'yes': 'CONFIRM_ITEM',
    'cancel': 'CANCEL_ITEM',
    'no': 'CANCEL_ITEM',
    
    // Cart
    'checkout': 'CHECKOUT',
    'check out': 'CHECKOUT',
    'pay': 'CHECKOUT',
    'add more': 'ADD_MORE',
    'more': 'ADD_MORE',
    'continue': 'ADD_MORE',
    'view cart': 'VIEW_CART',
    'cart': 'VIEW_CART',
    'my cart': 'VIEW_CART',
    'show cart': 'VIEW_CART',
    
    // Payment
    'card': 'SELECT_PAYMENT:card',
    'credit card': 'SELECT_PAYMENT:card',
    'debit card': 'SELECT_PAYMENT:card',
    'mobile': 'SELECT_PAYMENT:mobile_pay',
    'mobile pay': 'SELECT_PAYMENT:mobile_pay',
    'phone': 'SELECT_PAYMENT:mobile_pay',
    'apple pay': 'SELECT_PAYMENT:mobile_pay',
    'google pay': 'SELECT_PAYMENT:mobile_pay',
    
    // Navigation
    'back': 'GO_BACK',
    'go back': 'GO_BACK',
    'previous': 'GO_BACK',
    
    // New order
    'new order': 'NEW_ORDER',
    'start over': 'NEW_ORDER',
    'restart': 'NEW_ORDER'
  };
  
  /**
   * Initialize voice agent
   */
  function init() {
    console.log('🎤 Voice Agent initializing...');
    
    // Initialize speech recognition if available
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      
      recognition.onresult = handleSpeechResult;
      recognition.onerror = handleSpeechError;
      recognition.onend = handleSpeechEnd;
      
      console.log('✓ Speech recognition available');
    } else {
      console.log('✗ Speech recognition not available');
    }
    
    // Check speech synthesis
    if (synth) {
      console.log('✓ Speech synthesis available');
    } else {
      console.log('✗ Speech synthesis not available');
    }
  }
  
  /**
   * Speak text aloud
   * @param {string} text - Text to speak
   * @param {boolean} priority - If true, cancel current speech
   */
  function speak(text, priority = false) {
    if (!isEnabled || !synth) return;
    
    // Cancel current speech if priority
    if (priority && isSpeaking) {
      synth.cancel();
    }
    
    // Wait for current speech to finish
    if (isSpeaking && !priority) {
      synth.cancel();
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1;
    utterance.volume = 1;
    
    utterance.onstart = () => {
      isSpeaking = true;
    };
    
    utterance.onend = () => {
      isSpeaking = false;
    };
    
    utterance.onerror = (event) => {
      console.error('Speech error:', event);
      isSpeaking = false;
    };
    
    synth.speak(utterance);
  }
  
  /**
   * Get narration text for current screen
   * @param {object} state - Current app state
   * @param {object} menu - Menu data
   * @returns {string}
   */
  function getNarration(state, menu) {
    const screen = state.currentScreen;
    
    switch (screen) {
      case 'welcome':
        return "You are at the welcome screen. Say 'start order' to begin.";
        
      case 'category':
        return "You can choose burgers, fried chicken, sides, or drinks. Say a category name or tap a button.";
        
      case 'items': {
        const category = getCategoryById(state.selectedCategory);
        if (category) {
          const itemNames = category.items.map(i => i.name).join(', ');
          return `You are in ${category.name}. Available items are: ${itemNames}. Say an item name to select it. You can also say a category name to switch, or say 'cart' to view your cart.`;
        }
        return "Select an item from the list. Say 'cart' to view your cart.";
      }
      
      case 'confirm': {
        const item = getItemById(state.selectedItem);
        if (item) {
          const priceText = speakPrice(item.price);
          return `You selected ${item.name} costing ${priceText}. Say 'confirm' to add it to the cart, or 'cancel' to go back.`;
        }
        return "Confirm your selection.";
      }
      
      case 'cart': {
        const cart = state.cart || [];
        if (cart.length === 0) {
          return "Your cart is empty. Say 'add more' to browse items.";
        }
        const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
        const total = calculateCartTotal(cart);
        const totalText = speakPrice(total);
        return `Your cart contains ${itemCount} item${itemCount > 1 ? 's' : ''}. Total is ${totalText}. Say 'checkout' to pay, or 'add more' for more items.`;
      }
      
      case 'payment':
        return "Choose a payment method. Say 'card' or 'mobile pay'.";
        
      case 'complete': {
        const orderNum = state.orderNumber || 0;
        return `Your order is confirmed. Please wait for order number ${speakNumber(orderNum)}. Say 'new order' to start again.`;
      }
      
      default:
        return "Welcome to the food ordering app.";
    }
  }
  
  /**
   * Convert price in cents to spoken text
   * @param {number} cents 
   * @returns {string}
   */
  function speakPrice(cents) {
    const dollars = Math.floor(cents / 100);
    const remainingCents = cents % 100;
    
    if (remainingCents === 0) {
      return `${speakNumber(dollars)} dollar${dollars !== 1 ? 's' : ''}`;
    } else {
      return `${speakNumber(dollars)} dollar${dollars !== 1 ? 's' : ''} and ${speakNumber(remainingCents)} cents`;
    }
  }
  
  /**
   * Convert number to spoken text
   * @param {number} num 
   * @returns {string}
   */
  function speakNumber(num) {
    const words = [
      'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'
    ];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    
    if (num < 20) return words[num];
    if (num < 100) {
      const ten = Math.floor(num / 10);
      const one = num % 10;
      return one === 0 ? tens[ten] : `${tens[ten]} ${words[one]}`;
    }
    return num.toString();
  }
  
  /**
   * Start listening for voice commands
   */
  function startListening() {
    if (!recognition) {
      console.log('Speech recognition not available');
      return false;
    }
    
    if (isListening) {
      console.log('Already listening');
      return true;
    }
    
    // Stop speaking first
    if (synth) {
      synth.cancel();
    }
    
    try {
      recognition.start();
      isListening = true;
      if (onListeningChange) onListeningChange(true);
      console.log('🎤 Listening...');
      return true;
    } catch (error) {
      console.error('Failed to start recognition:', error);
      return false;
    }
  }
  
  /**
   * Stop listening
   */
  function stopListening() {
    if (recognition && isListening) {
      recognition.stop();
      isListening = false;
      if (onListeningChange) onListeningChange(false);
    }
  }
  
  /**
   * Handle speech recognition result
   * @param {SpeechRecognitionEvent} event 
   */
  function handleSpeechResult(event) {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    console.log('Heard:', transcript);
    
    // Find matching command
    const command = matchCommand(transcript);
    
    if (command && onCommand) {
      onCommand(command);
    } else {
      speak("Sorry, I didn't understand that. Please try again.");
    }
  }
  
  /**
   * Match transcript to command
   * @param {string} transcript 
   * @returns {object|null}
   */
  function matchCommand(transcript) {
    // Exact match
    if (COMMAND_PATTERNS[transcript]) {
      return parseCommand(COMMAND_PATTERNS[transcript]);
    }
    
    // Partial match - find best match
    for (const [phrase, command] of Object.entries(COMMAND_PATTERNS)) {
      if (transcript.includes(phrase)) {
        return parseCommand(command);
      }
    }
    
    return null;
  }
  
  /**
   * Parse command string to object
   * @param {string} commandStr 
   * @returns {object}
   */
  function parseCommand(commandStr) {
    const [type, value] = commandStr.split(':');
    
    switch (type) {
      case 'SELECT_CATEGORY':
        return { type: 'SELECT_CATEGORY', categoryId: value };
      case 'SELECT_ITEM':
        return { type: 'SELECT_ITEM', itemId: value };
      case 'SELECT_PAYMENT':
        return { type: 'SELECT_PAYMENT', method: value };
      default:
        return { type };
    }
  }
  
  /**
   * Handle speech recognition error
   * @param {SpeechRecognitionError} event 
   */
  function handleSpeechError(event) {
    console.error('Speech recognition error:', event.error);
    isListening = false;
    if (onListeningChange) onListeningChange(false);
    
    if (event.error === 'not-allowed') {
      speak("Microphone access denied. Please enable microphone permissions.");
    }
  }
  
  /**
   * Handle speech recognition end
   */
  function handleSpeechEnd() {
    isListening = false;
    if (onListeningChange) onListeningChange(false);
  }
  
  /**
   * Toggle voice enabled state
   * @returns {boolean} New state
   */
  function toggle() {
    isEnabled = !isEnabled;
    
    if (!isEnabled && synth) {
      synth.cancel();
    }
    
    return isEnabled;
  }
  
  /**
   * Set callback handlers
   * @param {object} callbacks 
   */
  function setCallbacks(callbacks) {
    onCommand = callbacks.onCommand || null;
    onListeningChange = callbacks.onListeningChange || null;
  }
  
  /**
   * Check if voice is enabled
   * @returns {boolean}
   */
  function getIsEnabled() {
    return isEnabled;
  }
  
  /**
   * Check if currently listening
   * @returns {boolean}
   */
  function getIsListening() {
    return isListening;
  }
  
  // Initialize on load
  init();
  
  // Public API
  return {
    speak,
    getNarration,
    startListening,
    stopListening,
    toggle,
    setCallbacks,
    getIsEnabled,
    getIsListening
  };
})();
