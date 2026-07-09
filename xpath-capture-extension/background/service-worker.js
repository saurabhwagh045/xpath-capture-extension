// Background service worker for XPath Capture Extension

// Initialize extension
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('XPath Capture Extension installed');
    
    // Initialize storage
    chrome.storage.local.set({ 
      locators: {},
      settings: {
        autoCapture: false,
        showTooltip: true,
        highlightColor: '#667eea'
      }
    });
    
    // Open welcome page (optional)
    // chrome.tabs.create({ url: 'welcome.html' });
  } else if (details.reason === 'update') {
    console.log('XPath Capture Extension updated');
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  
  if (message.type === 'ELEMENT_CAPTURED') {
    // Store captured data for popup to retrieve
    chrome.storage.local.set({ pendingCapture: message.data }, () => {
      // Try to notify popup if it's open
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup not open, data is already stored
      });
    });
    sendResponse({ success: true });
    return true;
  }
  
  if (message.type === 'GET_STORAGE') {
    // Get data from storage
    chrome.storage.local.get(message.keys, (result) => {
      sendResponse(result);
    });
    return true; // Will respond asynchronously
  }
  
  if (message.type === 'SET_STORAGE') {
    // Save data to storage
    chrome.storage.local.set(message.data, () => {
      sendResponse({ success: true });
    });
    return true; // Will respond asynchronously
  }
  
  if (message.type === 'EXPORT_JSON') {
    // Export locators to JSON file
    handleExport(message.data, sendResponse);
    return true;
  }
});

// Handle export to JSON
function handleExport(locators, sendResponse) {
  try {
    // Format data according to requirements
    const formattedData = {};
    
    Object.keys(locators).forEach(name => {
      const locator = locators[name];
      formattedData[name] = {
        web: [
          "xpath",
          locator.web.xpath
        ]
      };
    });
    
    const jsonString = JSON.stringify(formattedData, null, 2);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `common_${timestamp}.json`;
    
    // Create blob and download
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: true
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Download error:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, downloadId: downloadId });
      }
      
      // Clean up blob URL
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    
  } catch (error) {
    console.error('Export error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Handle storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    console.log('Storage changed:', changes);
    
    // Notify active tabs of storage changes
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'STORAGE_CHANGED',
          changes: changes
        }).catch(() => {
          // Tab might not have content script loaded
        });
      });
    });
  }
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
  // Open popup (this is default behavior, but we can add custom logic here)
  console.log('Extension icon clicked on tab:', tab.id);
});

// Cleanup on extension unload
chrome.runtime.onSuspend.addListener(() => {
  console.log('Service worker suspending');
  // Perform any cleanup needed
});

// Handle errors
self.addEventListener('error', (event) => {
  console.error('Service worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

// Keep service worker alive (optional, for long-running tasks)
const keepAlive = () => {
  setInterval(() => {
    chrome.runtime.getPlatformInfo(() => {
      // Just a heartbeat to keep service worker active
    });
  }, 20000); // Every 20 seconds
};

// Uncomment if you need to keep service worker alive
// keepAlive();

console.log('XPath Capture Extension service worker loaded');