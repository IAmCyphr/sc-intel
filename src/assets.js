// Runs in the extension's isolated world: tells the page script where the bundled fonts are.
document.documentElement.dataset.scintelBase = chrome.runtime.getURL("");
