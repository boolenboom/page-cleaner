// 頁面載入時自動套用此網站已儲存的規則，並在頁面動態變化時（無限捲動、SPA 換頁）重新套用。
(async () => {
  const key = DC.storageKey();
  let rules = [];
  try {
    const data = await chrome.storage.local.get(key);
    rules = data[key] || [];
  } catch { return; }
  if (!rules.length) return;

  const run = () => rules.forEach((r) => DC.applyRule(r));
  run();

  let timer = null;
  const mo = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      mo.disconnect();          // 避免自己的修改觸發自己
      run();
      mo.observe(document.body, { childList: true, subtree: true });
    }, 400);
  });
  if (document.body) mo.observe(document.body, { childList: true, subtree: true });

  // 讓主介面在清除規則時可以停止監聽
  window.__dcApplyObserver = mo;
})();
