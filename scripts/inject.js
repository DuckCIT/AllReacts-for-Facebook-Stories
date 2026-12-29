const extension = chrome;

// Only the optional seen-status hook needs to run in the page context.
extension.storage.sync.get('toggleState', ({ toggleState }) => {
    if (!toggleState) return;
    const script = document.createElement('script');
    script.src = extension.runtime.getURL('scripts/unseen.js');
    script.onload = script.onerror = () => script.remove();
    (document.head || document.documentElement).append(script);
});
