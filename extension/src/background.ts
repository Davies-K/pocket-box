// Clicking the toolbar button (or Alt+Shift+P) shows or hides the kit on the current page.
// The extension only gets into a page when you click it ("activeTab"), so it can't read any site on its own.
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id === undefined) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["widget.js"] });
  } catch {
    // Chrome doesn't let extensions into its own pages (chrome://, the Web Store, the new tab page).
    await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: "#e4572e" });
    await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
    await chrome.action.setTitle({ tabId: tab.id, title: "Pocketbox can't open on this page. Try a normal website." });
  }
});
