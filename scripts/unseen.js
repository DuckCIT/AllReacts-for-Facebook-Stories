(() => {
    'use strict';

    function isGraphQL(url) {
        try {
            const target = new URL(url, location.href);
            return target.origin === location.origin && target.pathname.includes('/graphql');
        } catch {
            return false;
        }
    }

    function isSeenMutation(body) {
        if (body instanceof URLSearchParams) body = body.toString();
        return typeof body === 'string' && body.includes('storiesUpdateSeenStateMutation');
    }

    const originalFetch = window.fetch;
    window.fetch = function (resource, options) {
        if (isSeenMutation(options?.body) && isGraphQL(resource instanceof Request ? resource.url : resource)) {
            return Promise.reject(new DOMException('Story seen request cancelled', 'AbortError'));
        }
        return originalFetch.apply(this, arguments);
    };

    const graphql = new WeakSet();
    const { open, send } = XMLHttpRequest.prototype;
    XMLHttpRequest.prototype.open = function (method, url) {
        if (isGraphQL(url)) graphql.add(this);
        else graphql.delete(this);
        return open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (body) {
        if (graphql.has(this) && isSeenMutation(body)) return this.abort();
        return send.apply(this, arguments);
    };
})();
