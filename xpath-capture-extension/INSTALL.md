# XPath Capture Tool - Chrome Extension

A powerful Chrome extension for capturing and managing XPath locators for web automation testing. This tool helps QA engineers, test automation developers, and anyone working with web scraping to easily identify and save element locators.

## Features

✨ **Smart XPath Generation**
- Generates multiple XPath strategies (ID, name, text, class, attributes)
- Automatically selects the most reliable locator
- Provides fallback XPath options

🎯 **Visual Element Capture**
- Click-to-capture interface
- Real-time element highlighting
- Visual feedback during selection

💾 **Storage & Management**
- Save locators with custom names
- Edit and delete saved locators
- Duplicate name prevention
- Persistent storage using Chrome API

📥 **Export to JSON**
- Download in standard `common.json` format
- Compatible with Selenium, Playwright, Cypress
- Batch export of all locators

✅ **Validation**
- XPath uniqueness validation
- Element match count display
- CSS selector alternatives

🎨 **Additional Features**
- Metadata tracking (element type, page URL, timestamp)
- Clean, modern UI
- No external dependencies

## Installation

### From Source (Development)

1. **Clone or download this repository**
   ```bash
   git clone <repository-url>
   cd xpath-capture-extension
   ```

2. **Open Chrome Extensions page**
   - Navigate to `chrome://extensions/`
   - Or click Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top right

4. **Load the extension**
   - Click "Load unpacked"
   - Select the `xpath-capture-extension` folder
   - The extension should now appear in your extensions list

5. **Pin the extension** (Optional)
   - Click the puzzle icon in Chrome toolbar
   - Find "XPath Capture Tool"
   - Click the pin icon to keep it visible

### Create Extension Icons (Required)

Create a simple icon or use a placeholder:

```bash
mkdir -p icons
# Add icon files: icon16.png, icon48.png, icon128.png
```

You can use any online icon generator or create simple colored squares as placeholders.

## Usage

### Basic Workflow

1. **Enable the Extension**
   - Click the extension icon in Chrome toolbar
   - The popup window will appear

2. **Start Capturing**
   - Click "Start Capture" button
   - Your cursor will change to crosshair mode
   - Hover over elements to see them highlighted

3. **Select an Element**
   - Click on any element you want to capture
   - The extension will automatically generate:
     - Primary XPath
     - CSS Selector
     - Fallback XPath
     - Element metadata

4. **Review Captured Data**
   - Check the generated XPath
   - Verify the match count (should be 1 for unique elements)
   - Review element type and other details

5. **Save the Locator**
   - Enter a meaningful name (e.g., `login_button`, `search_input`)
   - Click "Save Locator"
   - The locator is saved and ready for export

6. **Export to JSON**
   - Click "Download JSON" button
   - Save the `common.json` file
   - Use it in your automation framework

### Advanced Features

#### Edit Locators
- Click the edit (✏️) icon next to any saved locator
- Modify the name or regenerate the locator
- Save changes

#### Delete Locators
- Click the delete (🗑️) icon next to any saved locator
- Confirm deletion

#### Clear All
- Click "Clear All" to delete all saved locators
- Use with caution - this cannot be undone

#### Copy to Clipboard
- Use the copy buttons (📋) to copy XPath, CSS, or Fallback locators
- Paste directly into your test scripts

## JSON Format

### Simple Format (Default Export)
```json
{
  "login_button": {
    "web": [
      "xpath",
      "//button[@id='login']"
    ]
  },
  "search_input": {
    "web": [
      "xpath",
      "//input[@name='search']"
    ]
  }
}
```

### Full Format (Internal Storage)
```json
{
  "login_button": {
    "web": {
      "xpath": "//button[@id='login']",
      "css": "button#login",
      "fallback_xpath": "//*[@id='login']",
      "element_type": "button",
      "page_url": "https://example.com/login",
      "created_at": "2025-02-14T10:30:00Z",
      "last_verified": "2025-02-14T10:30:00Z"
    }
  }
}
```

## Architecture

```
xpath-capture-extension/
├── manifest.json                 # Extension configuration
├── popup/
│   ├── popup.html               # Main UI
│   ├── popup.js                 # UI logic and event handling
│   └── popup.css                # Styling
├── content-scripts/
│   ├── capture.js               # Element selection and XPath generation
│   └── highlight.css            # Visual feedback styles
├── background/
│   └── service-worker.js        # Background tasks and storage
├── utils/
│   ├── xpath-generator.js       # XPath generation algorithms
│   └── storage-manager.js       # Chrome storage wrapper
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## Technical Details

### Technologies Used
- **Manifest V3** - Latest Chrome extension format
- **Vanilla JavaScript** - No frameworks, lightweight and fast
- **Chrome Storage API** - Persistent data storage
- **Chrome Downloads API** - JSON file export

### XPath Generation Strategies

The extension uses intelligent XPath generation with the following priority:

1. **ID-based** - Most reliable
   ```xpath
   //button[@id='submit']
   ```

2. **Name attribute**
   ```xpath
   //input[@name='username']
   ```

3. **Data attributes** (data-testid, data-test, etc.)
   ```xpath
   //div[@data-testid='header']
   ```

4. **Text content** (for buttons, links, labels)
   ```xpath
   //button[text()='Login']
   ```

5. **Class-based**
   ```xpath
   //div[contains(@class, 'container')]
   ```

6. **Position-based** (fallback)
   ```xpath
   /html/body/div[1]/button[2]
   ```

### Browser Compatibility

- ✅ Chrome 88+
- ✅ Edge 88+ (Chromium-based)
- ✅ Brave
- ✅ Opera
- ❌ Firefox (requires Manifest V2 port)
- ❌ Safari

## Troubleshooting

### Extension not loading
- Ensure Developer Mode is enabled
- Check console for errors (chrome://extensions → Details → Inspect views)
- Verify all files are present

### Capture not working
- Refresh the webpage after installing the extension
- Check if content script has permission for the domain
- Some sites may block extension interactions (banking sites, etc.)

### XPath not unique
- Try different capture strategies
- Use the fallback XPath
- Manually adjust the generated XPath

### Can't click elements
- Some elements may have overlays or event handlers
- Try stopping capture and re-enabling
- Reload the page and retry

## Use Cases

### Test Automation
```python
# Selenium (Python)
driver.find_element_by_xpath("//button[@id='login']")

# Playwright (JavaScript)
await page.click("//button[@id='login']")

# Cypress (JavaScript)
cy.xpath("//button[@id='login']").click()
```

### Web Scraping
```python
# BeautifulSoup + lxml
from lxml import html
tree = html.fromstring(page_content)
element = tree.xpath("//button[@id='login']")[0]
```

### Robot Framework
```robotframework
Click Element    xpath=//button[@id='login']
```

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT License - feel free to use in your projects

## Changelog

### Version 1.0.0 (2025-02-14)
- Initial release
- Smart XPath generation
- Visual element capture
- Storage management
- JSON export
- Edit/Delete functionality
- Duplicate prevention

## Support

For issues, questions, or feature requests, please create an issue in the repository.

## Future Enhancements

- [ ] Import JSON files
- [ ] Multi-element batch capture
- [ ] XPath testing/validation tool
- [ ] Export to CSV format
- [ ] Categorization/tagging system
- [ ] Screenshot capture
- [ ] Integration with test frameworks
- [ ] Cloud sync (optional)
- [ ] XPath optimization suggestions
- [ ] Iframe element support enhancement

---

Made by Saurabh for test automation engineers