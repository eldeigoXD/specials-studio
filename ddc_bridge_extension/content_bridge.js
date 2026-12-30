/**
 * Content Script Bridge — relays messages between Specials Studio Web App and the Extension Service Worker.
 */
(function () {
  'use strict';

  // Announce bridge presence to the web application
  function announceReady() {
    window.postMessage(
      {
        source: 'SPECIALS_DDC_BRIDGE',
        type: 'BRIDGE_READY',
        version: '2.0.0'
      },
      '*'
    );
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== 'SPECIALS_STUDIO_APP' || !msg.reqId || !msg.action) return;

    if (msg.action === 'BRIDGE_HANDSHAKE') {
      window.postMessage(
        {
          source: 'SPECIALS_DDC_BRIDGE',
          reqId: msg.reqId,
          ok: true,
          data: { installed: true, version: '2.0.0' }
        },
        '*'
      );
      return;
    }

    try {
      chrome.runtime.sendMessage(
        { action: msg.action, payload: msg.payload || {} },
        (response) => {
          const lastErr = chrome.runtime.lastError;
          if (lastErr) {
            window.postMessage(
              {
                source: 'SPECIALS_DDC_BRIDGE',
                reqId: msg.reqId,
                ok: false,
                error: lastErr.message || 'No se pudo comunicar con la extensión DDC Bridge.'
              },
              '*'
            );
            return;
          }
          window.postMessage(
            {
              source: 'SPECIALS_DDC_BRIDGE',
              reqId: msg.reqId,
              ok: Boolean(response && response.ok),
              data: response ? response.data : null,
              error: response && !response.ok ? (response.error || 'Error desconocido en DDC Bridge') : null
            },
            '*'
          );
        }
      );
    } catch (err) {
      window.postMessage(
        {
          source: 'SPECIALS_DDC_BRIDGE',
          reqId: msg.reqId,
          ok: false,
          error: String(err && err.message ? err.message : err)
        },
        '*'
      );
    }
  });

  announceReady();
  document.addEventListener('DOMContentLoaded', announceReady);
})();
