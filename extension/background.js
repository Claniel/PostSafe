// PostSafe browser extension – background script.
// It only adds a right-click menu item and opens the PostSafe page that is
// bundled inside the extension. It does not read web pages or send data anywhere.
const api = globalThis.browser ?? globalThis.chrome;

api.runtime.onInstalled.addListener(() => {
  api.contextMenus.create({
    id: 'postsafe-check-image',
    title: 'Check this image with PostSafe',
    contexts: ['image'],
  });
});

api.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== 'postsafe-check-image' || !info.srcUrl) return;
  api.tabs.create({ url: `${api.runtime.getURL('index.html')}?src=${encodeURIComponent(info.srcUrl)}` });
});

api.action.onClicked.addListener(() => {
  api.tabs.create({ url: api.runtime.getURL('index.html') });
});
