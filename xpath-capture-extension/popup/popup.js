// DOM Elements
const startCaptureBtn = document.getElementById('startCaptureBtn');
const stopCaptureBtn = document.getElementById('stopCaptureBtn');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const captureDisplay = document.getElementById('captureDisplay');
const locatorNameInput = document.getElementById('locatorName');
const saveBtn = document.getElementById('saveBtn');
const nameError = document.getElementById('nameError');
const downloadBtn = document.getElementById('downloadBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const locatorsList = document.getElementById('locatorsList');
const locatorCount = document.getElementById('locatorCount');

// Copy buttons
const copyXpathBtn = document.getElementById('copyXpathBtn');
const copyCssBtn = document.getElementById('copyCssBtn');
const copyFallbackBtn = document.getElementById('copyFallbackBtn');

// State
let isCapturing = false;
let currentCapturedData = null;
let savedLocators = {};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSavedLocators();
  renderLocatorsList();
  setupEventListeners();
  
  // Check for pending capture from content script
  checkPendingCapture();
});

// Check for pending capture data
async function checkPendingCapture() {
  const result = await chrome.storage.local.get('pendingCapture');
  if (result.pendingCapture) {
    // Display the pending capture
    displayCapturedElement(result.pendingCapture);
    // Clear the pending data
    await chrome.storage.local.remove('pendingCapture');
  }
}

// Setup Event Listeners
function setupEventListeners() {
  startCaptureBtn.addEventListener('click', startCapture);
  stopCaptureBtn.addEventListener('click', stopCapture);
  saveBtn.addEventListener('click', saveLocator);
  downloadBtn.addEventListener('click', downloadJSON);
  clearAllBtn.addEventListener('click', clearAllLocators);
  
  // Copy buttons
  copyXpathBtn.addEventListener('click', () => copyToClipboard('xpath'));
  copyCssBtn.addEventListener('click', () => copyToClipboard('css'));
  copyFallbackBtn.addEventListener('click', () => copyToClipboard('fallback'));
  
  // Input validation
  locatorNameInput.addEventListener('input', validateLocatorName);
  
  // Listen for captured element data from content script via service worker
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'ELEMENT_CAPTURED') {
      displayCapturedElement(message.data);
      sendResponse({ received: true });
    }
    return true;
  });
}

// Start Capture Mode
async function startCapture() {
  isCapturing = true;
  startCaptureBtn.disabled = true;
  stopCaptureBtn.disabled = false;
  
  statusIndicator.classList.add('capturing');
  statusText.textContent = 'Capturing... Click on any element';
  
  // Send message to content script to enable capture mode
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'START_CAPTURE' });
}

// Stop Capture Mode
async function stopCapture() {
  isCapturing = false;
  startCaptureBtn.disabled = false;
  stopCaptureBtn.disabled = true;
  
  statusIndicator.classList.remove('capturing');
  statusText.textContent = 'Ready';
  
  // Send message to content script to disable capture mode
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'STOP_CAPTURE' });
}

// Display Captured Element
function displayCapturedElement(data) {
  currentCapturedData = data;
  
  // Show capture display
  captureDisplay.style.display = 'block';
  
  // Populate fields
  document.getElementById('elementType').textContent = data.element_type;
  document.getElementById('xpathValue').textContent = data.xpath;
  document.getElementById('cssValue').textContent = data.css;
  document.getElementById('fallbackValue').textContent = data.fallback_xpath;
  document.getElementById('matchCount').textContent = `${data.match_count} element(s)`;
  document.getElementById('pageUrl').textContent = data.page_url;
  
  // Update status
  statusIndicator.classList.remove('capturing');
  statusIndicator.classList.add('active');
  statusText.textContent = 'Element captured! Enter a name and save.';
  
  // Clear previous input
  locatorNameInput.value = '';
  nameError.textContent = '';
  
  // Focus on name input
  locatorNameInput.focus();
}

// Validate Locator Name
function validateLocatorName() {
  const name = locatorNameInput.value.trim();
  
  if (!name) {
    nameError.textContent = '';
    return false;
  }
  
  // Check for valid format (alphanumeric, underscore, hyphen)
  const validFormat = /^[a-zA-Z0-9_-]+$/.test(name);
  if (!validFormat) {
    nameError.textContent = 'Only letters, numbers, underscores, and hyphens allowed';
    return false;
  }
  
  // Check for duplicates
  if (savedLocators[name]) {
    nameError.textContent = 'This locator name already exists';
    return false;
  }
  
  nameError.textContent = '';
  return true;
}

// Save Locator
async function saveLocator() {
  if (!currentCapturedData) {
    alert('No element captured. Please capture an element first.');
    return;
  }
  
  const locatorName = locatorNameInput.value.trim();
  
  if (!validateLocatorName() || !locatorName) {
    locatorNameInput.focus();
    return;
  }
  
  // Create locator entry
  const timestamp = new Date().toISOString();
  savedLocators[locatorName] = {
    web: {
      xpath: currentCapturedData.xpath,
      css: currentCapturedData.css,
      fallback_xpath: currentCapturedData.fallback_xpath,
      element_type: currentCapturedData.element_type,
      page_url: currentCapturedData.page_url,
      created_at: timestamp,
      last_verified: timestamp
    }
  };
  
  // Save to Chrome storage
  await chrome.storage.local.set({ locators: savedLocators });
  
  // Update UI
  renderLocatorsList();
  
  // Clear capture display
  captureDisplay.style.display = 'none';
  currentCapturedData = null;
  
  // Reset status
  statusIndicator.classList.remove('active');
  statusText.textContent = 'Locator saved! Ready for next capture.';
  
  // Show success feedback
  showNotification('✅ Locator saved successfully!');
  
  // Restart capture mode automatically
  setTimeout(() => {
    startCapture();
  }, 500);
}

// Load Saved Locators
async function loadSavedLocators() {
  const result = await chrome.storage.local.get('locators');
  savedLocators = result.locators || {};
}

// Render Locators List
function renderLocatorsList() {
  const count = Object.keys(savedLocators).length;
  locatorCount.textContent = count;
  
  if (count === 0) {
    locatorsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <div class="empty-state-text">No locators saved yet</div>
      </div>
    `;
    return;
  }
  
  locatorsList.innerHTML = '';
  
  Object.keys(savedLocators).sort().forEach(name => {
    const locator = savedLocators[name];
    const item = createLocatorItem(name, locator);
    locatorsList.appendChild(item);
  });
}

// Create Locator Item Element
function createLocatorItem(name, locator) {
  const div = document.createElement('div');
  div.className = 'locator-item';
  
  const timestamp = new Date(locator.web.created_at).toLocaleString();
  
  div.innerHTML = `
    <div class="locator-header">
      <span class="locator-name">${name}</span>
      <div class="locator-actions">
        <button class="action-btn edit-btn" title="Edit" data-name="${name}">✏️</button>
        <button class="action-btn delete-btn" title="Delete" data-name="${name}">🗑️</button>
      </div>
    </div>
    <div class="locator-details">
      <div><strong>Type:</strong> ${locator.web.element_type}</div>
      <div><strong>XPath:</strong> <code>${locator.web.xpath}</code></div>
      <div><strong>Created:</strong> ${timestamp}</div>
    </div>
  `;
  
  // Add event listeners
  div.querySelector('.edit-btn').addEventListener('click', () => editLocator(name));
  div.querySelector('.delete-btn').addEventListener('click', () => deleteLocator(name));
  
  return div;
}

// Edit Locator
function editLocator(name) {
  const locator = savedLocators[name];
  
  // Populate the form with existing data
  currentCapturedData = {
    xpath: locator.web.xpath,
    css: locator.web.css,
    fallback_xpath: locator.web.fallback_xpath,
    element_type: locator.web.element_type,
    page_url: locator.web.page_url,
    match_count: 1 // We don't store this, so default to 1
  };
  
  displayCapturedElement(currentCapturedData);
  
  // Delete the old entry
  delete savedLocators[name];
  
  // Pre-fill the name
  locatorNameInput.value = name;
  
  // Update storage
  chrome.storage.local.set({ locators: savedLocators });
  
  showNotification('Edit mode: Modify and save the locator');
}

// Delete Locator
async function deleteLocator(name) {
  if (!confirm(`Are you sure you want to delete "${name}"?`)) {
    return;
  }
  
  delete savedLocators[name];
  await chrome.storage.local.set({ locators: savedLocators });
  
  renderLocatorsList();
  showNotification('🗑️ Locator deleted');
}

// Clear All Locators
async function clearAllLocators() {
  if (!confirm('Are you sure you want to delete ALL locators? This cannot be undone.')) {
    return;
  }
  
  savedLocators = {};
  await chrome.storage.local.set({ locators: {} });
  
  renderLocatorsList();
  captureDisplay.style.display = 'none';
  currentCapturedData = null;
  
  showNotification('🗑️ All locators cleared');
}

// Download JSON
function downloadJSON() {
  if (Object.keys(savedLocators).length === 0) {
    alert('No locators to download. Please save some locators first.');
    return;
  }
  
  // Format according to required structure
  const formattedData = {};
  
  Object.keys(savedLocators).forEach(name => {
    const locator = savedLocators[name];
    formattedData[name] = {
      web: [
        "xpath",
        locator.web.xpath
      ]
    };
  });
  
  // Create download
  const jsonString = JSON.stringify(formattedData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `common_${timestamp}.json`;
  
  chrome.downloads.download({
    url: url,
    filename: filename,
    saveAs: true
  });
  
  showNotification('⬇️ Downloading common.json...');
}

// Copy to Clipboard
async function copyToClipboard(type) {
  if (!currentCapturedData) return;
  
  let text = '';
  switch(type) {
    case 'xpath':
      text = currentCapturedData.xpath;
      break;
    case 'css':
      text = currentCapturedData.css;
      break;
    case 'fallback':
      text = currentCapturedData.fallback_xpath;
      break;
  }
  
  try {
    await navigator.clipboard.writeText(text);
    
    // Visual feedback
    const btn = type === 'xpath' ? copyXpathBtn : 
                type === 'css' ? copyCssBtn : copyFallbackBtn;
    const originalText = btn.textContent;
    btn.textContent = '✅';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 1000);
    
  } catch (err) {
    console.error('Failed to copy:', err);
  }
}

// Show Notification
function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #28a745;
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    font-size: 14px;
    animation: slideIn 0.3s ease-out;
  `;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);