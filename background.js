let isActive = false;

chrome.action.onClicked.addListener((tab) => {
  isActive = !isActive;

  chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_INSPECTOR", active: isActive });

  chrome.action.setBadgeText({
    tabId: tab.id,
    text: isActive ? "A" : "D"
  });
  chrome.action.setBadgeBackgroundColor({
    tabId: tab.id,
    color: isActive ? "#28a745" : "#888888"
  });
});
