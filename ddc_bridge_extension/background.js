/**
 * Specials Studio — DDC Cox Bridge Background Service Worker (Manifest V3)
 * Executes authenticated Media Library & Promotions Manager v2 API calls inside
 * the user's existing open apps.dealercenter.coxautoinc.com tab without Selenium.
 */

const DDC_HOST = 'apps.dealercenter.coxautoinc.com';
const JWT_COOKIE_NAME = 'JWTAuth';
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function generateUlid(nowMs = Date.now()) {
  let timePart = '';
  let t = nowMs;
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[t % 32] + timePart;
    t = Math.floor(t / 32);
  }
  let randPart = '';
  for (let i = 0; i < 16; i++) {
    randPart += CROCKFORD[Math.floor(Math.random() * 32)];
  }
  return timePart + randPart;
}

function decodeJwtPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const jsonStr = atob(base64 + pad);
    const obj = JSON.parse(jsonStr);
    return obj && typeof obj === 'object' ? obj : null;
  } catch (_) {
    return null;
  }
}

function parseAccountFromUrl(urlStr) {
  if (!urlStr) return { siteId: null, userId: null };
  const m = urlStr.match(/\/as\/([^/?#]+)(?:\/([^/?#]+))?/i);
  if (!m) return { siteId: null, userId: null };
  const siteId = m[1] || null;
  const userId = m[2] || (siteId ? `${siteId}-admin` : null);
  return { siteId, userId };
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function runInDdcTab(tabId, label, func, args = []) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func,
    args
  });
  const entry = results && results[0];
  if (!entry) {
    throw new Error(`No se obtuvo respuesta al ejecutar "${label}" en la pestaña de DDC.`);
  }
  if (entry.error) {
    throw new Error(entry.error.message || String(entry.error));
  }
  return entry.result;
}

async function findDdcSession(preferredTabId, overrideSiteId) {
  const allTabs = await chrome.tabs.query({});
  const ddcTabs = allTabs.filter((t) => t.id !== undefined && t.url && t.url.includes(DDC_HOST));

  if (!ddcTabs.length) {
    return {
      connected: false,
      reason: 'NO_DDC_TAB',
      message: 'Abre una pestaña en apps.dealercenter.coxautoinc.com e inicia sesión en el dealer.'
    };
  }

  let chosen = null;
  if (preferredTabId) {
    chosen = ddcTabs.find((t) => t.id === Number(preferredTabId)) || null;
  }
  if (!chosen) {
    // Prefer tab that has /as/<siteId> in URL, or active tab
    chosen =
      ddcTabs.find((t) => t.active && /\/as\/[^/?#]+/.test(t.url || '')) ||
      ddcTabs.find((t) => /\/as\/[^/?#]+/.test(t.url || '')) ||
      ddcTabs[0];
  }

  const cookie = await chrome.cookies.get({ url: chosen.url, name: JWT_COOKIE_NAME });
  const jwt = cookie && cookie.value ? decodeJwtPayload(cookie.value) : null;
  const operator = jwt ? ([jwt.sub, jwt.aid].find((v) => typeof v === 'string' && v.trim() !== '') || null) : null;
  const expiresAt = jwt && typeof jwt.exp === 'number' ? jwt.exp * 1000 : null;
  const expired = expiresAt !== null && expiresAt <= Date.now();

  const parsed = parseAccountFromUrl(chosen.url);
  const siteId = (overrideSiteId && overrideSiteId.trim()) || parsed.siteId || '';
  const userId = parsed.userId || (siteId ? `${siteId}-admin` : '');

  return {
    connected: Boolean(cookie && operator && !expired),
    tabId: chosen.id,
    tabUrl: chosen.url,
    tabTitle: chosen.title || '',
    siteId,
    userId,
    operator,
    expiresAt,
    expired,
    loginCookieFound: Boolean(cookie),
    allTabs: ddcTabs.map((t) => {
      const p = parseAccountFromUrl(t.url);
      return {
        tabId: t.id,
        title: t.title || t.url,
        url: t.url,
        siteId: p.siteId || '',
        userId: p.userId || ''
      };
    })
  };
}

function normalizeFolderTree(raw) {
  const labelKeys = ['description', 'libraryName', 'folderName', 'label', 'name', 'title'];
  const idKeys = ['value', 'id', 'folderId', 'libraryId'];
  const childKeys = ['children', 'subFolders', 'subfolders', 'folders', 'items'];

  const pick = (obj, keys) => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k];
    }
    return null;
  };

  const walk = (node, parentPath) => {
    if (!node || typeof node !== 'object') return null;
    const id = String(pick(node, idKeys) || '');
    const label = String(pick(node, labelKeys) || id || 'Folder');
    const rawChildren = pick(node, childKeys);
    const currentPath = parentPath ? `${parentPath} › ${label}` : label;
    const children = Array.isArray(rawChildren)
      ? rawChildren.map((c) => walk(c, currentPath)).filter(Boolean)
      : [];
    return { id, label, path: currentPath, children };
  };

  const arr = Array.isArray(raw) ? raw : [raw];
  return arr.map((n) => walk(n, '')).filter(Boolean);
}

async function handleAction(action, payload) {
  if (action === 'CHECK_SESSION') {
    return await findDdcSession(payload.tabId, payload.siteId);
  }

  if (action === 'GET_CATALOG_AND_FOLDERS') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error(sess.message || 'No hay pestaña de DDC abierta.');
    const siteId = (payload.siteId || sess.siteId || '').trim();
    const userId = (payload.userId || sess.userId || `${siteId}-admin`).trim();
    if (!siteId) throw new Error('Ingresa o selecciona un Site ID (accountId) válido de DDC.');

    const res = await runInDdcTab(
      sess.tabId,
      'getCatalogAndFolders',
      async (accId, usrId) => {
        const out = { foldersRaw: null, makes: [], bodystyles: [], tags: null, errors: {} };
        await Promise.all([
          (async () => {
            try {
              const r = await fetch(
                `https://apps.dealercenter.coxautoinc.com/medialibrary-services/client/media/getFolders?accountId=${encodeURIComponent(accId)}&userId=${encodeURIComponent(usrId)}`,
                { credentials: 'include' }
              );
              if (r.ok) out.foldersRaw = await r.json();
              else out.errors.folders = `HTTP ${r.status}`;
            } catch (e) {
              out.errors.folders = String(e);
            }
          })(),
          (async () => {
            try {
              const r = await fetch(
                `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/promotions-manager/api/vehicle/makes?locale=en_US`,
                { credentials: 'include' }
              );
              if (r.ok) out.makes = await r.json();
            } catch (_) {}
          })(),
          (async () => {
            try {
              const r = await fetch(
                `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/promotions-manager/api/vehicle/bodystyles?accountId=${encodeURIComponent(accId)}&locale=en_US`,
                { credentials: 'include' }
              );
              if (r.ok) out.bodystyles = await r.json();
            } catch (_) {}
          })(),
          (async () => {
            try {
              const r = await fetch(
                `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/promotions-manager/api/tags/accountId/${encodeURIComponent(accId)}/type/promo/locale/en_US`,
                { credentials: 'include' }
              );
              if (r.ok) out.tags = await r.json();
            } catch (_) {}
          })()
        ]);
        return out;
      },
      [siteId, userId]
    );

    return {
      siteId,
      userId,
      folderTree: res && res.foldersRaw ? normalizeFolderTree(res.foldersRaw) : [],
      makes: Array.isArray(res && res.makes) ? res.makes : [],
      bodystyles: Array.isArray(res && res.bodystyles) ? res.bodystyles : [],
      tags: (res && res.tags) || { custom: [], global: [] },
      errors: (res && res.errors) || {}
    };
  }

  if (action === 'GET_MODELS_FOR_MAKE') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error('No hay pestaña de DDC abierta.');
    const siteId = (payload.siteId || sess.siteId || '').trim();
    const userId = (payload.userId || sess.userId || `${siteId}-admin`).trim();
    const make = (payload.make || '').trim();
    if (!siteId || !make) return { make, models: [] };

    const models = await runInDdcTab(
      sess.tabId,
      'getModelsForMake',
      async (accId, usrId, mk) => {
        try {
          const r = await fetch(
            `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/promotions-manager/api/vehicle/models?locale=en_US&make=${encodeURIComponent(mk)}&accountId=${encodeURIComponent(accId)}`,
            { credentials: 'include' }
          );
          if (!r.ok) return [];
          return await r.json();
        } catch (_) {
          return [];
        }
      },
      [siteId, userId, make]
    );
    return { make, models: Array.isArray(models) ? models : [] };
  }

  if (action === 'CREATE_FOLDER') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error('No hay pestaña de DDC abierta.');
    const siteId = (payload.siteId || sess.siteId || '').trim();
    const userId = (payload.userId || sess.userId || `${siteId}-admin`).trim();
    const { parentId, libraryName } = payload;
    if (!parentId || !libraryName) throw new Error('Faltan parentId o nombre de carpeta.');

    const created = await runInDdcTab(
      sess.tabId,
      'createFolder',
      async (accId, usrId, pId, name) => {
        const r = await fetch(
          `https://apps.dealercenter.coxautoinc.com/medialibrary-services/client/write/folders?accountId=${encodeURIComponent(accId)}&userId=${encodeURIComponent(usrId)}`,
          {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ parentId: pId, accountId: accId, libraryName: name })
          }
        );
        const text = await r.text();
        if (!r.ok) return { ok: false, status: r.status, error: text };
        try {
          const data = JSON.parse(text);
          return { ok: true, folderId: data.folderId || data.id || data.libraryId, raw: data };
        } catch (_) {
          return { ok: false, status: r.status, error: text };
        }
      },
      [siteId, userId, parentId, libraryName.trim()]
    );

    if (!created || !created.ok || !created.folderId) {
      throw new Error(`No se pudo crear la carpeta "${libraryName}": ${(created && created.error) || 'respuesta inesperada'}`);
    }
    return { folderId: String(created.folderId) };
  }

  if (action === 'LIST_FOLDER_ASSETS') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error('No hay pestaña de DDC abierta.');
    const folderId = payload.folderId;
    if (!folderId) throw new Error('Selecciona una carpeta válida.');

    const assetsRes = await runInDdcTab(
      sess.tabId,
      'listFolderAssets',
      async (libId) => {
        const fetchPage = async (page, pageSize) => {
          const sizeParam = pageSize ? `&size=${pageSize}` : '';
          const r = await fetch(
            `https://apps.dealercenter.coxautoinc.com/medialibrary-services/client/media/getFolder?libraryId=${encodeURIComponent(libId)}&page=${page}${sizeParam}`,
            { credentials: 'include' }
          );
          if (!r.ok) return { ok: false, status: r.status, error: await r.text() };
          return { ok: true, data: await r.json() };
        };

        let first = await fetchPage(0, 100);
        let usedSize = 100;
        if (!first.ok) {
          first = await fetchPage(0, 0);
          usedSize = 0;
        }
        if (!first.ok) {
          return first;
        }

        const firstData = first.data;
        const firstList = Array.isArray(firstData.content) ? firstData.content : (Array.isArray(firstData) ? firstData : []);
        const items = [...firstList];

        const totalPages = typeof firstData.totalPages === 'number' ? firstData.totalPages : 1;
        if (totalPages > 1 && firstData.last !== true) {
          const maxPages = Math.min(totalPages, 25);
          const pagePromises = [];
          for (let p = 1; p < maxPages; p++) {
            pagePromises.push(fetchPage(p, usedSize));
          }
          const rest = await Promise.all(pagePromises);
          for (const resPage of rest) {
            if (resPage.ok && resPage.data) {
              const list = Array.isArray(resPage.data.content) ? resPage.data.content : [];
              items.push(...list);
            }
          }
        }
        return { ok: true, items };
      },
      [folderId]
    );

    if (!assetsRes || !assetsRes.ok) {
      throw new Error(`Error al leer carpeta de Media Library: ${(assetsRes && assetsRes.error) || 'sin respuesta'}`);
    }
    return { items: assetsRes.items };
  }

  if (action === 'FETCH_REMOTE_IMAGE') {
    const url = payload.url;
    if (!url) throw new Error('URL de imagen vacía.');
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`No se pudo descargar ${url} (HTTP ${resp.status})`);
    const contentType = resp.headers.get('content-type') || 'image/jpeg';
    const buf = await resp.arrayBuffer();
    return {
      base64: arrayBufferToBase64(buf),
      mimeType: contentType
    };
  }

  if (action === 'UPLOAD_IMAGE') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error('No hay pestaña de DDC abierta.');
    const siteId = (payload.siteId || sess.siteId || '').trim();
    const userId = (payload.userId || sess.userId || `${siteId}-admin`).trim();
    const operator = (payload.operator || sess.operator || '').trim();
    const { folderId, filename, mimeType, base64Data } = payload;

    if (!siteId || !operator) throw new Error('Sesión de DDC expirada o incompleta. Recarga la pestaña de DDC.');
    if (!folderId) throw new Error('Selecciona una carpeta destino de Media Library antes de subir.');

    const bytes = base64ToUint8Array(base64Data);
    const uploadGroupId = generateUlid();

    // 1. Request Presigned S3 URL from MARS
    const presign = await runInDdcTab(
      sess.tabId,
      'presignedUrlV2',
      async (accId, libId, fname, upGroupId, mType) => {
        const r = await fetch(
          'https://apps.dealercenter.coxautoinc.com/media-asset-routing-system/presignedUrlV2',
          {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({
              routingKey: 'web',
              accountId: accId,
              uploadGroupId: upGroupId,
              assetInfo: {
                asset: {
                  libraryId: libId,
                  filename: fname,
                  contentType: mType,
                  shouldResize: false,
                  pdfConvertToPng: false
                }
              }
            })
          }
        );
        const txt = await r.text();
        if (!r.ok) return { ok: false, error: `Presign HTTP ${r.status}: ${txt}` };
        const entry = JSON.parse(txt)?.urls?.[0];
        if (!entry || !entry.url || !entry.uploadId) {
          return { ok: false, error: `Respuesta inesperada de presignedUrlV2: ${txt.slice(0, 200)}` };
        }
        return { ok: true, s3Url: String(entry.url), fileId: String(entry.uploadId) };
      },
      [siteId, folderId, filename, uploadGroupId, mimeType]
    );

    if (!presign || !presign.ok) {
      throw new Error((presign && presign.error) || 'Fallo al solicitar URL de subida MARS.');
    }

    // 2. PUT binary bytes directly to AWS S3
    const s3Headers = {
      'content-type': mimeType,
      'x-amz-meta-accountid': siteId,
      'x-amz-meta-contenttype': mimeType,
      'x-amz-meta-createdby': operator,
      'x-amz-meta-filename': filename,
      'x-amz-meta-libraryid': folderId,
      'x-amz-meta-pdfconverttopng': 'false',
      'x-amz-meta-routingkey': 'web',
      'x-amz-meta-shouldresize': 'false',
      'x-amz-meta-uploadgroupid': uploadGroupId,
      'x-amz-meta-uploadid': presign.fileId
    };

    const s3Resp = await fetch(presign.s3Url, {
      method: 'PUT',
      headers: s3Headers,
      body: bytes
    });

    if (!s3Resp.ok) {
      const errBody = await s3Resp.text().catch(() => '');
      throw new Error(`Fallo en subida a S3 (HTTP ${s3Resp.status}): ${errBody.slice(0, 180)}`);
    }

    // 3. Register Upload & Poll until CDN URL is ready
    const reg = await runInDdcTab(
      sess.tabId,
      'registerUpload',
      async (accId, usrId, createdBy, destFolder, origName, upGroupId, fSize) => {
        const endpoint = `https://apps.dealercenter.coxautoinc.com/medialibrary-services/client/write/uploads?accountId=${encodeURIComponent(accId)}&userId=${encodeURIComponent(usrId)}`;
        const bodyStr = JSON.stringify({
          accountId: accId,
          fileSize: fSize,
          routingKey: 'MARS',
          originalFileName: origName,
          destinationFolder: destFolder,
          createdBy,
          uploadId: upGroupId
        });

        for (let attempt = 0; attempt < 12; attempt++) {
          if (attempt > 0) {
            await new Promise((r) => setTimeout(r, 1800));
          }
          const r = await fetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'application/json;charset=UTF-8' },
            body: bodyStr
          });
          if (!r.ok) {
            return { ok: false, error: `Register upload HTTP ${r.status}: ${await r.text()}` };
          }
          const data = await r.json();
          const cdnUrl = data?.assetInfo?.name;
          if (data?.status === 'UPLOADED' && typeof cdnUrl === 'string' && cdnUrl.startsWith('http')) {
            return { ok: true, cdnUrl };
          }
        }
        return { ok: false, error: 'Tiempo agotado esperando confirmación UPLOADED de Media Library.' };
      },
      [siteId, userId, operator, folderId, filename, uploadGroupId, bytes.byteLength]
    );

    if (!reg || !reg.ok) {
      throw new Error((reg && reg.error) || 'No se pudo registrar la imagen en Media Library.');
    }

    return { cdnUrl: reg.cdnUrl };
  }

  if (action === 'CREATE_PROMOTION') {
    const sess = await findDdcSession(payload.tabId, payload.siteId);
    if (!sess.tabId) throw new Error('No hay pestaña de DDC abierta.');
    const siteId = (payload.siteId || sess.siteId || '').trim();
    const userId = (payload.userId || sess.userId || `${siteId}-admin`).trim();
    const operator = (payload.operator || sess.operator || '').trim();
    if (!siteId || !operator) throw new Error('Sesión de DDC expirada o sin usuario.');

    const promoBody = { ...payload.promotionPayload };
    promoBody.accountId = siteId;
    promoBody.createdBy = operator;
    promoBody.lastUpdatedBy = operator;

    // Optional fallback design only when zero custom images are present
    if (payload.needsFallbackDesign && !promoBody.designConfigId) {
      const designRes = await runInDdcTab(
        sess.tabId,
        'createFallbackDesign',
        async (accId, usrId, op, createdDate) => {
          const uuid = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
          const r = await fetch(
            `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/specials-design-service/api/design/create`,
            {
              method: 'POST',
              credentials: 'include',
              headers: { 'content-type': 'application/json;charset=UTF-8' },
              body: JSON.stringify({
                popularity: 1,
                scope: accId,
                createdBy: op,
                createdDate,
                brightnessScore: 0.3,
                name: `VEHICLE_${uuid}`,
                background: {
                  backgroundImage: 'https://images.dealer.com/graphics/Specials/Backgrounds/Incentive/StockSnap_RLGIWWT1EL-desaturate.jpg',
                  backgroundColor: '--color-neutral-1000'
                },
                overlay: {
                  color: '--color-neutral-1000',
                  inset: false,
                  blur: false,
                  style: 'block',
                  opacity: 0.5
                },
                sizes: {
                  short_vertical: { thumbnailLayout: 'taper' },
                  tall_horizontal: { thumbnailLayout: 'taper' },
                  tall_vertical: { thumbnailLayout: 'taper' },
                  short_horizontal: { thumbnailLayout: 'taper' }
                }
              })
            }
          );
          if (!r.ok) return null;
          return await r.json();
        },
        [siteId, userId, operator, promoBody.startDateDisplay || '12/22/2026']
      );
      if (designRes && designRes.id) {
        promoBody.designConfigId = designRes.id;
      }
    }

    const created = await runInDdcTab(
      sess.tabId,
      'createPromotionV2',
      async (accId, usrId, bodyObj) => {
        const r = await fetch(
          `https://apps.dealercenter.coxautoinc.com/promotions/as/${encodeURIComponent(accId)}/${encodeURIComponent(usrId)}/promotions-manager/api/v2/promotions`,
          {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'application/json;charset=UTF-8' },
            body: JSON.stringify(bodyObj)
          }
        );
        const txt = await r.text();
        if (!r.ok) {
          return { ok: false, status: r.status, error: txt };
        }
        try {
          const data = JSON.parse(txt);
          return { ok: true, status: r.status, id: data.id, promotion: data };
        } catch (_) {
          return { ok: true, status: r.status, id: null, raw: txt };
        }
      },
      [siteId, userId, promoBody]
    );

    if (!created || !created.ok) {
      throw new Error(`Error publicando Special (HTTP ${created?.status || 0}): ${(created?.error || 'sin respuesta').slice(0, 260)}`);
    }

    return created;
  }

  throw new Error(`Acción no soportada: ${action}`);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const { action, payload } = message || {};
  handleAction(action, payload || {})
    .then((data) => sendResponse({ ok: true, data }))
    .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
  return true; // keep async channel open
});
