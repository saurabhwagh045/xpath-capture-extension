// Capture state
let isCapturing = false;
let hoveredElement = null;
let overlayElement = null;

// Initialize
function init() {
  createOverlay();
  setupMessageListener();
}

// Create highlight overlay
function createOverlay() {
  overlayElement = document.createElement('div');
  overlayElement.id = 'xpath-capture-overlay';
  overlayElement.style.cssText = `
    position: absolute;
    border: 3px solid #667eea;
    background: rgba(102, 126, 234, 0.1);
    pointer-events: none;
    z-index: 999999;
    display: none;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.3);
  `;
  document.body.appendChild(overlayElement);
}

// Setup message listener
function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'START_CAPTURE') {
      startCapture();
    } else if (message.type === 'STOP_CAPTURE') {
      stopCapture();
    }
  });
}

// Start capture mode
function startCapture() {
  isCapturing = true;
  document.addEventListener('mouseover', handleMouseOver);
  document.addEventListener('mouseout', handleMouseOut);
  document.addEventListener('click', handleClick, true);
  
  // Change cursor
  document.body.style.cursor = 'crosshair';
}

// Stop capture mode
function stopCapture() {
  isCapturing = false;
  document.removeEventListener('mouseover', handleMouseOver);
  document.removeEventListener('mouseout', handleMouseOut);
  document.removeEventListener('click', handleClick, true);
  
  // Reset cursor
  document.body.style.cursor = '';
  
  // Hide overlay
  if (overlayElement) {
    overlayElement.style.display = 'none';
  }
}

// Handle mouse over
function handleMouseOver(event) {
  if (!isCapturing) return;
  
  hoveredElement = event.target;
  highlightElement(hoveredElement);
}

// Handle mouse out
function handleMouseOut(event) {
  if (!isCapturing) return;
  
  if (overlayElement) {
    overlayElement.style.display = 'none';
  }
}

// Handle click
function handleClick(event) {
  if (!isCapturing) return;
  
  event.preventDefault();
  event.stopPropagation();
  
  const element = event.target;
  
  // Generate locators
  const capturedData = generateLocators(element);
  
  // Send to popup
  chrome.runtime.sendMessage({
    type: 'ELEMENT_CAPTURED',
    data: capturedData
  });
  
  // Stop capturing
  stopCapture();
}

// Highlight element
function highlightElement(element) {
  if (!overlayElement) return;
  
  const rect = element.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  
  overlayElement.style.display = 'block';
  overlayElement.style.top = (rect.top + scrollTop) + 'px';
  overlayElement.style.left = (rect.left + scrollLeft) + 'px';
  overlayElement.style.width = rect.width + 'px';
  overlayElement.style.height = rect.height + 'px';
}

// Generate locators for element
function generateLocators(element) {
  const xpath = generateXPath(element);
  const css = generateCSS(element);
  const fallbackXpath = generateFallbackXPath(element);
  const elementType = element.tagName.toLowerCase();
  const pageUrl = window.location.href;
  
  // Count matching elements
  const matchCount = countMatchingElements(xpath);
  
  return {
    xpath,
    css,
    fallback_xpath: fallbackXpath,
    element_type: elementType,
    page_url: pageUrl,
    match_count: matchCount
  };
}

// Generate XPath (relative with attributes)
function generateXPath(element) {
  // Try to use unique attributes first
  if (element.id) {
    return `//${element.tagName.toLowerCase()}[@id='${element.id}']`;
  }
  
  if (element.name) {
    return `//${element.tagName.toLowerCase()}[@name='${element.name}']`;
  }
  
  // Try data attributes
  const dataTestId = element.getAttribute('data-testid') || 
                     element.getAttribute('data-test-id') ||
                     element.getAttribute('data-test');
  if (dataTestId) {
    return `//${element.tagName.toLowerCase()}[@data-testid='${dataTestId}']`;
  }
  
  // Try text content for buttons, links, labels
  const textElements = ['button', 'a', 'label', 'span', 'div'];
  if (textElements.includes(element.tagName.toLowerCase())) {
    const text = element.textContent.trim();
    if (text && text.length < 50 && text.length > 0) {
      return `//${element.tagName.toLowerCase()}[text()='${text}']`;
    }
  }
  
  // Try class-based XPath
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.trim().split(/\s+/);
    if (classes.length > 0 && classes[0]) {
      return `//${element.tagName.toLowerCase()}[contains(@class, '${classes[0]}')]`;
    }
  }
  
  // Fallback to position-based XPath
  return getElementXPath(element);
}

// Generate CSS Selector
function generateCSS(element) {
  // Try ID
  if (element.id) {
    return `#${element.id}`;
  }
  
  // Try name
  if (element.name) {
    return `${element.tagName.toLowerCase()}[name="${element.name}"]`;
  }
  
  // Try data-testid
  const dataTestId = element.getAttribute('data-testid') || 
                     element.getAttribute('data-test-id') ||
                     element.getAttribute('data-test');
  if (dataTestId) {
    return `${element.tagName.toLowerCase()}[data-testid="${dataTestId}"]`;
  }
  
  // Try classes
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.trim().split(/\s+/).filter(c => c);
    if (classes.length > 0) {
      return `${element.tagName.toLowerCase()}.${classes.join('.')}`;
    }
  }
  
  // Fallback to nth-child
  return getCSSPath(element);
}

// Generate fallback XPath (position-based)
function generateFallbackXPath(element) {
  if (element.id) {
    return `//*[@id='${element.id}']`;
  }
  
  return getElementXPath(element);
}

// Get position-based XPath
function getElementXPath(element) {
  if (element.tagName.toLowerCase() === 'html') {
    return '/html';
  }
  
  if (element.tagName.toLowerCase() === 'body') {
    return '/html/body';
  }
  
  let ix = 0;
  const siblings = element.parentNode.childNodes;
  
  for (let i = 0; i < siblings.length; i++) {
    const sibling = siblings[i];
    
    if (sibling === element) {
      const tagName = element.tagName.toLowerCase();
      return `${getElementXPath(element.parentNode)}/${tagName}[${ix + 1}]`;
    }
    
    if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
      ix++;
    }
  }
}

// Get CSS path with nth-child
function getCSSPath(element) {
  if (element.tagName.toLowerCase() === 'html') {
    return 'html';
  }
  
  if (element.tagName.toLowerCase() === 'body') {
    return 'body';
  }
  
  let path = element.tagName.toLowerCase();
  
  if (element.id) {
    return `#${element.id}`;
  }
  
  const parent = element.parentNode;
  const siblings = Array.from(parent.children).filter(
    e => e.tagName === element.tagName
  );
  
  if (siblings.length > 1) {
    const index = siblings.indexOf(element) + 1;
    path += `:nth-child(${index})`;
  }
  
  if (parent && parent.tagName.toLowerCase() !== 'body') {
    return `${getCSSPath(parent)} > ${path}`;
  }
  
  return path;
}

// Count matching elements for validation
function countMatchingElements(xpath) {
  try {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
      null
    );
    return result.snapshotLength;
  } catch (e) {
    console.error('XPath evaluation error:', e);
    return -1;
  }
}

// Handle iframes
function handleIframes() {
  const iframes = document.querySelectorAll('iframe');
  
  iframes.forEach(iframe => {
    try {
      const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
      
      if (iframeDoc) {
        // Inject capture script into iframe
        const script = iframeDoc.createElement('script');
        script.textContent = `(${init.toString()})()`;
        iframeDoc.body.appendChild(script);
      }
    } catch (e) {
      // Cross-origin iframe - cannot access
      console.warn('Cannot access iframe:', e);
    }
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Handle iframes after page load
window.addEventListener('load', handleIframes);