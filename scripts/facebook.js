// Facebook-specific request details stay in the isolated content script.
const AllReactsAPI = (() => {
    function getStoryId() {
        const current = document.querySelector('.xh8yej3.x1n2onr6.xl56j7k.x5yr21d.x78zum5.x6s0dn4[data-id]');
        if (current?.getClientRects().length && current.dataset.id) return current.dataset.id;
        const segment = location.pathname.split('/')[3];
        if (segment) {
            try {
                const id = decodeURIComponent(segment);
                if (/^S:_/.test(atob(id))) return id;
            } catch {
                // Some viewer URLs omit the encoded ID.
            }
        }
        return null;
    }

    /**
     * Lấy mã xác thực fb_dtsg từ HTML
     * @returns {string} - Mã fb_dtsg nếu tìm thấy, ngược lại là chuỗi rỗng
     */
    function getFbdtsg(html) {
        const regex = /"DTSGInitialData",\[],{"token":"(.+?)"/gm;
        const resp = regex.exec(html);
        return resp ? resp[1] : '';
    }

    function getLsd(html) {
        let match = /name=\"lsd\" value=\"([^\"]+)\"/m.exec(html);
        if (match) return match[1];
        match = /\["LSD",\[],\{"token":"(.+?)"\}\]/m.exec(html);
        return match ? match[1] : '';
    }

    function getXFbLsd(html) {
        let match = /"token"\s*:\s*"([A-Za-z0-9\-_]+)"\s*,\s*"name"\s*:\s*"x-fb-lsd"/m.exec(html);
        if (match) return match[1];
        match = /\["X_FB_LSD",\[],\{"token":"(.+?)"\}\]/m.exec(html);
        return match ? match[1] : '';
    }

    function getAsbdId(html) {
        const match = /"ASBD_ID"\s*:\s*"?(\d+)"?/m.exec(html);
        return match ? match[1] : '';
    }

    function getJazoest(fb_dtsg) {
        if (!fb_dtsg) return '';
        let sum = 0;
        for (let i = 0; i < fb_dtsg.length; i++) sum += fb_dtsg.charCodeAt(i);
        return '2' + sum;
    }

    function getSpinR(html) {
        let match = /"__spin_r":(\d+)/m.exec(html);
        if (match) return match[1];
        match = /__spin_r\s*\n\s*(\d+)/m.exec(html);
        return match ? match[1] : '';
    }

    function getSpinB(html) {
        let match = /"__spin_b":"([^"]+)"/m.exec(html);
        if (match) return match[1];
        match = /__spin_b\s*\n\s*([A-Za-z0-9_\-]+)/m.exec(html);
        return match ? match[1] : '';
    }

    function getSpinT(html) {
        let match = /"__spin_t":(\d+)/m.exec(html);
        if (match) return match[1];
        match = /__spin_t\s*\n\s*(\d+)/m.exec(html);
        return match ? match[1] : '';
    }

    /**
     * Lấy ID người dùng từ cookie
     * @returns {string} - ID người dùng nếu tìm thấy, ngược lại là chuỗi rỗng
     */
    function getUserId() {
        const regex = /c_user=(\d+)(?:;|$)/gm;
        const resp = regex.exec(document.cookie);
        return resp ? resp[1] : '';
    }

    async function send(story_id, message) {
        const html = document.documentElement.innerHTML;
        const user_id = getUserId();
        const fb_dtsg = getFbdtsg(html);
        if (!story_id || !user_id || !fb_dtsg) throw new Error('SESSION');
        const lsd = getLsd(html);
        const x_fb_lsd = getXFbLsd(html);
        const asbd_id = getAsbdId(html);
        const jazoest = getJazoest(fb_dtsg);
        const spin_r = getSpinR(html);
        const spin_b = getSpinB(html);
        const spin_t = getSpinT(html);
        // Dữ liệu gửi đi cho mutation GraphQL
        const variables = {
            input: {
                attribution_id_v2: `StoriesCometSuspenseRoot.react,comet.stories.viewer,via_extension,${Date.now()},,,,,`,
                lightweight_reaction_actions: {
                    offsets: [0],  // Đặt offset cho phản ứng
                    reaction: message,  // Loại phản ứng (emoji)
                },
                message: message,  // Tin nhắn phản hồi
                story_id: story_id,  // ID story
                story_reply_type: 'LIGHT_WEIGHT',
                actor_id: user_id,  // ID người dùng
                client_mutation_id: String(Math.floor(Math.random() * 1000000)),
            },
        };
        // Tạo body cho request
        const body = new URLSearchParams();
        body.append('av', user_id);  // ID người dùng
        body.append('__aaid', 0);
        body.append('__user', user_id);  // User ID cho xác thực
        body.append('__a', 1);  // Thông số yêu cầu
        body.append('__req', '10');
        body.append('__comet_req', '15');
        body.append('fb_dtsg', fb_dtsg);  // Mã fb_dtsg
        if (jazoest) body.append('jazoest', jazoest);
        if (lsd) body.append('lsd', lsd);
        if (spin_r) body.append('__spin_r', spin_r);
        if (spin_b) body.append('__spin_b', spin_b);
        if (spin_t) body.append('__spin_t', spin_t);
        body.append('fb_api_caller_class', 'RelayModern');
        body.append('fb_api_req_friendly_name', 'useStoriesSendReplyMutation');
        body.append('variables', JSON.stringify(variables));  // Dữ liệu gửi đi
        body.append('server_timestamps', true);
        body.append('doc_id', '9697491553691692');

        const response = await fetch('https://www.facebook.com/api/graphql/', {
            method: 'POST',
            signal: AbortSignal.timeout(15000),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': '*/*',
                ...(asbd_id ? { 'x-asbd-id': asbd_id } : {}),
                ...(x_fb_lsd ? { 'x-fb-lsd': x_fb_lsd } : {}),
                'x-fb-friendly-name': 'useStoriesSendReplyMutation',
            },
            credentials: 'include',
            body,
        });

        if (response.status === 429) throw new Error('LIMIT');
        if (!response.ok) throw new Error('HTTP');
        const result = await response.json();
        if (result.errors?.length || !result.data || !Object.values(result.data).some(Boolean)) {
            throw new Error('REJECTED');
        }
    }

    return { getStoryId, send };
})();
