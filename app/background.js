// 點擊工具列按鈕（或 Alt+Shift+D）時，把主介面注入目前分頁。
// 重複注入時 content.js 會自行切換開關，不會建立第二個面板。
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['lib.js', 'Readability.js', 'analyze.js', 'content.js'],
    });
  } catch (err) {
    // chrome:// 頁面、Chrome 線上應用程式商店等頁面不允許注入
    console.warn('[頁面整理] 無法在此頁面執行：', err.message);
  }
});
