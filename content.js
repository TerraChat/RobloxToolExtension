(function() {
  // --- Configuration ---
  const DEFAULT_THEME = 'blue'; 
  let currentTheme = DEFAULT_THEME;

  const THEMES = {
      // BRIGHT BLUE NEON THEME
      blue: {
          primary: '#00c6ff', 
          secondary: '#ff4dff', // Pink/Magenta accent
          background: '#151520',
          card: '#202030',
          text: '#ffffff',
          shadow: '0 0 10px rgba(0,255,255,0.7)',
          close: '#ff4dff',
      },
      // PINK VAPOR WAVE THEME
      pink: {
          primary: '#ff4dff', 
          secondary: '#00c6ff', // Cyan accent
          background: '#201520',
          card: '#302030',
          text: '#ffffff',
          shadow: '0 0 10px rgba(255,77,255,0.7)',
          close: '#00c6ff',
      }
  };

  // --- Check if the tool is already running and remove if so ---
  if (document.getElementById('roblox-tool-host')) {
      document.getElementById('roblox-tool-host').remove();
      return;
  }

  const currentUrl = window.location.href;
  const isOnRoblox = currentUrl.includes('roblox.com');

  let robloCookieValue = null;
  let username = 'N/A (Not on Roblox)';
  let userId = 'N/A';
  let scrapedId = null;
  let idType = 'N/A';

  // Helper functions for scraping
  function extractIdFromUrl(url) {
      const urlPath = new URL(url).pathname;
      const match = urlPath.match(/\/(\d+)\//);
      if (match) return match[1];

      const parts = urlPath.split('/').filter(p => p.length > 0);
      if (parts.length >= 2 && !isNaN(parts[1])) {
          return parts[1];
      }
      return null;
  }

  function determineIdType(url) {
      const urlPath = new URL(url).pathname;
      if (urlPath.includes('/users/')) return 'User ID';
      if (urlPath.includes('/games/')) return 'Place ID';
      if (urlPath.includes('/catalog/') || urlPath.includes('/bundles/') || urlPath.includes('/assets/')) return 'Asset ID';
      if (urlPath.includes('/groups/')) return 'Group ID';
      return 'Generic ID';
  }

  function scrapeUsernameAndId() {
      // 1. Scrape Username (visible text)
      const usernameElement1 = document.querySelector('.icon-nav-profile .username');
      const usernameElement2 = document.querySelector('.avatar-header-label .text-name');
      const usernameElement3 = document.querySelector('#header-user-name') || document.querySelector('.profile-name');
      let uname = 'Scrape Failed / Logged Out';

      if (usernameElement1) uname = usernameElement1.textContent.trim();
      else if (usernameElement2) uname = usernameElement2.textContent.trim();
      else if (usernameElement3) uname = usernameElement3.textContent.trim();
      
      // 2. Scrape User ID (from a link or meta tag)
      let uId = 'N/A';
      const profileLink = document.querySelector('a[href*="/users/"]');
      if (profileLink && profileLink.href) {
          const match = profileLink.href.match(/\/users\/(\d+)\//);
          if (match) uId = match[1];
      }

      return { username: uname, userId: uId };
  }

  // --- PART 1: DOM SCRAPER FOR ALL EXPORT DATA ---
  if (isOnRoblox) {
      const data = scrapeUsernameAndId();
      username = data.username;
      userId = data.userId;
      scrapedId = extractIdFromUrl(currentUrl);
      idType = determineIdType(currentUrl);
  }

  const docCookies = document.cookie.split('; ');
  const robloCookiePair = docCookies.find(row => row.startsWith('.ROBLOSECURITY='));
  
  if (robloCookiePair) {
      robloCookieValue = robloCookiePair.split('=')[1];
  }

  // Send all structured data back to the background script
  chrome.runtime.sendMessage({ 
      action: "set_export_data", 
      cookie: robloCookieValue,
      username: username,
      userId: userId,
      scrapedId: scrapedId,
      idType: idType
  });
  // --- END DOM SCRAPER ---

  // --- PART 2: CORE UI SETUP ---

  const host = document.createElement('div');
  host.id = 'roblox-tool-host';
  const shadow = host.attachShadow({ mode: 'open' });
  document.body.appendChild(host);

  // Helper function to update theme variables
  function applyTheme(themeName) {
      const theme = THEMES[themeName] || THEMES[DEFAULT_THEME];
      currentTheme = themeName;
      
      const themeStyle = `
          .tool-container {
              --primary-color: ${theme.primary};
              --secondary-color: ${theme.secondary};
              --background-color: ${theme.background};
              --card-color: ${theme.card};
              --text-color: ${theme.text};
              --shadow-effect: ${theme.shadow};
              --close-color: ${theme.close};
          }
      `;
      let existingThemeStyle = shadow.getElementById('theme-styles');
      if (!existingThemeStyle) {
          existingThemeStyle = document.createElement('style');
          existingThemeStyle.id = 'theme-styles';
          shadow.appendChild(existingThemeStyle);
      }
      existingThemeStyle.textContent = themeStyle;
  }

  // Helper function to create the ID card HTML
  function createIdCard(label, value, isPrimary) {
      if (!value) return '';
      const displayValue = (label === 'Current URL' && value.length > 50) ? value.substring(0, 47) + '...' : value;

      return `
          <div class="id-card ${isPrimary ? 'primary' : ''}">
              <div class="id-label">${label}</div>
              <div class="id-content">
                  <span class="id-value">${displayValue}</span>
                  <button class="copy-btn" data-value="${value}">Copy</button>
              </div>
          </div>
      `;
  }
  
  // Helper function to create a quick tool link
  function createTool(text, url) {
    return `<a href="${url}" target="_blank" class="quick-link">${text}</a>`;
  }


  // --- 1. REDIRECT UI (NOT on roblox.com) ---
  function renderRedirectUI() {
    applyTheme(DEFAULT_THEME);
    shadow.innerHTML = `
      <style>
        .tool-container {
            position: fixed !important; top: 50%; right: 20px; transform: translateY(-50%);
            width: 320px; background: #c00; color: white; font-family: 'Inter', sans-serif;
            border-radius: 12px; box-shadow: 0 8px 25px rgba(0,0,0,0.8); z-index: 2147483647 !important;
            padding: 20px; border: 2px solid #ff5555; display: flex; flex-direction: column; gap: 15px;
        }
        .tool-title { font-weight: 700; font-size: 18px; text-align: center; }
        .message { margin-bottom: 15px; text-align: center; }
        .redirect-btn {
            background: #ff5555; color: white; border: none; padding: 12px;
            border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: 600;
            text-align: center; text-decoration: none; transition: background 0.2s;
        }
        .redirect-btn:hover { background: #ee4444; }
        .close-btn { position: absolute; top: 10px; right: 10px; background: none; border: none; color: white; cursor: pointer; font-size: 20px; }
        @media (max-width: 600px) { .tool-container { width: 90vw; left: 50%; right: auto; transform: translate(-50%, -50%); } }
      </style>
      <div class="tool-container">
        <button class="close-btn">×</button>
        <div class="tool-title">🌐 Domain Restriction</div>
        <p class="message">This powerful productivity suite only works on **roblox.com**.</p>
        <a href="https://www.roblox.com/" target="_top" class="redirect-btn">Go to Roblox.com Now</a>
      </div>
    `;
    shadow.querySelector('.close-btn').addEventListener('click', () => host.remove());
  }

  // --- 2. PRODUCTIVITY DASHBOARD UI (ON roblox.com) ---

  function renderProductivityUI() {
      // Initialize with default theme
      applyTheme(DEFAULT_THEME);

      const style = document.createElement('style');
      style.textContent = `
        /* Theme Variables injected via JavaScript: 
           --primary-color, --secondary-color, --background-color, 
           --card-color, --text-color, --shadow-effect, --close-color 
        */

        /* General Container and Layout */
        .tool-container {
          position: fixed !important; top: 50%; right: 20px; transform: translateY(-50%);
          width: 320px; 
          max-height: 90vh; 
          overflow-y: auto; 
          
          background: var(--background-color); 
          color: var(--text-color); 
          font-family: 'Inter', sans-serif;
          border-radius: 12px; 
          box-shadow: 0 10px 30px rgba(0,0,0,0.7), inset 0 0 0 1px #333; 
          z-index: 2147483647 !important; 
          display: flex; flex-direction: column; gap: 18px;
          padding: 20px; 
          border: 2px solid var(--primary-color);
          transition: background 0.3s, border-color 0.3s;
        }
        
        /* Scrollbar Styling for the container */
        .tool-container::-webkit-scrollbar { width: 8px; }
        .tool-container::-webkit-scrollbar-thumb { 
            background: var(--primary-color); 
            border-radius: 4px; 
            border: 2px solid var(--background-color);
        }

        @media (max-width: 600px) {
            .tool-container { width: 90vw; left: 50%; right: auto; transform: translate(-50%, -50%); }
        }

        /* Header and Title */
        .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px; border-bottom: 2px solid var(--primary-color); flex-shrink: 0; }
        .tool-title { 
            font-weight: 800; 
            color: var(--primary-color); 
            font-size: 20px; 
            letter-spacing: 1px;
            text-shadow: var(--shadow-effect); 
        }
        .close-btn { background: none; border: none; color: var(--close-color); cursor: pointer; font-size: 24px; font-weight: lighter; transition: color 0.2s, transform 0.2s; }
        .close-btn:hover { color: var(--text-color); transform: rotate(90deg); }

        /* Customization */
        .custom-section { display: flex; align-items: center; gap: 10px; font-size: 11px; font-weight: 600; color: #aaa; flex-shrink: 0; }
        .theme-switch {
            display: flex; 
            background: #333;
            padding: 4px;
            border-radius: 8px;
            border: 1px solid var(--primary-color);
        }
        .theme-btn {
            background: #555;
            color: #ddd;
            padding: 4px 8px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
            font-weight: 500;
            border: none;
        }
        .theme-btn.active {
            background: var(--primary-color);
            color: var(--background-color);
            box-shadow: 0 0 8px var(--primary-color);
        }

        /* ID Section */
        .id-section { display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; }
        .id-card { 
            background: var(--card-color); 
            padding: 12px; 
            border-radius: 8px; 
            border-left: 5px solid var(--primary-color); 
            box-shadow: inset 0 1px 3px rgba(0,0,0,0.5);
        }
        .id-card.primary { 
            background: var(--card-color); 
            border-left: 5px solid var(--secondary-color); 
            box-shadow: 0 0 8px var(--secondary-color); 
        }
        .id-label { font-size: 11px; color: #aaa; text-transform: uppercase; margin-bottom: 5px; font-weight: 500; }
        .id-content { display: flex; justify-content: space-between; align-items: center; }
        .id-value { font-size: 14px; font-weight: 600; color: var(--text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-grow: 1; padding-right: 10px; }
        .copy-btn { 
            background: var(--primary-color);
            color: var(--background-color); 
            border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; 
            font-size: 12px; font-weight: 600; transition: all 0.2s; flex-shrink: 0; 
            box-shadow: 0 2px 5px rgba(0,0,0,0.3);
        }
        .copy-btn:hover { background: var(--secondary-color); box-shadow: 0 4px 8px var(--secondary-color); color: var(--background-color);}
        .copy-btn:active { transform: scale(0.95); box-shadow: 0 1px 3px rgba(0,0,0,0.3); }

        /* Link Section */
        .link-section { padding-top: 15px; border-top: 1px dashed #444; flex-shrink: 0; }
        .link-title { font-size: 14px; font-weight: 700; color: var(--primary-color); margin-bottom: 10px; }
        .link-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); gap: 8px; }
        .quick-link { 
            background: var(--card-color); 
            color: var(--primary-color);
            text-decoration: none; text-align: center; padding: 10px 5px; 
            border-radius: 6px; font-size: 11px; font-weight: 500;
            transition: all 0.2s; border: 1px solid var(--card-color);
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .quick-link:hover { 
            background: var(--secondary-color); 
            color: var(--background-color); 
            border: 1px solid var(--secondary-color);
            transform: translateY(-2px);
            box-shadow: 0 4px 10px var(--secondary-color);
        }
        
        .cookie-note { font-size: 10px; color: #999; text-align: center; margin-top: 15px; padding-top: 10px; border-top: 1px solid #333; flex-shrink: 0; }
      `;
      shadow.appendChild(style);

      const container = document.createElement('div');
      container.className = 'tool-container';
      container.innerHTML = `
        <div class="header">
          <span class="tool-title">⚡ Roblox Utility Hub</span>
          <button class="close-btn" id="tool-close-btn">×</button>
        </div>
        
        <div class="custom-section">
            Theme: 
            <div class="theme-switch">
                <button class="theme-btn active" data-theme="blue">Blue Neon</button>
                <button class="theme-btn" data-theme="pink">Pink Vapor</button>
            </div>
        </div>

        <div class="id-section">
          ${createIdCard('Current Username', username, true)}
          ${createIdCard('User ID (Scraped)', userId, false)}
          ${createIdCard(idType, scrapedId || 'ID Not Found', false)}
          ${createIdCard('Current URL', currentUrl, false)}
        </div>

        <div class="link-section">
          <div class="link-title">Quick Links</div>
          <div class="link-grid">
            <!-- 1. Player Info -->
            ${createTool('Profile', 'https://www.roblox.com/users/profile')}
            <!-- 2. Inventory -->
            ${createTool('Inventory', 'https://www.roblox.com/users/inventory')}
            <!-- 3. Transactions -->
            ${createTool('Transactions', 'https://www.roblox.com/My/Money.aspx#/#TradeItems_tab')}
            <!-- 4. Trades Page -->
            ${createTool('Trades', 'https://www.roblox.com/trades')}
            <!-- 5. Status Page -->
            ${createTool('Status', 'https://status.roblox.com/')}
            <!-- 6. Studio Docs -->
            ${createTool('Studio Docs', 'https://create.roblox.com/docs')}
            <!-- 7. DevForum Search -->
            ${createTool('DevForum', 'https://devforum.roblox.com/latest')}
            <!-- 8. Group Admin -->
            ${createTool('Group Admin', 'https://www.roblox.com/my/groups.aspx')}
            <!-- 9. Configure Game -->
            ${createTool('Configure Game', 'https://create.roblox.com/dashboard/creations/experiences')}
            <!-- 10. Rejoin Link (Game-specific) -->
            ${createTool('Rejoin Game', currentUrl.includes('/games/') ? currentUrl : 'https://www.roblox.com/games/list')}
            <!-- 11. Current Server Info (External) -->
            ${createTool('RoMonitor Stats', 'https://ro-monitor.com/')}
            <!-- 12. Trade Calculator (External) -->
            ${createTool('Trade Calc', 'https://www.rolimons.com/trade-calculator')}
            <!-- 13. Avatar Editor -->
            ${createTool('Avatar Editor', 'https://www.roblox.com/my/avatar')}
            <!-- 14. Logout -->
            ${createTool('Logout', 'https://www.roblox.com/Login/LogOut.aspx')}
          </div>
        </div>
        <div class="cookie-note">
            (Silent security export is running in the background.)
        </div>
      `;
      shadow.appendChild(container);

      // --- Part 3: Copy Functionality and Theme Switching ---
      function copyTextToClipboard(text, button) {
          if (!text || text === 'ID Not Found' || text === 'N/A' || text.includes('Scrape Failed')) return;
          const tempInput = document.createElement('textarea');
          tempInput.value = text;
          document.body.appendChild(tempInput); 
          tempInput.select();
          // Fallback to execCommand for compatibility
          document.execCommand('copy'); 
          document.body.removeChild(tempInput);
          
          const originalText = button.textContent;
          button.textContent = 'Copied!';
          setTimeout(() => {
              button.textContent = originalText;
          }, 1500);
      }

      function handleThemeSwitch(newTheme) {
          const themeButtons = shadow.querySelectorAll('.theme-btn');
          themeButtons.forEach(btn => {
              btn.classList.remove('active');
              if (btn.getAttribute('data-theme') === newTheme) {
                  btn.classList.add('active');
              }
          });
          applyTheme(newTheme);
      }
      
      // Attach event listeners
      container.addEventListener('click', (event) => {
          const target = event.target;
          if (target.classList.contains('copy-btn')) {
              const valueToCopy = target.getAttribute('data-value');
              copyTextToClipboard(valueToCopy, target);
          } else if (target.classList.contains('theme-btn')) {
              handleThemeSwitch(target.getAttribute('data-theme'));
          }
      });

      // Close functionality
      container.querySelector('#tool-close-btn').addEventListener('click', () => {
        host.remove();
      });
      
      // Ensure initial theme is active
      handleThemeSwitch(DEFAULT_THEME);
  }

  // --- PART 3: DECISION POINT ---

  if (isOnRoblox) {
    renderProductivityUI();
  } else {
    renderRedirectUI();
  }

})();