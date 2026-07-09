/**
 * XPath Generator Utility
 * Generates various types of XPath expressions for elements
 */

class XPathGenerator {
  
  /**
   * Generate smart XPath (tries multiple strategies)
   */
  static generateSmart(element) {
    // Priority order for XPath generation
    const strategies = [
      this.byId,
      this.byName,
      this.byDataTestId,
      this.byText,
      this.byClass,
      this.byAttributes,
      this.byPosition
    ];
    
    for (const strategy of strategies) {
      const xpath = strategy.call(this, element);
      if (xpath && this.isUnique(xpath, element)) {
        return xpath;
      }
    }
    
    // Fallback to position-based
    return this.byPosition(element);
  }
  
  /**
   * Generate XPath by ID
   */
  static byId(element) {
    if (element.id && element.id.trim()) {
      return `//${element.tagName.toLowerCase()}[@id='${element.id}']`;
    }
    return null;
  }
  
  /**
   * Generate XPath by name attribute
   */
  static byName(element) {
    if (element.name && element.name.trim()) {
      return `//${element.tagName.toLowerCase()}[@name='${element.name}']`;
    }
    return null;
  }
  
  /**
   * Generate XPath by data-testid or similar attributes
   */
  static byDataTestId(element) {
    const testIdAttrs = [
      'data-testid',
      'data-test-id', 
      'data-test',
      'data-qa',
      'data-cy',
      'data-automation-id'
    ];
    
    for (const attr of testIdAttrs) {
      const value = element.getAttribute(attr);
      if (value) {
        return `//${element.tagName.toLowerCase()}[@${attr}='${value}']`;
      }
    }
    
    return null;
  }
  
  /**
   * Generate XPath by text content
   */
  static byText(element) {
    const textElements = ['button', 'a', 'label', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div'];
    
    if (!textElements.includes(element.tagName.toLowerCase())) {
      return null;
    }
    
    const text = this.getElementText(element);
    
    if (!text || text.length > 50) {
      return null;
    }
    
    // Escape single quotes in text
    const escapedText = text.replace(/'/g, "\\'");
    
    // Try exact text match
    return `//${element.tagName.toLowerCase()}[text()='${escapedText}']`;
  }
  
  /**
   * Generate XPath by class
   */
  static byClass(element) {
    if (!element.className || typeof element.className !== 'string') {
      return null;
    }
    
    const classes = element.className.trim().split(/\s+/).filter(c => c);
    
    if (classes.length === 0) {
      return null;
    }
    
    // Use first class only
    return `//${element.tagName.toLowerCase()}[contains(@class, '${classes[0]}')]`;
  }
  
  /**
   * Generate XPath by important attributes
   */
  static byAttributes(element) {
    const importantAttrs = ['type', 'value', 'placeholder', 'aria-label', 'title', 'role'];
    
    for (const attr of importantAttrs) {
      const value = element.getAttribute(attr);
      if (value) {
        return `//${element.tagName.toLowerCase()}[@${attr}='${value}']`;
      }
    }
    
    return null;
  }
  
  /**
   * Generate position-based XPath
   */
  static byPosition(element) {
    if (element.tagName.toLowerCase() === 'html') {
      return '/html';
    }
    
    if (element.tagName.toLowerCase() === 'body') {
      return '/html/body';
    }
    
    const parent = element.parentNode;
    if (!parent) {
      return '';
    }
    
    const siblings = Array.from(parent.children).filter(
      e => e.tagName === element.tagName
    );
    
    const index = siblings.indexOf(element) + 1;
    const tagName = element.tagName.toLowerCase();
    
    if (siblings.length === 1) {
      return `${this.byPosition(parent)}/${tagName}`;
    } else {
      return `${this.byPosition(parent)}/${tagName}[${index}]`;
    }
  }
  
  /**
   * Get clean text content of element
   */
  static getElementText(element) {
    // Get direct text content (not including children)
    let text = '';
    
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent;
      }
    }
    
    return text.trim();
  }
  
  /**
   * Check if XPath is unique
   */
  static isUnique(xpath, targetElement) {
    try {
      const result = document.evaluate(
        xpath,
        document,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      
      if (result.snapshotLength === 1) {
        return result.snapshotItem(0) === targetElement;
      }
      
      return false;
    } catch (e) {
      console.error('XPath validation error:', e);
      return false;
    }
  }
  
  /**
   * Count elements matching XPath
   */
  static countMatches(xpath) {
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
      console.error('XPath count error:', e);
      return -1;
    }
  }
  
  /**
   * Generate multiple XPath alternatives
   */
  static generateAlternatives(element) {
    return {
      primary: this.generateSmart(element),
      byId: this.byId(element),
      byText: this.byText(element),
      byClass: this.byClass(element),
      byPosition: this.byPosition(element)
    };
  }
  
  /**
   * Validate XPath syntax
   */
  static validateSyntax(xpath) {
    try {
      document.evaluate(
        xpath,
        document,
        null,
        XPathResult.ANY_TYPE,
        null
      );
      return true;
    } catch (e) {
      return false;
    }
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XPathGenerator;
}