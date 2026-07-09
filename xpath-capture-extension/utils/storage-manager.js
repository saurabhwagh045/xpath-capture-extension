/**
 * Storage Manager Utility
 * Handles all Chrome storage operations for the extension
 */

class StorageManager {
  
  /**
   * Get all locators from storage
   */
  static async getLocators() {
    return new Promise((resolve, reject) => {
      chrome.storage.local.get('locators', (result) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(result.locators || {});
        }
      });
    });
  }
  
  /**
   * Save locators to storage
   */
  static async saveLocators(locators) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set({ locators }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(true);
        }
      });
    });
  }
  
  /**
   * Add a single locator
   */
  static async addLocator(name, locatorData) {
    const locators = await this.getLocators();
    
    // Check for duplicates
    if (locators[name]) {
      throw new Error(`Locator "${name}" already exists`);
    }
    
    locators[name] = locatorData;
    await this.saveLocators(locators);
    
    return true;
  }
  
  /**
   * Update an existing locator
   */
  static async updateLocator(name, locatorData) {
    const locators = await this.getLocators();
    
    if (!locators[name]) {
      throw new Error(`Locator "${name}" does not exist`);
    }
    
    // Update last_verified timestamp
    if (locatorData.web) {
      locatorData.web.last_verified = new Date().toISOString();
    }
    
    locators[name] = locatorData;
    await this.saveLocators(locators);
    
    return true;
  }
  
  /**
   * Delete a locator
   */
  static async deleteLocator(name) {
    const locators = await this.getLocators();
    
    if (!locators[name]) {
      throw new Error(`Locator "${name}" does not exist`);
    }
    
    delete locators[name];
    await this.saveLocators(locators);
    
    return true;
  }
  
  /**
   * Check if locator name exists
   */
  static async locatorExists(name) {
    const locators = await this.getLocators();
    return !!locators[name];
  }
  
  /**
   * Get a single locator by name
   */
  static async getLocator(name) {
    const locators = await this.getLocators();
    return locators[name] || null;
  }
  
  /**
   * Clear all locators
   */
  static async clearAllLocators() {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set({ locators: {} }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(true);
        }
      });
    });
  }
  
  /**
   * Export locators in required format
   */
  static async exportToJSON() {
    const locators = await this.getLocators();
    
    // Format according to requirements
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
    
    return formattedData;
  }
  
  /**
   * Export locators with full metadata
   */
  static async exportFullData() {
    return await this.getLocators();
  }
  
  /**
   * Import locators from JSON
   */
  static async importFromJSON(jsonData, merge = true) {
    let existingLocators = {};
    
    if (merge) {
      existingLocators = await this.getLocators();
    }
    
    // Parse and validate JSON
    let importData;
    if (typeof jsonData === 'string') {
      importData = JSON.parse(jsonData);
    } else {
      importData = jsonData;
    }
    
    // Convert to internal format
    const newLocators = {};
    const timestamp = new Date().toISOString();
    
    Object.keys(importData).forEach(name => {
      const locator = importData[name];
      
      if (locator.web && Array.isArray(locator.web)) {
        // Simple format: ["xpath", "value"]
        newLocators[name] = {
          web: {
            xpath: locator.web[1],
            css: '',
            fallback_xpath: locator.web[1],
            element_type: 'unknown',
            page_url: '',
            created_at: timestamp,
            last_verified: timestamp
          }
        };
      } else if (locator.web && typeof locator.web === 'object') {
        // Full format with metadata
        newLocators[name] = locator;
      }
    });
    
    // Merge with existing
    const finalLocators = { ...existingLocators, ...newLocators };
    
    await this.saveLocators(finalLocators);
    
    return Object.keys(newLocators).length;
  }
  
  /**
   * Get settings
   */
  static async getSettings() {
    return new Promise((resolve, reject) => {
      chrome.storage.local.get('settings', (result) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(result.settings || {
            autoCapture: false,
            showTooltip: true,
            highlightColor: '#667eea'
          });
        }
      });
    });
  }
  
  /**
   * Save settings
   */
  static async saveSettings(settings) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set({ settings }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(true);
        }
      });
    });
  }
  
  /**
   * Get statistics
   */
  static async getStats() {
    const locators = await this.getLocators();
    
    const stats = {
      total: Object.keys(locators).length,
      byElementType: {},
      byPage: {},
      oldest: null,
      newest: null
    };
    
    Object.values(locators).forEach(locator => {
      if (locator.web) {
        // Count by element type
        const type = locator.web.element_type || 'unknown';
        stats.byElementType[type] = (stats.byElementType[type] || 0) + 1;
        
        // Count by page
        const page = new URL(locator.web.page_url || 'unknown').hostname;
        stats.byPage[page] = (stats.byPage[page] || 0) + 1;
        
        // Track oldest and newest
        const createdAt = new Date(locator.web.created_at);
        if (!stats.oldest || createdAt < stats.oldest) {
          stats.oldest = createdAt;
        }
        if (!stats.newest || createdAt > stats.newest) {
          stats.newest = createdAt;
        }
      }
    });
    
    return stats;
  }
  
  /**
   * Validate locator data structure
   */
  static validateLocatorData(locatorData) {
    if (!locatorData.web) {
      return { valid: false, error: 'Missing web property' };
    }
    
    if (!locatorData.web.xpath) {
      return { valid: false, error: 'Missing xpath' };
    }
    
    return { valid: true };
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}