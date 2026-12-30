/**
 * Specials Image Studio v1.2 — 100% Client-Side Automotive Creative Resizer
 * Features:
 * - Automatic Smart Grouping by Creative Type (Coupons, Slides, SRP, Banners) or Exact Original Dimensions
 * - Independent Per-Group Editing + Per-Image Individual Crop & Overrides
 * - Flat Batch ZIP Export & Selectable Multi-Aspect-Ratio Export (zero subfolders)
 * - Non-destructive HTML5 Canvas pipeline (original bitmaps never altered)
 */
(function () {
  'use strict';

  const PRESETS = {
    coupons: { label: 'Coupons', groupTitle: 'Grupo Coupons', w: 600, h: 450 },
    slides:  { label: 'Slides',  groupTitle: 'Grupo Slides',  w: 2000, h: 500 },
    srp:     { label: 'SRP',     groupTitle: 'Grupo SRP',     w: 600, h: 1067 },
    banners: { label: 'Banners', groupTitle: 'Grupo Banners', w: 2000, h: 200 },
    custom:  { label: 'Custom',  groupTitle: 'Grupo Custom',  w: 1200, h: 628 }
  };

  function createGroupConfig(opts) {
    const presetKey = (opts && opts.presetKey) || 'coupons';
    const presetInfo = PRESETS[presetKey] || PRESETS.coupons;
    return {
      id: (opts && opts.id) || `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      autoKey: (opts && opts.autoKey) || null,
      isPlaceholder: Boolean(opts && opts.isPlaceholder),
      name: (opts && opts.name) || presetInfo.groupTitle,
      presetKey,
      targetW: (opts && opts.targetW) || presetInfo.w,
      targetH: (opts && opts.targetH) || presetInfo.h,
      customW: (opts && opts.customW) || 1200,
      customH: (opts && opts.customH) || 628,
      fitMode: (opts && opts.fitMode) || 'contain',       // 'contain' | 'stretch' | 'crop'
      bgFill: (opts && opts.bgFill) || 'blur',            // 'blur' | 'black' | 'white' | 'custom'
      customColor: (opts && opts.customColor) || '#1E293B',
      blurRadius: (opts && opts.blurRadius !== undefined) ? opts.blurRadius : 32,
      blurBrightness: (opts && opts.blurBrightness !== undefined) ? opts.blurBrightness : 92,
      blurVignette: (opts && opts.blurVignette !== undefined) ? opts.blurVignette : 15,
      fgScale: (opts && opts.fgScale !== undefined) ? opts.fgScale : 100,
      offsetX: (opts && opts.offsetX !== undefined) ? opts.offsetX : 0,
      offsetY: (opts && opts.offsetY !== undefined) ? opts.offsetY : 0
    };
  }

  const initialPlaceholderGroup = createGroupConfig({
    id: 'grp_default',
    name: 'Configuración Inicial',
    presetKey: 'coupons',
    isPlaceholder: true
  });

  const state = {
    groupingStrategy: 'smart',     // 'smart' | 'exact' | 'single'
    filterActiveGroupOnly: false,
    groups: [initialPlaceholderGroup],
    activeGroupId: initialPlaceholderGroup.id,
    customGroupCounter: 1,
    exportFormat: 'jpeg',          // 'jpeg' | 'png' | 'webp'
    exportQuality: 90,             // 50 to 100
    items: [],                     // Uploaded creative objects
    nextId: 1
  };

  // Individual Image Modal scratch state
  const modalState = {
    itemId: null,
    activeTab: 'crop',
    cropRatioMode: 'free',
    draftCrop: { x: 0, y: 0, w: 1, h: 1 },
    draftOverrides: {
      fitMode: 'group',
      bgFill: 'group',
      customColor: '#1E293B',
      scale: null,
      offsetX: null,
      offsetY: null
    }
  };

  const supportsCanvasFilter = (function () {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    return ctx && typeof ctx.filter === 'string';
  })();

  const dom = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    sidebar: document.getElementById('sidebar'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),

    sidebarGroupContext: document.getElementById('sidebarGroupContext'),
    sidebarGroupCount: document.getElementById('sidebarGroupCount'),
    sidebarGroupSelect: document.getElementById('sidebarGroupSelect'),

    presetGrid: document.getElementById('presetGrid'),
    activeDimReadout: document.getElementById('activeDimReadout'),
    customSizePanel: document.getElementById('customSizePanel'),
    customWidthInput: document.getElementById('customWidthInput'),
    customHeightInput: document.getElementById('customHeightInput'),
    swapDimensionsBtn: document.getElementById('swapDimensionsBtn'),

    fitModeGroup: document.getElementById('fitModeGroup'),
    bgFillSection: document.getElementById('bgFillSection'),
    bgFillGroup: document.getElementById('bgFillGroup'),
    customColorSwatch: document.getElementById('customColorSwatch'),
    customColorPanel: document.getElementById('customColorPanel'),
    bgColorPicker: document.getElementById('bgColorPicker'),
    bgColorHexInput: document.getElementById('bgColorHexInput'),
    sampleEdgeColorBtn: document.getElementById('sampleEdgeColorBtn'),

    blurControlsPanel: document.getElementById('blurControlsPanel'),
    blurRadiusSlider: document.getElementById('blurRadiusSlider'),
    blurRadiusVal: document.getElementById('blurRadiusVal'),
    blurBrightnessSlider: document.getElementById('blurBrightnessSlider'),
    blurBrightnessVal: document.getElementById('blurBrightnessVal'),
    blurVignetteSlider: document.getElementById('blurVignetteSlider'),
    blurVignetteVal: document.getElementById('blurVignetteVal'),

    fineTuneSection: document.getElementById('fineTuneSection'),
    resetFineTuneBtn: document.getElementById('resetFineTuneBtn'),
    fgScaleSlider: document.getElementById('fgScaleSlider'),
    fgScaleLabel: document.getElementById('fgScaleLabel'),
    fgScaleVal: document.getElementById('fgScaleVal'),
    scaleControlHint: document.getElementById('scaleControlHint'),
    offsetXSlider: document.getElementById('offsetXSlider'),
    offsetXVal: document.getElementById('offsetXVal'),
    offsetYSlider: document.getElementById('offsetYSlider'),
    offsetYVal: document.getElementById('offsetYVal'),

    exportFormatGroup: document.getElementById('exportFormatGroup'),
    qualitySliderWrap: document.getElementById('qualitySliderWrap'),
    exportQualitySlider: document.getElementById('exportQualitySlider'),
    exportQualityVal: document.getElementById('exportQualityVal'),

    downloadZipBtn: document.getElementById('downloadZipBtn'),
    downloadZipBtnText: document.getElementById('downloadZipBtnText'),
    openMultiPresetModalBtn: document.getElementById('openMultiPresetModalBtn'),

    imageCountBadge: document.getElementById('imageCountBadge'),
    groupingStrategySelect: document.getElementById('groupingStrategySelect'),
    newCustomGroupBtn: document.getElementById('newCustomGroupBtn'),
    fileInput: document.getElementById('fileInput'),
    addMoreBtn: document.getElementById('addMoreBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    dropzone: document.getElementById('dropzone'),

    groupsNavBar: document.getElementById('groupsNavBar'),
    groupsPillsList: document.getElementById('groupsPillsList'),
    filterActiveGroupOnlyToggle: document.getElementById('filterActiveGroupOnlyToggle'),
    groupsContainer: document.getElementById('groupsContainer'),

    zipProgressBanner: document.getElementById('zipProgressBanner'),
    zipProgressText: document.getElementById('zipProgressText'),
    zipProgressPercent: document.getElementById('zipProgressPercent'),
    zipProgressFill: document.getElementById('zipProgressFill'),

    // Multi-Aspect-Ratio Export Modal
    multiExportModal: document.getElementById('multiExportModal'),
    closeMultiExportBtn: document.getElementById('closeMultiExportBtn'),
    cancelMultiExportBtn: document.getElementById('cancelMultiExportBtn'),
    confirmMultiExportBtn: document.getElementById('confirmMultiExportBtn'),
    multiExportScopeSelect: document.getElementById('multiExportScopeSelect'),
    toggleAllMultiPresetsBtn: document.getElementById('toggleAllMultiPresetsBtn'),
    multiPresetChecklist: document.getElementById('multiPresetChecklist'),
    multiCheckCustom: document.getElementById('multiCheckCustom'),
    multiCheckCustomDim: document.getElementById('multiCheckCustomDim'),

    // Individual Crop & Fine-Tune Modal
    editorModal: document.getElementById('editorModal'),
    modalFilename: document.getElementById('modalFilename'),
    modalTabGroup: document.getElementById('modalTabGroup'),
    modalTabCrop: document.getElementById('modalTabCrop'),
    modalTabAdjust: document.getElementById('modalTabAdjust'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    saveModalBtn: document.getElementById('saveModalBtn'),
    applyCropToGroupBtn: document.getElementById('applyCropToGroupBtn'),

    cropLockPresetBtn: document.getElementById('cropLockPresetBtn'),
    cropSelectionReadout: document.getElementById('cropSelectionReadout'),
    resetCropSelectionBtn: document.getElementById('resetCropSelectionBtn'),
    cropStage: document.getElementById('cropStage'),
    cropSourceImg: document.getElementById('cropSourceImg'),
    cropBox: document.getElementById('cropBox'),

    adjustCanvasStage: document.getElementById('adjustCanvasStage'),
    modalPreviewCanvas: document.getElementById('modalPreviewCanvas'),
    modalFitModeSelect: document.getElementById('modalFitModeSelect'),
    modalBgFillSelect: document.getElementById('modalBgFillSelect'),
    modalCustomColorWrap: document.getElementById('modalCustomColorWrap'),
    modalColorPicker: document.getElementById('modalColorPicker'),
    modalColorHex: document.getElementById('modalColorHex'),
    modalScaleSlider: document.getElementById('modalScaleSlider'),
    modalScaleVal: document.getElementById('modalScaleVal'),
    modalOffsetXSlider: document.getElementById('modalOffsetXSlider'),
    modalOffsetXVal: document.getElementById('modalOffsetXVal'),
    modalOffsetYSlider: document.getElementById('modalOffsetYSlider'),
    modalOffsetYVal: document.getElementById('modalOffsetYVal'),
    resetIndividualOverridesBtn: document.getElementById('resetIndividualOverridesBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  let rafPending = false;
  let sizeEstimateTimer = null;

  // =========================================================================
  // UTILITIES
  // =========================================================================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function formatAspectRatio(w, h) {
    const d = gcd(w, h);
    const rw = Math.round(w / d);
    const rh = Math.round(h / d);
    if (rw <= 32 && rh <= 32) return `${rw}:${rh}`;
    return (w / h).toFixed(2) + ':1';
  }

  function stripExtension(filename) {
    const idx = filename.lastIndexOf('.');
    return idx > 0 ? filename.slice(0, idx) : filename;
  }

  function getExportMimeAndExt() {
    if (state.exportFormat === 'png') return { mime: 'image/png', ext: 'png', quality: undefined };
    if (state.exportFormat === 'webp') return { mime: 'image/webp', ext: 'webp', quality: state.exportQuality / 100 };
    return { mime: 'image/jpeg', ext: 'jpg', quality: state.exportQuality / 100 };
  }

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function isValidHex(hex) {
    return /^#[0-9A-Fa-f]{6}$/.test(hex);
  }

  // =========================================================================
  // ASSET CLASSIFIER (Specials vs Alert Banners vs Ignored Off-Site Ads)
  // =========================================================================
  const OFFSITE_AD_DIMENSIONS = new Set([
    '300x250', '336x280', '728x90', '160x600', '120x600', '300x600',
    '970x250', '970x90', '320x50', '320x100', '468x60',
    '960x1200', '1200x1200', '1080x1080', '1080x1920', '1200x628',
    '1200x900', '1920x1005', '851x315', '500x500', '2000x800', '960x720'
  ]);

  /**
   * Classifies any local or Media Library creative asset into:
   * - { category: 'ignore', reason } (PMAX, PMAX2, PMAX3, LB, MR, WS, DA, GBP, Social, PDFs, etc.)
   * - { category: 'alert_banner', alertRole: 'desktop' | 'mobile' } (AB, BN_A, BN_M, 2000x60, 600x100)
   * - { category: 'special' } (SL, SL_M, SRP, BN 2000x200, Coupons)
   */
  function classifyCreativeAsset(filename, width, height, opts) {
    const strictMedia = Boolean(opts && opts.strictMediaLibrary);
    const rawName = String(filename || '').trim();
    const cleanPath = rawName.split('?')[0];
    const extMatch = cleanPath.match(/\.([a-z0-9]{2,5})$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';

    if (ext && /^(pdf|indd|psd|ai|eps|xlsx?|xlsm|csv|docx?|zip|rar|txt|mp4|mov|avi)$/i.test(ext)) {
      return { category: 'ignore', reason: 'non_image' };
    }

    const base = cleanPath.replace(/\.[a-z0-9]{2,5}$/i, '');
    const w = Number(width) || 0;
    const h = Number(height) || 0;

    // 1. Reference / Compliance screenshots & docs
    if (/compliance[\s_\-]*(onsite|offsite)|creative[\s_\-]+reference/i.test(base)) {
      return { category: 'ignore', reason: 'reference' };
    }

    // 2. Explicit Off-site / Paid Media / Display Ad filename codes (PMAX, LB, MR, WS, DA, GBP, OT, Social)
    if (
      /(?:^|[\s_\-])(pmax\d*|gbp\d*|eblast\d*|ig[\s_\-]*story|fb[\s_\-]*cover|fb[\s_\-]*event|social[\s_\-]*post)(?=$|[\s_\-])/i.test(base) ||
      /(?:[\s_\-])(lb\d*|mr\d*|ws\d*|da\d*|ot\d*)(?:[\s_\-]+\d{2,4}\s*x\s*\d{2,4})?$/i.test(base)
    ) {
      return { category: 'ignore', reason: 'offsite_token' };
    }

    // 3. Alert Banners (BN_A, BN_M, AB, AB_D, AB_M, 2000x60 Desktop, 600x100 Mobile)
    if (
      /(?:^|[\s_\-])(bn[_\-]?a|bn[_\-]?ad|ab[_\-]?d|ab[_\-]?desk(?:top)?|alert[_\-]?desk(?:top)?|alert[_\-]?banner[_\-]?desk(?:top)?)(?=$|[\s_\-])/i.test(base) ||
      /(?:^|[\s_\-])2000\s*x\s*60(?=$|[\s_\-])/i.test(base)
    ) {
      return { category: 'alert_banner', alertRole: 'desktop' };
    }

    if (
      /(?:^|[\s_\-])(bn[_\-]?m|bn[_\-]?am|ab[_\-]?m|ab[_\-]?mob(?:ile)?|alert[_\-]?mob(?:ile)?|alert[_\-]?banner[_\-]?mob(?:ile)?)(?=$|[\s_\-])/i.test(base) ||
      /(?:^|[\s_\-])600\s*x\s*100(?=$|[\s_\-])/i.test(base)
    ) {
      return { category: 'alert_banner', alertRole: 'mobile' };
    }

    if (/(?:^|[\s_\-])(ab|alert[_\-]?banner)(?=$|[\s_\-])/i.test(base)) {
      const isMob = /mob|600\s*x\s*100/i.test(base) || (w > 0 && w <= 1000);
      return { category: 'alert_banner', alertRole: isMob ? 'mobile' : 'desktop' };
    }

    if (w > 0 && h > 0) {
      if (w >= 1400 && h >= 40 && h <= 120 && (w / h) >= 15) {
        return { category: 'alert_banner', alertRole: 'desktop' };
      }
      if (
        (w === 600 && h === 100) ||
        (w >= 500 && w <= 700 && h >= 80 && h <= 125 && !(w === 728 && h === 90) && !(w === 468 && h === 60))
      ) {
        return { category: 'alert_banner', alertRole: 'mobile' };
      }
    }

    // 4. Dimension-based Off-site / IAB Display Ad filtering when reading Media Library folders
    if (strictMedia && w > 0 && h > 0) {
      const dimKey = `${w}x${h}`;
      const hasExplicitSpecialToken = /(?:^|[\s_\-])(sl[_\-]?m|sl|srp|cpn|coupon|slide)(?=$|[\s_\-])/i.test(base);
      if (!hasExplicitSpecialToken && OFFSITE_AD_DIMENSIONS.has(dimKey)) {
        return { category: 'ignore', reason: `offsite_dim_${dimKey}` };
      }
    }

    return { category: 'special' };
  }

  function inferSpecialDimensionsFromName(filename) {
    const base = String(filename || '').split('?')[0].replace(/\.[a-z0-9]{2,5}$/i, '').toLowerCase();
    const spaced = base.replace(/[_\-]+/g, ' ');
    if (/(?:^|\s)sl\s*m(?:\s|$)|\bcoupon\b|\bcpn\b|mobile.*slide|\b600\s*x\s*450\b/.test(spaced)) {
      return { w: 600, h: 450 };
    }
    if (/\bsrp\b|\b600\s*x\s*1067\b/.test(spaced)) {
      return { w: 600, h: 1067 };
    }
    if (/(?:^|\s)bn(?:\s|$)|\b2000\s*x\s*200\b|short\s+horizontal/.test(spaced)) {
      return { w: 2000, h: 200 };
    }
    return { w: 2000, h: 500 };
  }

  function sampleDominantEdgeColor(img) {
    try {
      const c = document.createElement('canvas');
      const s = 24;
      c.width = s;
      c.height = s;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, s, s);
      const data = ctx.getImageData(0, 0, s, s).data;
      let r = 0, g = 0, b = 0, count = 0;
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          if (x === 0 || x === s - 1 || y === 0 || y === s - 1) {
            const idx = (y * s + x) * 4;
            const alpha = data[idx + 3];
            if (alpha > 32) {
              r += data[idx];
              g += data[idx + 1];
              b += data[idx + 2];
              count++;
            }
          }
        }
      }
      if (!count) return '#1E293B';
      const toHex = (n) => Math.round(n / count).toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    } catch (_) {
      return '#1E293B';
    }
  }

  // =========================================================================
  // AUTOMATIC GROUP DETECTION & GROUP STATE HELPERS
  // =========================================================================
  /**
   * Detects the closest dealership preset category from original pixel dimensions:
   * - Vertical (< 0.85): SRP (600x1067)
   * - Standard / Boxy (0.85 to 2.25, e.g. 650x400 = 1.625): Coupons (600x450)
   * - Wide Hero / Slide (2.25 to 6.8, e.g. 1845x400 = 4.61): Slides (2000x500)
   * - Ultra-Wide Ribbon (>= 6.8, e.g. 2000x200 = 10.0): Banners (2000x200)
   */
  function detectClosestPresetKey(origW, origH) {
    const ratio = origW / Math.max(1, origH);
    if (ratio < 0.85) return 'srp';
    if (ratio < 2.25) return 'coupons';
    if (ratio < 6.8) return 'slides';
    return 'banners';
  }

  function getActiveGroup() {
    let grp = state.groups.find((g) => g.id === state.activeGroupId);
    if (!grp) {
      if (!state.groups.length) {
        const fallback = createGroupConfig({ id: 'grp_default', name: 'Configuración Inicial', isPlaceholder: true });
        state.groups.push(fallback);
      }
      grp = state.groups[0];
      state.activeGroupId = grp.id;
    }
    return grp;
  }

  function getGroupForItem(item) {
    return state.groups.find((g) => g.id === item.groupId) || getActiveGroup();
  }

  function getItemsInGroup(groupId) {
    return state.items.filter((it) => it.groupId === groupId);
  }

  /**
   * Finds or creates the appropriate group for an uploaded image according to `state.groupingStrategy`.
   */
  function assignGroupForImage(origW, origH, templateDefaults) {
    // Remove initial empty placeholder once real images arrive
    if (state.groups.length === 1 && state.groups[0].isPlaceholder && state.items.length === 0) {
      state.groups = [];
    }

    const baseDefaults = templateDefaults || {};
    const suggestedPreset = detectClosestPresetKey(origW, origH);

    if (state.groupingStrategy === 'single') {
      let singleGrp = state.groups.find((g) => g.autoKey === 'single_all') || state.groups[0];
      if (!singleGrp) {
        singleGrp = createGroupConfig({
          ...baseDefaults,
          id: 'grp_single_all',
          autoKey: 'single_all',
          isPlaceholder: false,
          name: 'Todas las Imágenes',
          presetKey: baseDefaults.presetKey || suggestedPreset
        });
        state.groups.push(singleGrp);
      }
      return singleGrp;
    }

    if (state.groupingStrategy === 'exact') {
      const exactKey = `exact_${origW}x${origH}`;
      let exactGrp = state.groups.find((g) => g.autoKey === exactKey);
      if (!exactGrp) {
        const pInfo = PRESETS[suggestedPreset];
        exactGrp = createGroupConfig({
          id: `grp_${exactKey}`,
          autoKey: exactKey,
          name: `Grupo ${origW}×${origH}`,
          presetKey: suggestedPreset,
          targetW: pInfo.w,
          targetH: pInfo.h
        });
        state.groups.push(exactGrp);
      }
      return exactGrp;
    }

    // Default: 'smart' — Group by Creative Type (Coupons / Slides / SRP / Banners)
    const smartKey = `smart_${suggestedPreset}`;
    let smartGrp = state.groups.find((g) => g.autoKey === smartKey);
    if (!smartGrp) {
      const pInfo = PRESETS[suggestedPreset];
      smartGrp = createGroupConfig({
        id: `grp_${smartKey}`,
        autoKey: smartKey,
        name: pInfo.groupTitle,
        presetKey: suggestedPreset,
        targetW: pInfo.w,
        targetH: pInfo.h
      });
      state.groups.push(smartGrp);
    }
    return smartGrp;
  }

  function pruneEmptyAutoGroups() {
    if (state.items.length === 0) {
      const placeholder = createGroupConfig({
        id: 'grp_default',
        name: 'Configuración Inicial',
        presetKey: 'coupons',
        isPlaceholder: true
      });
      state.groups = [placeholder];
      state.activeGroupId = placeholder.id;
      return;
    }

    // Keep groups that have items OR were manually created by user (`autoKey === null && !isPlaceholder`)
    state.groups = state.groups.filter((g) => {
      if (!g.isPlaceholder && g.autoKey === null) return true;
      return state.items.some((it) => it.groupId === g.id);
    });

    if (!state.groups.some((g) => g.id === state.activeGroupId)) {
      state.activeGroupId = state.groups[0].id;
    }
  }

  function regroupAllItemsByStrategy() {
    if (!state.items.length) return;

    // Remember previous group configs by presetKey so user's Stretch/Blur choices carry over smoothly!
    const prevByPreset = {};
    for (const g of state.groups) {
      prevByPreset[g.presetKey] = g;
    }

    state.groups = [];
    for (const item of state.items) {
      const suggested = detectClosestPresetKey(item.origW, item.origH);
      const prevMatch = prevByPreset[suggested];
      const grp = assignGroupForImage(item.origW, item.origH, prevMatch);
      if (prevMatch && grp.fitMode === 'contain' && prevMatch.fitMode !== 'contain') {
        grp.fitMode = prevMatch.fitMode;
        grp.bgFill = prevMatch.bgFill;
        grp.customColor = prevMatch.customColor;
        grp.blurRadius = prevMatch.blurRadius;
        grp.blurBrightness = prevMatch.blurBrightness;
        grp.blurVignette = prevMatch.blurVignette;
        grp.fgScale = prevMatch.fgScale;
        grp.offsetX = prevMatch.offsetX;
        grp.offsetY = prevMatch.offsetY;
      }
      item.groupId = grp.id;
    }

    state.activeGroupId = state.groups[0].id;
    syncSidebarFromActiveGroup();
    rebuildGroupsDOM();
    scheduleRenderAll();
  }

  function setActiveGroup(groupId) {
    if (!state.groups.some((g) => g.id === groupId)) return;
    state.activeGroupId = groupId;
    syncSidebarFromActiveGroup();
    updateGroupsActiveVisualState();
  }

  function syncSidebarFromActiveGroup() {
    const grp = getActiveGroup();

    // Preset cards
    dom.presetGrid.querySelectorAll('.preset-card').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === grp.presetKey);
    });
    dom.customWidthInput.value = String(grp.customW || grp.targetW);
    dom.customHeightInput.value = String(grp.customH || grp.targetH);

    // Fit mode buttons
    dom.fitModeGroup.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === grp.fitMode);
    });

    // Background fill chips
    dom.bgFillGroup.querySelectorAll('.fill-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.fill === grp.bgFill);
    });
    dom.bgColorPicker.value = grp.customColor;
    dom.bgColorHexInput.value = grp.customColor;
    dom.customColorSwatch.style.background = grp.customColor;

    // Blur sliders
    dom.blurRadiusSlider.value = String(grp.blurRadius);
    dom.blurRadiusVal.textContent = `${grp.blurRadius} px`;
    dom.blurBrightnessSlider.value = String(grp.blurBrightness);
    dom.blurBrightnessVal.textContent = `${grp.blurBrightness}%`;
    dom.blurVignetteSlider.value = String(grp.blurVignette);
    dom.blurVignetteVal.textContent = `${grp.blurVignette}%`;

    // Fine-tune sliders
    dom.fgScaleSlider.value = String(grp.fgScale);
    dom.fgScaleVal.textContent = `${grp.fgScale}%`;
    dom.offsetXSlider.value = String(grp.offsetX);
    dom.offsetXVal.textContent = `${grp.offsetX}%`;
    dom.offsetYSlider.value = String(grp.offsetY);
    dom.offsetYVal.textContent = `${grp.offsetY}%`;

    updateUIControlsVisibility();
  }

  // =========================================================================
  // CORE NON-DESTRUCTIVE CANVAS RENDER ENGINE
  // =========================================================================
  function resolveItemSettings(item, overrideDraft) {
    const grp = getGroupForItem(item);
    const ov = overrideDraft || item.overrides;
    const isCustomMode = ov.fitMode && ov.fitMode !== 'group' && ov.fitMode !== 'global';
    const isCustomFill = ov.bgFill && ov.bgFill !== 'group' && ov.bgFill !== 'global';

    const fitMode = isCustomMode ? ov.fitMode : grp.fitMode;
    const bgFill = isCustomFill ? ov.bgFill : grp.bgFill;
    const customColor = (ov.bgFill === 'custom' && ov.customColor) ? ov.customColor : grp.customColor;
    const scale = (ov.scale !== null && ov.scale !== undefined) ? ov.scale : grp.fgScale;
    const offsetX = (ov.offsetX !== null && ov.offsetX !== undefined) ? ov.offsetX : grp.offsetX;
    const offsetY = (ov.offsetY !== null && ov.offsetY !== undefined) ? ov.offsetY : grp.offsetY;

    return {
      targetW: grp.targetW,
      targetH: grp.targetH,
      fitMode,
      bgFill,
      customColor,
      scale,
      offsetX,
      offsetY,
      blurRadius: grp.blurRadius,
      blurBrightness: grp.blurBrightness,
      blurVignette: grp.blurVignette
    };
  }

  function hasCustomChanges(item) {
    const c = item.crop;
    const cropChanged = Math.abs(c.x) > 0.001 || Math.abs(c.y) > 0.001 || Math.abs(c.w - 1) > 0.001 || Math.abs(c.h - 1) > 0.001;
    const ov = item.overrides;
    const ovChanged =
      (ov.fitMode && ov.fitMode !== 'group' && ov.fitMode !== 'global') ||
      (ov.bgFill && ov.bgFill !== 'group' && ov.bgFill !== 'global') ||
      ov.scale !== null ||
      ov.offsetX !== null ||
      ov.offsetY !== null;
    return cropChanged || ovChanged;
  }

  function renderItemToCanvas(canvas, item, outW, outH, customCrop, customOverrides, resolutionScale) {
    const scaleRatio = resolutionScale || 1;
    if (canvas.width !== outW || canvas.height !== outH) {
      canvas.width = outW;
      canvas.height = outH;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const img = item.img;
    if (!img) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outW, outH);
      ctx.restore();
      return;
    }
    const crop = customCrop || item.crop;
    const sx = clamp(Math.round(crop.x * img.naturalWidth), 0, img.naturalWidth - 1);
    const sy = clamp(Math.round(crop.y * img.naturalHeight), 0, img.naturalHeight - 1);
    const sw = clamp(Math.round(crop.w * img.naturalWidth), 1, img.naturalWidth - sx);
    const sh = clamp(Math.round(crop.h * img.naturalHeight), 1, img.naturalHeight - sy);

    const cfg = resolveItemSettings(item, customOverrides);

    const drawBackgroundFill = () => {
      if (cfg.bgFill === 'black') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, outW, outH);
      } else if (cfg.bgFill === 'white') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outW, outH);
      } else if (cfg.bgFill === 'custom') {
        ctx.fillStyle = isValidHex(cfg.customColor) ? cfg.customColor : '#1E293B';
        ctx.fillRect(0, 0, outW, outH);
      } else {
        ctx.fillStyle = item.edgeColor || '#1E293B';
        ctx.fillRect(0, 0, outW, outH);

        const effBlur = Math.max(2, cfg.blurRadius * scaleRatio);
        const coverScale = Math.max(outW / sw, outH / sh);
        const overscan = Math.ceil(effBlur * 2.8);
        const bw = sw * coverScale + overscan * 2;
        const bh = sh * coverScale + overscan * 2;
        const bx = (outW - bw) / 2;
        const by = (outH - bh) / 2;

        if (supportsCanvasFilter) {
          ctx.save();
          ctx.filter = `blur(${effBlur.toFixed(1)}px) brightness(${cfg.blurBrightness}%)`;
          ctx.drawImage(img, sx, sy, sw, sh, bx, by, bw, bh);
          ctx.restore();
        } else {
          const tmp = document.createElement('canvas');
          const downFactor = clamp(Math.round(effBlur * 0.65), 4, 32);
          tmp.width = Math.max(8, Math.round(outW / downFactor));
          tmp.height = Math.max(8, Math.round(outH / downFactor));
          const tctx = tmp.getContext('2d');
          tctx.imageSmoothingEnabled = true;
          tctx.drawImage(img, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height);
          ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, -overscan * 0.4, -overscan * 0.4, outW + overscan * 0.8, outH + overscan * 0.8);
          if (cfg.blurBrightness < 100) {
            ctx.fillStyle = `rgba(0,0,0,${(100 - cfg.blurBrightness) / 100})`;
            ctx.fillRect(0, 0, outW, outH);
          }
        }

        if (cfg.blurVignette > 0) {
          const maxR = Math.hypot(outW, outH) * 0.55;
          const grad = ctx.createRadialGradient(outW / 2, outH / 2, maxR * 0.25, outW / 2, outH / 2, maxR);
          const alpha = clamp(cfg.blurVignette / 100, 0, 0.85);
          grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          grad.addColorStop(1, `rgba(0, 0, 0, ${alpha.toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, outW, outH);
        }
      }
    };

    if (cfg.fitMode === 'stretch') {
      if (state.exportFormat === 'jpeg') {
        ctx.fillStyle = cfg.bgFill === 'black' ? '#000000' : (cfg.bgFill === 'custom' ? cfg.customColor : '#FFFFFF');
        ctx.fillRect(0, 0, outW, outH);
      }
      const scaleFactor = cfg.scale / 100;
      if (Math.abs(scaleFactor - 1) < 0.001 && cfg.offsetX === 0 && cfg.offsetY === 0) {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      } else {
        if (scaleFactor < 1) drawBackgroundFill();
        const dw = outW * scaleFactor;
        const dh = outH * scaleFactor;
        const availX = Math.max(Math.abs(outW - dw) / 2, outW * 0.35);
        const availY = Math.max(Math.abs(outH - dh) / 2, outH * 0.35);
        const dx = (outW - dw) / 2 + (cfg.offsetX / 100) * availX;
        const dy = (outH - dh) / 2 + (cfg.offsetY / 100) * availY;
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      }
    } else if (cfg.fitMode === 'crop') {
      if (state.exportFormat === 'jpeg') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, outW, outH);
      }
      const baseCover = Math.max(outW / sw, outH / sh);
      const zoom = Math.max(1, cfg.scale / 100);
      const finalScale = baseCover * zoom;
      const dw = sw * finalScale;
      const dh = sh * finalScale;

      const maxPanX = Math.max(0, (dw - outW) / 2);
      const maxPanY = Math.max(0, (dh - outH) / 2);
      const dx = (outW - dw) / 2 + (cfg.offsetX / 100) * maxPanX;
      const dy = (outH - dh) / 2 + (cfg.offsetY / 100) * maxPanY;

      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    } else {
      drawBackgroundFill();

      const baseContain = Math.min(outW / sw, outH / sh);
      const finalScale = baseContain * (cfg.scale / 100);
      const dw = sw * finalScale;
      const dh = sh * finalScale;

      const availX = Math.max(Math.abs(outW - dw) / 2, outW * 0.35);
      const availY = Math.max(Math.abs(outH - dh) / 2, outH * 0.35);
      const dx = (outW - dw) / 2 + (cfg.offsetX / 100) * availX;
      const dy = (outH - dh) / 2 + (cfg.offsetY / 100) * availY;

      ctx.filter = 'none';
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    ctx.restore();
  }

  async function exportItemBlob(item, targetW, targetH) {
    if (item.isRemoteMedia && !item.bitmapLoaded) {
      await ensureItemBitmapLoaded(item);
    }
    return new Promise((resolve, reject) => {
      const offscreen = document.createElement('canvas');
      renderItemToCanvas(offscreen, item, targetW, targetH, null, null, 1);
      const { mime, quality } = getExportMimeAndExt();
      offscreen.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('No se pudo exportar la imagen desde Canvas.'));
        },
        mime,
        quality
      );
    });
  }

  // =========================================================================
  // GROUPED DOM STRUCTURE & LIVE PREVIEW RENDERING
  // =========================================================================
  function getPreviewDimensions(targetW, targetH) {
    const maxPreviewSide = 1200;
    const longest = Math.max(targetW, targetH);
    if (longest <= maxPreviewSide) {
      return { w: targetW, h: targetH, ratio: 1 };
    }
    const r = maxPreviewSide / longest;
    return {
      w: Math.max(16, Math.round(targetW * r)),
      h: Math.max(16, Math.round(targetH * r)),
      ratio: r
    };
  }

  function getGroupModeSummaryText(grp) {
    if (grp.fitMode === 'stretch') return 'Stretch Directo';
    if (grp.fitMode === 'crop') return 'Crop / Cover';
    const fillMap = { blur: 'Blur Fill', black: 'Fondo Negro', white: 'Fondo Blanco', custom: 'Color Hex' };
    return `Contain + ${fillMap[grp.bgFill] || 'Fill'}`;
  }

  function getItemModeShortLabel(item) {
    const cfg = resolveItemSettings(item);
    if (cfg.fitMode === 'stretch') return 'Stretch Directo';
    if (cfg.fitMode === 'crop') return 'Crop / Cover';
    const fillMap = { blur: 'Blur Fill', black: 'Fondo Negro', white: 'Fondo Blanco', custom: 'Color Hex' };
    return `Contain • ${fillMap[cfg.bgFill] || 'Fill'}`;
  }

  /**
   * Rebuilds the Group Navigation Pills, Sidebar Group Dropdown, and Group Sections container.
   */
  function rebuildGroupsDOM() {
    dom.groupsContainer.innerHTML = '';
    dom.groupsPillsList.innerHTML = '';
    dom.sidebarGroupSelect.innerHTML = '';

    const hasItems = state.items.length > 0;
    dom.groupsNavBar.classList.toggle('hidden', !hasItems);

    for (const grp of state.groups) {
      const groupItems = getItemsInGroup(grp.id);
      const count = groupItems.length;

      // 1. Sidebar Dropdown Option
      const opt = document.createElement('option');
      opt.value = grp.id;
      opt.textContent = grp.isPlaceholder
        ? `${grp.name} (${grp.targetW}×${grp.targetH})`
        : `${grp.name} (${count}) → ${grp.targetW}×${grp.targetH}`;
      if (grp.id === state.activeGroupId) opt.selected = true;
      dom.sidebarGroupSelect.appendChild(opt);

      if (!hasItems) continue;

      // 2. Top Navigation Pill
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'group-nav-pill' + (grp.id === state.activeGroupId ? ' active' : '');
      pill.dataset.groupid = grp.id;
      pill.innerHTML = `
        <span>${grp.name}</span>
        <span class="group-pill-meta">${grp.targetW}×${grp.targetH} • ${getGroupModeSummaryText(grp)}</span>
        <span class="group-pill-badge">${count}</span>
      `;
      pill.addEventListener('click', () => {
        setActiveGroup(grp.id);
        const sec = document.getElementById(`section_${grp.id}`);
        if (sec && !state.filterActiveGroupOnly) {
          sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
      dom.groupsPillsList.appendChild(pill);

      // 3. Group Section Box
      const section = document.createElement('section');
      section.className = 'group-section' + (grp.id === state.activeGroupId ? ' active-group' : '');
      section.id = `section_${grp.id}`;
      section.dataset.groupid = grp.id;
      if (state.filterActiveGroupOnly && grp.id !== state.activeGroupId) {
        section.classList.add('hidden');
      }

      const header = document.createElement('div');
      header.className = 'group-section-header';
      header.title = 'Haz clic para editar este grupo en el panel lateral';
      header.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        setActiveGroup(grp.id);
      });

      const headerLeft = document.createElement('div');
      headerLeft.className = 'group-header-left';

      const title = document.createElement('h3');
      title.className = 'group-title';
      title.textContent = `${grp.name} (${count})`;

      const editBadge = document.createElement('span');
      editBadge.className = grp.id === state.activeGroupId ? 'group-editing-indicator' : 'group-inactive-indicator';
      editBadge.dataset.role = 'active-indicator';
      editBadge.textContent = grp.id === state.activeGroupId ? '🎯 Editando en panel lateral' : 'Clic para editar este grupo';

      const summaryPill = document.createElement('span');
      summaryPill.className = 'group-summary-pill';
      summaryPill.dataset.role = 'group-summary';
      summaryPill.textContent = `Destino: ${grp.targetW} × ${grp.targetH} px • ${getGroupModeSummaryText(grp)}`;

      headerLeft.appendChild(title);
      headerLeft.appendChild(editBadge);
      headerLeft.appendChild(summaryPill);

      const headerActions = document.createElement('div');
      headerActions.className = 'group-header-actions';

      const renameBtn = document.createElement('button');
      renameBtn.type = 'button';
      renameBtn.className = 'btn-mini';
      renameBtn.title = 'Cambiar nombre del grupo';
      renameBtn.textContent = '✎ Renombrar';
      renameBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextName = window.prompt('Nombre para este grupo:', grp.name);
        if (nextName && nextName.trim()) {
          grp.name = nextName.trim();
          rebuildGroupsDOM();
          scheduleRenderAll();
        }
      });

      const zipGroupBtn = document.createElement('button');
      zipGroupBtn.type = 'button';
      zipGroupBtn.className = 'btn-mini';
      zipGroupBtn.disabled = count === 0;
      zipGroupBtn.textContent = `⬇ ZIP Grupo (${count})`;
      zipGroupBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setActiveGroup(grp.id);
        downloadGroupOrAllZip(grp.id);
      });

      headerActions.appendChild(renameBtn);
      headerActions.appendChild(zipGroupBtn);

      if (count === 0 && state.groups.length > 1) {
        const delGrpBtn = document.createElement('button');
        delGrpBtn.type = 'button';
        delGrpBtn.className = 'btn-mini';
        delGrpBtn.textContent = '✕ Quitar grupo vacío';
        delGrpBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.groups = state.groups.filter((g) => g.id !== grp.id);
          if (state.activeGroupId === grp.id) state.activeGroupId = state.groups[0].id;
          syncSidebarFromActiveGroup();
          rebuildGroupsDOM();
          scheduleRenderAll();
        });
        headerActions.appendChild(delGrpBtn);
      }

      header.appendChild(headerLeft);
      header.appendChild(headerActions);

      const grid = document.createElement('div');
      grid.className = 'preview-grid';
      grid.dataset.role = 'group-grid';
      if ((grp.targetW / grp.targetH) >= 3.2) {
        grid.classList.add('wide-cards');
      }

      for (const item of groupItems) {
        const cardEl = createCardElement(item);
        grid.appendChild(cardEl);
      }

      section.appendChild(header);
      section.appendChild(grid);
      dom.groupsContainer.appendChild(section);
    }
  }

  function updateGroupsActiveVisualState() {
    const activeGrp = getActiveGroup();
    const activeItems = getItemsInGroup(activeGrp.id);
    dom.sidebarGroupCount.textContent = `${activeItems.length} ${activeItems.length === 1 ? 'img' : 'imgs'}`;

    // Update dropdown text & selection
    Array.from(dom.sidebarGroupSelect.options).forEach((opt) => {
      const g = state.groups.find((x) => x.id === opt.value);
      if (g) {
        const c = getItemsInGroup(g.id).length;
        opt.textContent = g.isPlaceholder
          ? `${g.name} (${g.targetW}×${g.targetH})`
          : `${g.name} (${c}) → ${g.targetW}×${g.targetH}`;
        opt.selected = g.id === state.activeGroupId;
      }
    });

    // Update pills
    dom.groupsPillsList.querySelectorAll('.group-nav-pill').forEach((pill) => {
      const g = state.groups.find((x) => x.id === pill.dataset.groupid);
      const isAct = pill.dataset.groupid === state.activeGroupId;
      pill.classList.toggle('active', isAct);
      if (g) {
        const metaEl = pill.querySelector('.group-pill-meta');
        if (metaEl) metaEl.textContent = `${g.targetW}×${g.targetH} • ${getGroupModeSummaryText(g)}`;
      }
    });

    // Update sections
    dom.groupsContainer.querySelectorAll('.group-section').forEach((sec) => {
      const gid = sec.dataset.groupid;
      const g = state.groups.find((x) => x.id === gid);
      const isAct = gid === state.activeGroupId;
      sec.classList.toggle('active-group', isAct);
      sec.classList.toggle('hidden', state.filterActiveGroupOnly && !isAct);

      const ind = sec.querySelector('[data-role="active-indicator"]');
      if (ind) {
        ind.className = isAct ? 'group-editing-indicator' : 'group-inactive-indicator';
        ind.textContent = isAct ? '🎯 Editando en panel lateral' : 'Clic para editar este grupo';
      }

      if (g) {
        const sum = sec.querySelector('[data-role="group-summary"]');
        if (sum) {
          sum.textContent = `Destino: ${g.targetW} × ${g.targetH} px • ${getGroupModeSummaryText(g)}`;
        }
        const grid = sec.querySelector('[data-role="group-grid"]');
        if (grid) {
          grid.classList.toggle('wide-cards', (g.targetW / g.targetH) >= 3.2);
        }
      }
    });
  }

  function scheduleRenderAll() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      renderAllCardsNow();
    });
  }

  function renderAllCardsNow() {
    updateUIControlsVisibility();
    updateGroupsActiveVisualState();

    for (const item of state.items) {
      if (!item.els) continue;
      const grp = getGroupForItem(item);
      const { w: pw, h: ph, ratio } = getPreviewDimensions(grp.targetW, grp.targetH);
      const aspectTxt = formatAspectRatio(grp.targetW, grp.targetH);

      const useRemoteDirectPreview = Boolean(item.isRemoteMedia && !item.bitmapLoaded);
      if (item.els.remoteImg) {
        item.els.remoteImg.classList.toggle('hidden', !useRemoteDirectPreview);
      }
      item.els.canvas.classList.toggle('hidden', useRemoteDirectPreview);

      if (!useRemoteDirectPreview) {
        renderItemToCanvas(item.els.canvas, item, pw, ph, null, null, ratio);
      }
      const customActive = hasCustomChanges(item);
      item.els.card.classList.toggle('has-override', customActive);
      item.els.dimBadge.textContent = `${grp.targetW}×${grp.targetH} (${aspectTxt})`;
      item.els.modeBadge.textContent = useRemoteDirectPreview
        ? '☁️ Media Library'
        : (getItemModeShortLabel(item) + (customActive ? ' ✦' : ''));
      item.els.modeBadge.classList.toggle('accent-pill', customActive || useRemoteDirectPreview);
      item.els.resetBtn.classList.toggle('hidden', !customActive);

      const effMode = resolveItemSettings(item).fitMode;
      item.els.stage.classList.toggle('pannable', !useRemoteDirectPreview && (effMode === 'crop' || effMode === 'contain'));
    }

    scheduleFileSizeEstimates();
  }

  function scheduleFileSizeEstimates() {
    clearTimeout(sizeEstimateTimer);
    if (!state.items.length) return;
    sizeEstimateTimer = setTimeout(async () => {
      const { ext } = getExportMimeAndExt();
      for (const item of state.items.slice(0, 24)) {
        if (!item.els) continue;
        if (item.isRemoteMedia && !item.bitmapLoaded) {
          item.els.origInfo.textContent = `${item.origW}×${item.origH} • ☁️ Listo en Media Library`;
          continue;
        }
        try {
          const grp = getGroupForItem(item);
          const blob = await exportItemBlob(item, grp.targetW, grp.targetH);
          if (item.els) {
            item.els.origInfo.textContent = `${item.origW}×${item.origH} → ~${formatBytes(blob.size)} (${ext.toUpperCase()})`;
          }
        } catch (_) {}
      }
    }, 340);
  }

  function updateUIControlsVisibility() {
    const grp = getActiveGroup();
    dom.activeDimReadout.textContent = `${grp.targetW} × ${grp.targetH} px`;
    dom.customSizePanel.classList.toggle('hidden', grp.presetKey !== 'custom');

    const showBgSection = grp.fitMode === 'contain' || (grp.fitMode === 'stretch' && grp.fgScale < 100);
    dom.bgFillSection.classList.toggle('hidden', !showBgSection);
    dom.customColorPanel.classList.toggle('hidden', grp.bgFill !== 'custom');
    dom.blurControlsPanel.classList.toggle('hidden', grp.bgFill !== 'blur');
    dom.customColorSwatch.style.background = grp.customColor;

    if (grp.fitMode === 'crop') {
      dom.fgScaleLabel.textContent = 'Zoom de Encuadre';
      dom.scaleControlHint.textContent = 'En modo Crop puedes arrastrar directamente sobre cada imagen para encuadrar.';
      if (grp.fgScale < 100) {
        grp.fgScale = 100;
        dom.fgScaleSlider.value = '100';
        dom.fgScaleVal.textContent = '100%';
      }
    } else if (grp.fitMode === 'stretch') {
      dom.fgScaleLabel.textContent = 'Escala de Estiramiento';
      dom.scaleControlHint.textContent = 'Al 100% estira o ensancha todas las imágenes del grupo al tamaño exacto.';
    } else {
      dom.fgScaleLabel.textContent = 'Escala de Imagen';
      dom.scaleControlHint.textContent = 'Reduce a 85%–95% si necesitas aire extra para logos o bordes.';
    }

    dom.qualitySliderWrap.classList.toggle('hidden', state.exportFormat === 'png');

    const count = state.items.length;
    dom.imageCountBadge.textContent = String(count);

    dom.dropzone.classList.toggle('compact', count > 0);
    dom.clearAllBtn.classList.toggle('hidden', count === 0);
    dom.downloadZipBtn.disabled = count === 0;
    dom.openMultiPresetModalBtn.disabled = count === 0;
    dom.downloadZipBtnText.textContent = count > 0
      ? `Descargar Todo (${count} imgs .ZIP)`
      : 'Descargar Todo (.ZIP)';
  }

  function createCardElement(item) {
    const card = document.createElement('article');
    card.className = 'preview-card';
    card.dataset.id = String(item.id);

    const stage = document.createElement('div');
    stage.className = 'card-stage';
    stage.title = 'Haz clic para seleccionar este grupo o arrastra para ajustar posición X/Y';

    const canvas = document.createElement('canvas');
    canvas.className = 'card-canvas';

    let remoteImg = null;
    if (item.isRemoteMedia) {
      remoteImg = document.createElement('img');
      remoteImg.className = 'card-canvas';
      remoteImg.style.objectFit = 'contain';
      remoteImg.src = item.thumbUrl || item.existingCdnUrl || item.objectUrl;
      remoteImg.alt = item.name;
      remoteImg.addEventListener('load', () => {
        if (remoteImg.naturalWidth > 0 && remoteImg.naturalHeight > 0 && (!item.origW || !item.origH)) {
          item.origW = remoteImg.naturalWidth;
          item.origH = remoteImg.naturalHeight;
          if (item.els && item.els.origInfo) {
            item.els.origInfo.textContent = `${item.origW}×${item.origH} • ☁️ Listo en Media Library`;
          }
        }
      });
    }

    const origOverlay = document.createElement('div');
    origOverlay.className = 'card-original-overlay';
    const origImgTag = document.createElement('img');
    origImgTag.src = item.objectUrl;
    origImgTag.alt = 'Original sin procesar';
    origOverlay.appendChild(origImgTag);

    const badgesTop = document.createElement('div');
    badgesTop.className = 'stage-badges-top';

    const leftBadges = document.createElement('div');
    leftBadges.style.display = 'flex';
    leftBadges.style.gap = '6px';

    const dimBadge = document.createElement('span');
    dimBadge.className = 'dim-badge';

    const modeBadge = document.createElement('span');
    modeBadge.className = 'dim-badge';

    leftBadges.appendChild(dimBadge);
    leftBadges.appendChild(modeBadge);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'stage-delete-btn';
    deleteBtn.title = 'Quitar imagen';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeItem(item.id);
    });

    badgesTop.appendChild(leftBadges);
    badgesTop.appendChild(deleteBtn);

    stage.appendChild(canvas);
    if (remoteImg) stage.appendChild(remoteImg);
    stage.appendChild(origOverlay);
    stage.appendChild(badgesTop);

    attachStagePanGesture(stage, item);

    const body = document.createElement('div');
    body.className = 'card-body';

    const metaRow = document.createElement('div');
    metaRow.className = 'card-meta-row';

    const title = document.createElement('h4');
    title.className = 'card-filename';
    title.title = item.name;
    title.textContent = item.name;

    const origInfo = document.createElement('span');
    origInfo.className = 'card-orig-info';
    origInfo.textContent = item.isRemoteMedia
      ? `${item.origW}×${item.origH} • ☁️ Media Library`
      : `${item.origW}×${item.origH} (${formatBytes(item.origSize)})`;

    metaRow.appendChild(title);
    metaRow.appendChild(origInfo);

    // Group Mover Dropdown Row
    const moverRow = document.createElement('div');
    moverRow.className = 'card-group-mover-row';
    const moverLabel = document.createElement('span');
    moverLabel.textContent = 'Grupo:';
    const groupSelect = document.createElement('select');
    groupSelect.className = 'card-group-select';
    for (const g of state.groups) {
      const op = document.createElement('option');
      op.value = g.id;
      op.textContent = `${g.name} (${g.targetW}×${g.targetH})`;
      if (g.id === item.groupId) op.selected = true;
      groupSelect.appendChild(op);
    }
    const newGrpOpt = document.createElement('option');
    newGrpOpt.value = '__new__';
    newGrpOpt.textContent = '+ Mover a nuevo grupo...';
    groupSelect.appendChild(newGrpOpt);

    groupSelect.addEventListener('change', () => {
      if (groupSelect.value === '__new__') {
        const created = createManualGroup();
        item.groupId = created.id;
        state.activeGroupId = created.id;
      } else {
        item.groupId = groupSelect.value;
        state.activeGroupId = item.groupId;
      }
      pruneEmptyAutoGroups();
      syncSidebarFromActiveGroup();
      rebuildGroupsDOM();
      scheduleRenderAll();
      showToast('Imagen movida de grupo');
    });

    moverRow.appendChild(moverLabel);
    moverRow.appendChild(groupSelect);

    const actionsRow = document.createElement('div');
    actionsRow.className = 'card-actions-row';

    const cropBtn = document.createElement('button');
    cropBtn.type = 'button';
    cropBtn.className = 'card-btn';
    cropBtn.innerHTML = '✂️ Crop / Ajustar';
    cropBtn.addEventListener('click', async () => {
      setActiveGroup(item.groupId);
      if (item.isRemoteMedia && !item.bitmapLoaded) {
        cropBtn.disabled = true;
        const prevTxt = cropBtn.innerHTML;
        cropBtn.textContent = 'Cargando...';
        try {
          await ensureItemBitmapLoaded(item);
        } catch (err) {
          showToast('No se pudo cargar el bitmap remoto para recortar: ' + err.message);
          cropBtn.disabled = false;
          cropBtn.innerHTML = prevTxt;
          return;
        }
        cropBtn.disabled = false;
        cropBtn.innerHTML = prevTxt;
      }
      openEditorModal(item.id);
    });

    const compareBtn = document.createElement('button');
    compareBtn.type = 'button';
    compareBtn.className = 'card-btn card-btn-icon';
    compareBtn.title = 'Mantén presionado para ver la imagen original intacta';
    compareBtn.textContent = '👁';
    const showOrig = () => origOverlay.classList.add('visible');
    const hideOrig = () => origOverlay.classList.remove('visible');
    compareBtn.addEventListener('mousedown', showOrig);
    compareBtn.addEventListener('mouseup', hideOrig);
    compareBtn.addEventListener('mouseleave', hideOrig);
    compareBtn.addEventListener('touchstart', (e) => { e.preventDefault(); showOrig(); }, { passive: false });
    compareBtn.addEventListener('touchend', hideOrig);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'card-btn card-btn-icon hidden';
    resetBtn.title = 'Restaurar recorte y ajustes individuales a los valores de su grupo';
    resetBtn.textContent = '↺';
    resetBtn.addEventListener('click', () => {
      item.crop = { x: 0, y: 0, w: 1, h: 1 };
      const grp = getGroupForItem(item);
      item.overrides = { fitMode: 'group', bgFill: 'group', customColor: grp.customColor, scale: null, offsetX: null, offsetY: null };
      scheduleRenderAll();
      showToast('Imagen restaurada a los ajustes de su grupo');
    });

    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'card-btn card-btn-primary';
    downloadBtn.innerHTML = '⬇ Descargar';
    downloadBtn.addEventListener('click', () => downloadSingleItem(item, downloadBtn));

    actionsRow.appendChild(cropBtn);
    actionsRow.appendChild(compareBtn);
    actionsRow.appendChild(resetBtn);
    actionsRow.appendChild(downloadBtn);

    body.appendChild(metaRow);
    body.appendChild(moverRow);
    body.appendChild(actionsRow);

    card.appendChild(stage);
    card.appendChild(body);

    item.els = { card, stage, canvas, remoteImg, dimBadge, modeBadge, origInfo, resetBtn };
    return card;
  }

  function createManualGroup() {
    const base = getActiveGroup();
    const num = state.customGroupCounter++;
    const newGrp = createGroupConfig({
      id: `grp_manual_${Date.now()}_${num}`,
      autoKey: null,
      name: `Grupo Personalizado ${num}`,
      presetKey: base.presetKey,
      targetW: base.targetW,
      targetH: base.targetH,
      customW: base.customW,
      customH: base.customH,
      fitMode: base.fitMode,
      bgFill: base.bgFill,
      customColor: base.customColor,
      blurRadius: base.blurRadius,
      blurBrightness: base.blurBrightness,
      blurVignette: base.blurVignette
    });
    if (state.groups.length === 1 && state.groups[0].isPlaceholder && state.items.length === 0) {
      state.groups = [newGrp];
    } else {
      state.groups.push(newGrp);
    }
    return newGrp;
  }

  function attachStagePanGesture(stageEl, item) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let initOffX = 0;
    let initOffY = 0;

    const onPointerDown = (e) => {
      if (e.target.closest('button')) return;
      if (item.isRemoteMedia && !item.bitmapLoaded) return;
      setActiveGroup(item.groupId);
      const cfg = resolveItemSettings(item);
      if (cfg.fitMode !== 'crop' && cfg.fitMode !== 'contain') return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      initOffX = cfg.offsetX;
      initOffY = cfg.offsetY;
      stageEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;
      if (!moved) return;
      const rect = stageEl.getBoundingClientRect();
      const dxPct = ((e.clientX - startX) / Math.max(80, rect.width * 0.45)) * 100;
      const dyPct = ((e.clientY - startY) / Math.max(80, rect.height * 0.45)) * 100;
      item.overrides.offsetX = Math.round(clamp(initOffX + dxPct, -100, 100));
      item.overrides.offsetY = Math.round(clamp(initOffY + dyPct, -100, 100));
      scheduleRenderAll();
    };

    const onPointerUp = (e) => {
      if (!dragging) return;
      dragging = false;
      try { stageEl.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointermove', onPointerMove);
    stageEl.addEventListener('pointerup', onPointerUp);
    stageEl.addEventListener('pointercancel', onPointerUp);
  }

  // =========================================================================
  // FILE UPLOAD & AUTO-GROUPING LIFECYCLE
  // =========================================================================
  async function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) =>
      /^image\/(png|jpeg|jpg|webp)$/i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)
    );

    if (!files.length) {
      showToast('Selecciona archivos de imagen válidos (PNG, JPG o WEBP).');
      return;
    }

    // Snapshot initial placeholder settings in case user configured mode before dropping single-group batch
    const preUploadTemplate = (state.items.length === 0 && state.groups[0]) ? { ...state.groups[0] } : null;
    const touchedGroups = new Set();
    const detectedAlerts = [];
    const ignoredNames = [];
    let added = 0;

    for (const file of files) {
      const preCls = classifyCreativeAsset(file.name, 0, 0, { strictMediaLibrary: false });
      if (preCls.category === 'ignore') {
        ignoredNames.push(file.name);
        continue;
      }

      try {
        const objectUrl = URL.createObjectURL(file);
        const img = await loadImageFromUrl(objectUrl);
        const fullCls = classifyCreativeAsset(file.name, img.naturalWidth, img.naturalHeight, { strictMediaLibrary: false });

        if (fullCls.category === 'ignore') {
          URL.revokeObjectURL(objectUrl);
          ignoredNames.push(file.name);
          continue;
        }

        if (fullCls.category === 'alert_banner') {
          detectedAlerts.push({
            file,
            name: file.name,
            baseName: stripExtension(file.name),
            origW: img.naturalWidth,
            origH: img.naturalHeight,
            objectUrl,
            alertRole: fullCls.alertRole,
            cdnUrl: ''
          });
          continue;
        }

        const grp = assignGroupForImage(img.naturalWidth, img.naturalHeight, preUploadTemplate);
        touchedGroups.add(grp.id);

        const item = {
          id: state.nextId++,
          groupId: grp.id,
          file,
          isRemoteMedia: false,
          bitmapLoaded: true,
          name: file.name || `imagen_${state.nextId}.png`,
          baseName: stripExtension(file.name || `imagen_${state.nextId}`),
          origSize: file.size,
          origW: img.naturalWidth,
          origH: img.naturalHeight,
          objectUrl,
          img,
          edgeColor: sampleDominantEdgeColor(img),
          crop: { x: 0, y: 0, w: 1, h: 1 },
          overrides: {
            fitMode: 'group',
            bgFill: 'group',
            customColor: grp.customColor,
            scale: null,
            offsetX: null,
            offsetY: null
          },
          els: null
        };
        state.items.push(item);
        added++;
      } catch (err) {
        console.error('Error cargando imagen:', file.name, err);
      }
    }

    if (detectedAlerts.length || ignoredNames.length) {
      notifyExtraAssetsListeners({ alertBanners: detectedAlerts, ignoredNames });
    }

    if (added > 0) {
      if (!state.groups.some((g) => g.id === state.activeGroupId)) {
        state.activeGroupId = state.groups[0].id;
      }
      syncSidebarFromActiveGroup();
      rebuildGroupsDOM();
      scheduleRenderAll();

      const extraNotes = [];
      if (detectedAlerts.length) extraNotes.push(`${detectedAlerts.length} Alert Banner`);
      if (ignoredNames.length) extraNotes.push(`${ignoredNames.length} PMAX/Display ignorados`);
      const suffix = extraNotes.length ? ` (${extraNotes.join(' • ')})` : '';

      const numGroups = touchedGroups.size;
      if (numGroups > 1) {
        showToast(`${added} creativos separados en ${numGroups} grupos${suffix}`);
      } else {
        showToast((added === 1 ? '1 creativo cargado' : `${added} creativos cargados`) + suffix);
      }
    } else if (detectedAlerts.length) {
      showToast(`🟢 ${detectedAlerts.length} Alert Banner(s) detectado(s) → listos en Campaigns DDC`);
    } else if (ignoredNames.length) {
      showToast(`Se ignoraron ${ignoredNames.length} archivos PMAX / Display Ads no usados en Specials.`);
    }
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo decodificar la imagen'));
      img.src = url;
    });
  }

  function removeItem(id) {
    const idx = state.items.findIndex((it) => it.id === id);
    if (idx === -1) return;
    const [removed] = state.items.splice(idx, 1);
    if (removed.objectUrl && removed.objectUrl.startsWith('blob:')) {
      URL.revokeObjectURL(removed.objectUrl);
    }
    pruneEmptyAutoGroups();
    syncSidebarFromActiveGroup();
    rebuildGroupsDOM();
    scheduleRenderAll();
  }

  function clearAllItems() {
    for (const item of state.items) {
      if (item.objectUrl && item.objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.objectUrl);
      }
    }
    state.items = [];
    pruneEmptyAutoGroups();
    syncSidebarFromActiveGroup();
    rebuildGroupsDOM();
    scheduleRenderAll();
  }

  // =========================================================================
  // FLAT DOWNLOADS (INDIVIDUAL, GROUP ZIP, ALL ZIP, & SELECTABLE MULTI-RATIO ZIP)
  // =========================================================================
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  async function downloadSingleItem(item, btnEl) {
    const origLabel = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Exportando...';
    }
    try {
      const grp = getGroupForItem(item);
      const blob = await exportItemBlob(item, grp.targetW, grp.targetH);
      const { ext } = getExportMimeAndExt();
      const outName = `${item.baseName}_${grp.targetW}x${grp.targetH}.${ext}`;
      triggerBlobDownload(blob, outName);
    } catch (err) {
      console.error(err);
      showToast('Error al exportar la imagen.');
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origLabel;
      }
    }
  }

  function buildUniqueFilename(usedSet, baseName, w, h, ext) {
    let candidate = `${baseName}_${w}x${h}.${ext}`;
    let counter = 2;
    while (usedSet.has(candidate.toLowerCase())) {
      candidate = `${baseName}_${counter}_${w}x${h}.${ext}`;
      counter++;
    }
    usedSet.add(candidate.toLowerCase());
    return candidate;
  }

  /**
   * Downloads either ALL items across ALL groups (each rendered with its own group's dimensions & mode)
   * or a single group's items — 100% flat in the root of the ZIP (no subfolders!).
   */
  async function downloadGroupOrAllZip(onlyGroupId) {
    const targetItems = onlyGroupId
      ? state.items.filter((it) => it.groupId === onlyGroupId)
      : state.items.slice();

    if (!targetItems.length || typeof JSZip === 'undefined') return;

    const zip = new JSZip();
    const { ext } = getExportMimeAndExt();
    const usedNames = new Set();

    dom.downloadZipBtn.disabled = true;
    dom.openMultiPresetModalBtn.disabled = true;
    dom.zipProgressBanner.classList.remove('hidden');

    try {
      const total = targetItems.length;
      for (let i = 0; i < total; i++) {
        const item = targetItems[i];
        const grp = getGroupForItem(item);
        const pct = Math.round(((i + 1) / total) * 85);
        dom.zipProgressText.textContent = `Procesando ${i + 1}/${total}: ${item.name} (${grp.targetW}×${grp.targetH})`;
        dom.zipProgressPercent.textContent = `${pct}%`;
        dom.zipProgressFill.style.width = `${pct}%`;

        await new Promise((r) => setTimeout(r, 8));
        const blob = await exportItemBlob(item, grp.targetW, grp.targetH);
        const filename = buildUniqueFilename(usedNames, item.baseName, grp.targetW, grp.targetH, ext);
        zip.file(filename, blob);
      }

      dom.zipProgressText.textContent = 'Comprimiendo archivo ZIP...';
      const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
        const pct = 85 + Math.round(meta.percent * 0.15);
        dom.zipProgressPercent.textContent = `${pct}%`;
        dom.zipProgressFill.style.width = `${pct}%`;
      });

      let zipName = 'specials_export.zip';
      if (onlyGroupId) {
        const grp = state.groups.find((g) => g.id === onlyGroupId);
        const slug = grp ? grp.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') : 'grupo';
        zipName = `specials_${slug}.zip`;
      }
      triggerBlobDownload(zipBlob, zipName);
      showToast(`ZIP descargado (${total} ${total === 1 ? 'imagen' : 'imágenes'})`);
    } catch (err) {
      console.error(err);
      showToast('Error al generar el archivo ZIP.');
    } finally {
      dom.zipProgressBanner.classList.add('hidden');
      dom.zipProgressFill.style.width = '0%';
      dom.downloadZipBtn.disabled = state.items.length === 0;
      dom.openMultiPresetModalBtn.disabled = state.items.length === 0;
    }
  }

  /**
   * Selectable Multi-Aspect-Ratio Export:
   * User picks ONLY the presets they want (e.g. Coupons + Slides).
   * Everything is exported flat into a single ZIP without subfolders.
   */
  function openMultiExportModal() {
    if (!state.items.length) return;
    const grp = getActiveGroup();
    const cw = grp.customW || 1200;
    const ch = grp.customH || 628;
    dom.multiCheckCustomDim.textContent = `${cw} × ${ch} px`;
    dom.multiExportModal.classList.remove('hidden');
  }

  function closeMultiExportModal() {
    dom.multiExportModal.classList.add('hidden');
  }

  async function executeSelectableMultiExport() {
    const checkedKeys = Array.from(
      dom.multiPresetChecklist.querySelectorAll('input[type="checkbox"]:checked')
    ).map((cb) => cb.value);

    if (!checkedKeys.length) {
      showToast('Selecciona al menos un Aspect Ratio para exportar.');
      return;
    }

    const scope = dom.multiExportScopeSelect.value;
    const targetItems = scope === 'active'
      ? getItemsInGroup(state.activeGroupId)
      : state.items.slice();

    if (!targetItems.length) {
      showToast('No hay imágenes en el grupo seleccionado.');
      return;
    }

    const activeGrp = getActiveGroup();
    const targetDimsList = checkedKeys.map((key) => {
      if (key === 'custom') {
        return { key, w: activeGrp.customW || 1200, h: activeGrp.customH || 628 };
      }
      return { key, w: PRESETS[key].w, h: PRESETS[key].h };
    });

    closeMultiExportModal();

    const zip = new JSZip();
    const { ext } = getExportMimeAndExt();
    const usedNames = new Set();

    dom.downloadZipBtn.disabled = true;
    dom.openMultiPresetModalBtn.disabled = true;
    dom.zipProgressBanner.classList.remove('hidden');

    try {
      const totalSteps = targetItems.length * targetDimsList.length;
      let doneSteps = 0;

      for (const item of targetItems) {
        for (const dim of targetDimsList) {
          doneSteps++;
          const pct = Math.round((doneSteps / totalSteps) * 85);
          dom.zipProgressText.textContent = `Exportando ${item.name} (${dim.w}×${dim.h}) — ${doneSteps}/${totalSteps}`;
          dom.zipProgressPercent.textContent = `${pct}%`;
          dom.zipProgressFill.style.width = `${pct}%`;

          await new Promise((r) => setTimeout(r, 8));
          const blob = await exportItemBlob(item, dim.w, dim.h);
          const filename = buildUniqueFilename(usedNames, item.baseName, dim.w, dim.h, ext);
          zip.file(filename, blob);
        }
      }

      dom.zipProgressText.textContent = 'Comprimiendo archivo ZIP...';
      const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
        const pct = 85 + Math.round(meta.percent * 0.15);
        dom.zipProgressPercent.textContent = `${pct}%`;
        dom.zipProgressFill.style.width = `${pct}%`;
      });

      triggerBlobDownload(zipBlob, `specials_multi_ratios_${doneSteps}imgs.zip`);
      showToast(`Exportadas ${doneSteps} imágenes en un solo ZIP`);
    } catch (err) {
      console.error(err);
      showToast('Error al exportar múltiples tamaños.');
    } finally {
      dom.zipProgressBanner.classList.add('hidden');
      dom.zipProgressFill.style.width = '0%';
      dom.downloadZipBtn.disabled = state.items.length === 0;
      dom.openMultiPresetModalBtn.disabled = state.items.length === 0;
    }
  }

  // =========================================================================
  // INTERACTIVE CROP & INDIVIDUAL FINE-TUNE MODAL
  // =========================================================================
  function getActiveModalItem() {
    return state.items.find((it) => it.id === modalState.itemId) || null;
  }

  function getLockedAspectRatioInPixels() {
    const item = getActiveModalItem();
    const grp = item ? getGroupForItem(item) : getActiveGroup();
    if (modalState.cropRatioMode === 'free') return null;
    if (modalState.cropRatioMode === 'preset') return grp.targetW / grp.targetH;
    if (modalState.cropRatioMode === '1:1') return 1;
    if (modalState.cropRatioMode === '4:3') return 4 / 3;
    if (modalState.cropRatioMode === '16:9') return 16 / 9;
    return null;
  }

  function openEditorModal(itemId) {
    const item = state.items.find((it) => it.id === itemId);
    if (!item) return;
    const grp = getGroupForItem(item);

    modalState.itemId = item.id;
    modalState.draftCrop = { ...item.crop };
    const normFit = (item.overrides.fitMode === 'global') ? 'group' : (item.overrides.fitMode || 'group');
    const normFill = (item.overrides.bgFill === 'global') ? 'group' : (item.overrides.bgFill || 'group');

    modalState.draftOverrides = {
      fitMode: normFit,
      bgFill: normFill,
      customColor: item.overrides.customColor || grp.customColor,
      scale: item.overrides.scale,
      offsetX: item.overrides.offsetX,
      offsetY: item.overrides.offsetY
    };

    dom.modalFilename.textContent = `${item.name} (${item.origW} × ${item.origH} px original • ${grp.name})`;
    dom.cropLockPresetBtn.textContent = `Aspecto de su Grupo (${grp.targetW}×${grp.targetH})`;

    modalState.cropRatioMode = 'free';
    document.querySelectorAll('.crop-ratio-group .chip-btn').forEach((c) => {
      c.classList.toggle('active', c.dataset.cropratio === 'free');
    });

    dom.modalFitModeSelect.value = modalState.draftOverrides.fitMode;
    dom.modalBgFillSelect.value = modalState.draftOverrides.bgFill;
    dom.modalColorPicker.value = modalState.draftOverrides.customColor;
    dom.modalColorHex.value = modalState.draftOverrides.customColor;
    dom.modalCustomColorWrap.classList.toggle('hidden', modalState.draftOverrides.bgFill !== 'custom');

    const effScale = modalState.draftOverrides.scale !== null ? modalState.draftOverrides.scale : grp.fgScale;
    const effOffX = modalState.draftOverrides.offsetX !== null ? modalState.draftOverrides.offsetX : grp.offsetX;
    const effOffY = modalState.draftOverrides.offsetY !== null ? modalState.draftOverrides.offsetY : grp.offsetY;

    dom.modalScaleSlider.value = String(effScale);
    dom.modalScaleVal.textContent = `${effScale}%`;
    dom.modalOffsetXSlider.value = String(effOffX);
    dom.modalOffsetXVal.textContent = `${effOffX}%`;
    dom.modalOffsetYSlider.value = String(effOffY);
    dom.modalOffsetYVal.textContent = `${effOffY}%`;

    dom.cropSourceImg.onload = () => {
      updateCropBoxVisuals();
      renderModalAdjustPreview();
    };
    dom.cropSourceImg.src = item.objectUrl;

    dom.editorModal.classList.remove('hidden');
    switchModalTab('crop');
    requestAnimationFrame(() => {
      updateCropBoxVisuals();
      renderModalAdjustPreview();
    });
  }

  function closeEditorModal() {
    dom.editorModal.classList.add('hidden');
    modalState.itemId = null;
  }

  function switchModalTab(tabName) {
    modalState.activeTab = tabName;
    dom.modalTabGroup.querySelectorAll('.modal-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    dom.modalTabCrop.classList.toggle('hidden', tabName !== 'crop');
    dom.modalTabAdjust.classList.toggle('hidden', tabName !== 'adjust');
    if (tabName === 'crop') {
      requestAnimationFrame(updateCropBoxVisuals);
    } else {
      requestAnimationFrame(renderModalAdjustPreview);
    }
  }

  function fitCenteredAspectCrop(item, targetAspect) {
    if (!targetAspect) {
      modalState.draftCrop = { x: 0, y: 0, w: 1, h: 1 };
      return;
    }
    const imgAspect = item.origW / item.origH;
    if (imgAspect > targetAspect) {
      const normW = targetAspect / imgAspect;
      modalState.draftCrop = { x: (1 - normW) / 2, y: 0, w: normW, h: 1 };
    } else {
      const normH = imgAspect / targetAspect;
      modalState.draftCrop = { x: 0, y: (1 - normH) / 2, w: 1, h: normH };
    }
  }

  function updateCropBoxVisuals() {
    const item = getActiveModalItem();
    if (!item) return;
    const dispW = dom.cropSourceImg.clientWidth;
    const dispH = dom.cropSourceImg.clientHeight;
    if (!dispW || !dispH) return;

    const c = modalState.draftCrop;
    dom.cropBox.style.left = `${(c.x * dispW).toFixed(1)}px`;
    dom.cropBox.style.top = `${(c.y * dispH).toFixed(1)}px`;
    dom.cropBox.style.width = `${Math.max(16, c.w * dispW).toFixed(1)}px`;
    dom.cropBox.style.height = `${Math.max(16, c.h * dispH).toFixed(1)}px`;

    const pxW = Math.round(c.w * item.origW);
    const pxH = Math.round(c.h * item.origH);
    dom.cropSelectionReadout.textContent = `Recorte: ${pxW} × ${pxH} px`;
  }

  function renderModalAdjustPreview() {
    const item = getActiveModalItem();
    if (!item) return;
    const grp = getGroupForItem(item);
    const { w, h, ratio } = getPreviewDimensions(grp.targetW, grp.targetH);
    renderItemToCanvas(
      dom.modalPreviewCanvas,
      item,
      w,
      h,
      modalState.draftCrop,
      modalState.draftOverrides,
      ratio
    );
  }

  function initCropBoxInteractions() {
    let action = null;
    let startClientX = 0;
    let startClientY = 0;
    let startCrop = null;

    dom.cropBox.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const handle = e.target.dataset.handle;
      action = handle || 'move';
      startClientX = e.clientX;
      startClientY = e.clientY;
      startCrop = { ...modalState.draftCrop };
      dom.cropBox.setPointerCapture(e.pointerId);
    });

    dom.cropBox.addEventListener('pointermove', (e) => {
      if (!action || !startCrop) return;
      const item = getActiveModalItem();
      if (!item) return;
      const dispW = dom.cropSourceImg.clientWidth;
      const dispH = dom.cropSourceImg.clientHeight;
      if (!dispW || !dispH) return;

      const dx = (e.clientX - startClientX) / dispW;
      const dy = (e.clientY - startClientY) / dispH;
      const minFracW = Math.min(0.25, 32 / dispW);
      const minFracH = Math.min(0.25, 32 / dispH);

      if (action === 'move') {
        modalState.draftCrop.x = clamp(startCrop.x + dx, 0, 1 - startCrop.w);
        modalState.draftCrop.y = clamp(startCrop.y + dy, 0, 1 - startCrop.h);
        updateCropBoxVisuals();
        return;
      }

      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.w;
      let bottom = startCrop.y + startCrop.h;

      if (action.includes('w')) left = clamp(startCrop.x + dx, 0, right - minFracW);
      if (action.includes('e')) right = clamp(right + dx, left + minFracW, 1);
      if (action.includes('n')) top = clamp(startCrop.y + dy, 0, bottom - minFracH);
      if (action.includes('s')) bottom = clamp(bottom + dy, top + minFracH, 1);

      let newW = right - left;
      let newH = bottom - top;

      const lockedPixelRatio = getLockedAspectRatioInPixels();
      if (lockedPixelRatio) {
        const normRatio = lockedPixelRatio * (item.origH / item.origW);
        if (action === 'n' || action === 's') {
          newW = newH * normRatio;
          if (left + newW > 1) {
            newW = 1 - left;
            newH = newW / normRatio;
          }
        } else {
          newH = newW / normRatio;
          if (top + newH > 1) {
            newH = 1 - top;
            newW = newH * normRatio;
          }
        }
        if (action.includes('w')) left = clamp(right - newW, 0, 1 - newW);
        if (action.includes('n')) top = clamp(bottom - newH, 0, 1 - newH);
      }

      modalState.draftCrop = {
        x: clamp(left, 0, 1 - newW),
        y: clamp(top, 0, 1 - newH),
        w: clamp(newW, minFracW, 1),
        h: clamp(newH, minFracH, 1)
      };
      updateCropBoxVisuals();
    });

    const endDrag = (e) => {
      if (!action) return;
      action = null;
      try { dom.cropBox.releasePointerCapture(e.pointerId); } catch (_) {}
      renderModalAdjustPreview();
    };

    dom.cropBox.addEventListener('pointerup', endDrag);
    dom.cropBox.addEventListener('pointercancel', endDrag);

    let adjDrag = false;
    let adjStartX = 0;
    let adjStartY = 0;
    let adjInitX = 0;
    let adjInitY = 0;

    dom.adjustCanvasStage.addEventListener('pointerdown', (e) => {
      const item = getActiveModalItem();
      const grp = item ? getGroupForItem(item) : getActiveGroup();
      adjDrag = true;
      adjStartX = e.clientX;
      adjStartY = e.clientY;
      adjInitX = modalState.draftOverrides.offsetX !== null ? modalState.draftOverrides.offsetX : grp.offsetX;
      adjInitY = modalState.draftOverrides.offsetY !== null ? modalState.draftOverrides.offsetY : grp.offsetY;
      dom.adjustCanvasStage.setPointerCapture(e.pointerId);
    });

    dom.adjustCanvasStage.addEventListener('pointermove', (e) => {
      if (!adjDrag) return;
      const rect = dom.adjustCanvasStage.getBoundingClientRect();
      const dxPct = ((e.clientX - adjStartX) / Math.max(90, rect.width * 0.4)) * 100;
      const dyPct = ((e.clientY - adjStartY) / Math.max(90, rect.height * 0.4)) * 100;
      const nx = Math.round(clamp(adjInitX + dxPct, -100, 100));
      const ny = Math.round(clamp(adjInitY + dyPct, -100, 100));
      modalState.draftOverrides.offsetX = nx;
      modalState.draftOverrides.offsetY = ny;
      dom.modalOffsetXSlider.value = String(nx);
      dom.modalOffsetXVal.textContent = `${nx}%`;
      dom.modalOffsetYSlider.value = String(ny);
      dom.modalOffsetYVal.textContent = `${ny}%`;
      renderModalAdjustPreview();
    });

    const endAdjDrag = (e) => {
      if (!adjDrag) return;
      adjDrag = false;
      try { dom.adjustCanvasStage.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    dom.adjustCanvasStage.addEventListener('pointerup', endAdjDrag);
    dom.adjustCanvasStage.addEventListener('pointercancel', endAdjDrag);
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  function bindEvents() {
    dom.themeToggleBtn.addEventListener('click', () => {
      const html = document.documentElement;
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      dom.themeIconSun.classList.toggle('hidden', next === 'light');
      dom.themeIconMoon.classList.toggle('hidden', next === 'dark');
    });

    dom.mobileMenuBtn.addEventListener('click', () => {
      dom.sidebar.classList.toggle('open');
    });

    // Active Group Switcher in Sidebar
    dom.sidebarGroupSelect.addEventListener('change', () => {
      setActiveGroup(dom.sidebarGroupSelect.value);
    });

    // Grouping Strategy Switcher in Topbar
    dom.groupingStrategySelect.addEventListener('change', () => {
      state.groupingStrategy = dom.groupingStrategySelect.value;
      if (state.items.length > 0) {
        regroupAllItemsByStrategy();
        showToast('Imágenes reagrupadas automáticamente');
      }
    });

    // Filter Active Group Only Toggle
    dom.filterActiveGroupOnlyToggle.addEventListener('change', () => {
      state.filterActiveGroupOnly = dom.filterActiveGroupOnlyToggle.checked;
      updateGroupsActiveVisualState();
    });

    // Create Manual Custom Group
    dom.newCustomGroupBtn.addEventListener('click', () => {
      const g = createManualGroup();
      state.activeGroupId = g.id;
      syncSidebarFromActiveGroup();
      rebuildGroupsDOM();
      scheduleRenderAll();
      showToast(`Creado "${g.name}". Puedes mover imágenes desde la lista de cada tarjeta.`);
    });

    // Preset cards (applies to Active Group)
    dom.presetGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-card');
      if (!btn) return;
      const grp = getActiveGroup();
      dom.presetGrid.querySelectorAll('.preset-card').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const key = btn.dataset.preset;
      grp.presetKey = key;
      if (key === 'custom') {
        grp.customW = clamp(parseInt(dom.customWidthInput.value, 10) || 1200, 16, 8000);
        grp.customH = clamp(parseInt(dom.customHeightInput.value, 10) || 628, 16, 8000);
        grp.targetW = grp.customW;
        grp.targetH = grp.customH;
      } else {
        grp.targetW = parseInt(btn.dataset.w, 10);
        grp.targetH = parseInt(btn.dataset.h, 10);
      }
      scheduleRenderAll();
    });

    const onCustomDimInput = () => {
      const grp = getActiveGroup();
      if (grp.presetKey !== 'custom') return;
      grp.customW = clamp(parseInt(dom.customWidthInput.value, 10) || 600, 16, 8000);
      grp.customH = clamp(parseInt(dom.customHeightInput.value, 10) || 450, 16, 8000);
      grp.targetW = grp.customW;
      grp.targetH = grp.customH;
      scheduleRenderAll();
    };
    dom.customWidthInput.addEventListener('input', onCustomDimInput);
    dom.customHeightInput.addEventListener('input', onCustomDimInput);

    dom.swapDimensionsBtn.addEventListener('click', () => {
      const tmp = dom.customWidthInput.value;
      dom.customWidthInput.value = dom.customHeightInput.value;
      dom.customHeightInput.value = tmp;
      onCustomDimInput();
    });

    // Fit Mode buttons (applies to Active Group)
    dom.fitModeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.mode-btn');
      if (!btn) return;
      const grp = getActiveGroup();
      dom.fitModeGroup.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      grp.fitMode = btn.dataset.mode;
      scheduleRenderAll();
    });

    // Background Fill chips (applies to Active Group)
    dom.bgFillGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('.fill-chip');
      if (!chip) return;
      const grp = getActiveGroup();
      dom.bgFillGroup.querySelectorAll('.fill-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      grp.bgFill = chip.dataset.fill;
      scheduleRenderAll();
    });

    dom.bgColorPicker.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.customColor = dom.bgColorPicker.value.toUpperCase();
      dom.bgColorHexInput.value = grp.customColor;
      scheduleRenderAll();
    });

    dom.bgColorHexInput.addEventListener('input', () => {
      const grp = getActiveGroup();
      let val = dom.bgColorHexInput.value.trim();
      if (!val.startsWith('#')) val = '#' + val;
      if (isValidHex(val)) {
        grp.customColor = val.toUpperCase();
        dom.bgColorPicker.value = grp.customColor;
        scheduleRenderAll();
      }
    });

    dom.sampleEdgeColorBtn.addEventListener('click', () => {
      const grp = getActiveGroup();
      const groupItems = getItemsInGroup(grp.id);
      const refItem = groupItems[0] || state.items[0];
      if (!refItem) {
        showToast('Sube al menos una imagen para detectar su color de borde.');
        return;
      }
      const detected = refItem.edgeColor || '#1E293B';
      grp.customColor = detected;
      dom.bgColorPicker.value = detected;
      dom.bgColorHexInput.value = detected;
      scheduleRenderAll();
      showToast(`Color detectado en el grupo: ${detected}`);
    });

    // Blur Sliders (applies to Active Group)
    dom.blurRadiusSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.blurRadius = parseInt(dom.blurRadiusSlider.value, 10);
      dom.blurRadiusVal.textContent = `${grp.blurRadius} px`;
      scheduleRenderAll();
    });

    dom.blurBrightnessSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.blurBrightness = parseInt(dom.blurBrightnessSlider.value, 10);
      dom.blurBrightnessVal.textContent = `${grp.blurBrightness}%`;
      scheduleRenderAll();
    });

    dom.blurVignetteSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.blurVignette = parseInt(dom.blurVignetteSlider.value, 10);
      dom.blurVignetteVal.textContent = `${grp.blurVignette}%`;
      scheduleRenderAll();
    });

    // Group Fine-Tune Sliders
    dom.fgScaleSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      let val = parseInt(dom.fgScaleSlider.value, 10);
      if (grp.fitMode === 'crop' && val < 100) {
        val = 100;
        dom.fgScaleSlider.value = '100';
      }
      grp.fgScale = val;
      dom.fgScaleVal.textContent = `${grp.fgScale}%`;
      scheduleRenderAll();
    });

    dom.offsetXSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.offsetX = parseInt(dom.offsetXSlider.value, 10);
      dom.offsetXVal.textContent = `${grp.offsetX}%`;
      scheduleRenderAll();
    });

    dom.offsetYSlider.addEventListener('input', () => {
      const grp = getActiveGroup();
      grp.offsetY = parseInt(dom.offsetYSlider.value, 10);
      dom.offsetYVal.textContent = `${grp.offsetY}%`;
      scheduleRenderAll();
    });

    dom.resetFineTuneBtn.addEventListener('click', () => {
      const grp = getActiveGroup();
      grp.fgScale = 100;
      grp.offsetX = 0;
      grp.offsetY = 0;
      dom.fgScaleSlider.value = '100';
      dom.fgScaleVal.textContent = '100%';
      dom.offsetXSlider.value = '0';
      dom.offsetXVal.textContent = '0%';
      dom.offsetYSlider.value = '0';
      dom.offsetYVal.textContent = '0%';
      scheduleRenderAll();
    });

    // Export Format & Quality
    dom.exportFormatGroup.addEventListener('click', (e) => {
      const pill = e.target.closest('.format-pill');
      if (!pill) return;
      dom.exportFormatGroup.querySelectorAll('.format-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.exportFormat = pill.dataset.format;
      scheduleRenderAll();
    });

    dom.exportQualitySlider.addEventListener('input', () => {
      state.exportQuality = parseInt(dom.exportQualitySlider.value, 10);
      dom.exportQualityVal.textContent = `${state.exportQuality}%`;
      scheduleFileSizeEstimates();
    });

    // Upload triggers
    dom.addMoreBtn.addEventListener('click', () => dom.fileInput.click());
    dom.dropzone.addEventListener('click', () => dom.fileInput.click());
    dom.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.fileInput.click();
      }
    });

    dom.fileInput.addEventListener('change', () => {
      if (dom.fileInput.files && dom.fileInput.files.length) {
        handleFiles(dom.fileInput.files);
        dom.fileInput.value = '';
      }
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      window.addEventListener(evt, (e) => {
        e.preventDefault();
        dom.dropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      window.addEventListener(evt, (e) => {
        e.preventDefault();
        dom.dropzone.classList.remove('drag-over');
      });
    });

    window.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        const allDropped = Array.from(e.dataTransfer.files);
        const excelFiles = allDropped.filter((f) => /\.(xlsx|xlsm|xls)$/i.test(f.name));
        const imgFiles = allDropped.filter((f) =>
          /^image\/(png|jpeg|jpg|webp)$/i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)
        );
        if (imgFiles.length) {
          handleFiles(imgFiles);
        }
        if (excelFiles.length && window.SpecialsDdcAutomation && typeof window.SpecialsDdcAutomation.loadExcelFile === 'function') {
          window.SpecialsDdcAutomation.loadExcelFile(excelFiles[0]);
        } else if (!imgFiles.length && !excelFiles.length) {
          showToast('Suelta imágenes (PNG, JPG, WEBP) o un archivo Excel (.xlsx).');
        }
      }
    });

    window.addEventListener('paste', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      const pastedFiles = [];
      for (const ci of items) {
        if (ci.kind === 'file' && ci.type.startsWith('image/')) {
          const f = ci.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length) handleFiles(pastedFiles);
    });

    dom.clearAllBtn.addEventListener('click', () => {
      clearAllItems();
      showToast('Lista de imágenes limpiada');
    });

    // ZIP Export triggers
    dom.downloadZipBtn.addEventListener('click', () => downloadGroupOrAllZip(null));
    dom.openMultiPresetModalBtn.addEventListener('click', openMultiExportModal);
    dom.closeMultiExportBtn.addEventListener('click', closeMultiExportModal);
    dom.cancelMultiExportBtn.addEventListener('click', closeMultiExportModal);
    dom.confirmMultiExportBtn.addEventListener('click', executeSelectableMultiExport);
    dom.multiExportModal.addEventListener('click', (e) => {
      if (e.target === dom.multiExportModal) closeMultiExportModal();
    });

    dom.toggleAllMultiPresetsBtn.addEventListener('click', () => {
      const boxes = Array.from(dom.multiPresetChecklist.querySelectorAll('input[type="checkbox"]'));
      const allChecked = boxes.every((b) => b.checked);
      boxes.forEach((b) => { b.checked = !allChecked; });
      dom.toggleAllMultiPresetsBtn.textContent = allChecked ? 'Marcar todos' : 'Desmarcar todos';
    });

    // Individual Crop & Fine-Tune Modal Events
    dom.closeModalBtn.addEventListener('click', closeEditorModal);
    dom.cancelModalBtn.addEventListener('click', closeEditorModal);
    dom.editorModal.addEventListener('click', (e) => {
      if (e.target === dom.editorModal) closeEditorModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.editorModal.classList.contains('hidden')) closeEditorModal();
        if (!dom.multiExportModal.classList.contains('hidden')) closeMultiExportModal();
      }
    });

    dom.modalTabGroup.addEventListener('click', (e) => {
      const tab = e.target.closest('.modal-tab');
      if (tab) switchModalTab(tab.dataset.tab);
    });

    document.querySelector('.crop-ratio-group').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip-btn');
      if (!chip) return;
      document.querySelectorAll('.crop-ratio-group .chip-btn').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      modalState.cropRatioMode = chip.dataset.cropratio;

      const item = getActiveModalItem();
      if (item) {
        const locked = getLockedAspectRatioInPixels();
        if (locked) fitCenteredAspectCrop(item, locked);
        updateCropBoxVisuals();
        renderModalAdjustPreview();
      }
    });

    dom.resetCropSelectionBtn.addEventListener('click', () => {
      modalState.draftCrop = { x: 0, y: 0, w: 1, h: 1 };
      document.querySelectorAll('.crop-ratio-group .chip-btn').forEach((c) => {
        c.classList.toggle('active', c.dataset.cropratio === 'free');
      });
      modalState.cropRatioMode = 'free';
      updateCropBoxVisuals();
      renderModalAdjustPreview();
    });

    dom.modalFitModeSelect.addEventListener('change', () => {
      modalState.draftOverrides.fitMode = dom.modalFitModeSelect.value;
      renderModalAdjustPreview();
    });

    dom.modalBgFillSelect.addEventListener('change', () => {
      modalState.draftOverrides.bgFill = dom.modalBgFillSelect.value;
      dom.modalCustomColorWrap.classList.toggle('hidden', modalState.draftOverrides.bgFill !== 'custom');
      renderModalAdjustPreview();
    });

    dom.modalColorPicker.addEventListener('input', () => {
      const hex = dom.modalColorPicker.value.toUpperCase();
      modalState.draftOverrides.customColor = hex;
      dom.modalColorHex.value = hex;
      renderModalAdjustPreview();
    });

    dom.modalColorHex.addEventListener('input', () => {
      let v = dom.modalColorHex.value.trim();
      if (!v.startsWith('#')) v = '#' + v;
      if (isValidHex(v)) {
        modalState.draftOverrides.customColor = v.toUpperCase();
        dom.modalColorPicker.value = v.toUpperCase();
        renderModalAdjustPreview();
      }
    });

    dom.modalScaleSlider.addEventListener('input', () => {
      const val = parseInt(dom.modalScaleSlider.value, 10);
      modalState.draftOverrides.scale = val;
      dom.modalScaleVal.textContent = `${val}%`;
      renderModalAdjustPreview();
    });

    dom.modalOffsetXSlider.addEventListener('input', () => {
      const val = parseInt(dom.modalOffsetXSlider.value, 10);
      modalState.draftOverrides.offsetX = val;
      dom.modalOffsetXVal.textContent = `${val}%`;
      renderModalAdjustPreview();
    });

    dom.modalOffsetYSlider.addEventListener('input', () => {
      const val = parseInt(dom.modalOffsetYSlider.value, 10);
      modalState.draftOverrides.offsetY = val;
      dom.modalOffsetYVal.textContent = `${val}%`;
      renderModalAdjustPreview();
    });

    dom.resetIndividualOverridesBtn.addEventListener('click', () => {
      const item = getActiveModalItem();
      const grp = item ? getGroupForItem(item) : getActiveGroup();
      modalState.draftOverrides = {
        fitMode: 'group',
        bgFill: 'group',
        customColor: grp.customColor,
        scale: null,
        offsetX: null,
        offsetY: null
      };
      dom.modalFitModeSelect.value = 'group';
      dom.modalBgFillSelect.value = 'group';
      dom.modalCustomColorWrap.classList.add('hidden');
      dom.modalScaleSlider.value = String(grp.fgScale);
      dom.modalScaleVal.textContent = `${grp.fgScale}%`;
      dom.modalOffsetXSlider.value = String(grp.offsetX);
      dom.modalOffsetXVal.textContent = `${grp.offsetX}%`;
      dom.modalOffsetYSlider.value = String(grp.offsetY);
      dom.modalOffsetYVal.textContent = `${grp.offsetY}%`;
      renderModalAdjustPreview();
    });

    dom.saveModalBtn.addEventListener('click', () => {
      const item = getActiveModalItem();
      if (!item) return;
      item.crop = { ...modalState.draftCrop };
      item.overrides = { ...modalState.draftOverrides };
      closeEditorModal();
      scheduleRenderAll();
      showToast('Ajustes guardados en esta imagen');
    });

    dom.applyCropToGroupBtn.addEventListener('click', () => {
      const item = getActiveModalItem();
      if (!item) return;
      const siblings = getItemsInGroup(item.groupId);
      for (const it of siblings) {
        it.crop = { ...modalState.draftCrop };
        it.overrides = { ...modalState.draftOverrides };
      }
      closeEditorModal();
      scheduleRenderAll();
      showToast(`Recorte y ajustes aplicados a las ${siblings.length} imágenes de su grupo`);
    });

    window.addEventListener('resize', () => {
      if (!dom.editorModal.classList.contains('hidden') && modalState.activeTab === 'crop') {
        updateCropBoxVisuals();
      }
    });
  }

  const studioChangeListeners = [];
  const extraAssetsListeners = [];
  let remoteBitmapFetcher = null;

  function notifyStudioListeners() {
    for (const fn of studioChangeListeners) {
      try { fn(); } catch (err) { console.error(err); }
    }
  }

  function notifyExtraAssetsListeners(payload) {
    for (const fn of extraAssetsListeners) {
      try { fn(payload); } catch (err) { console.error(err); }
    }
  }

  const origRenderAllCardsNow = renderAllCardsNow;
  renderAllCardsNow = function () {
    origRenderAllCardsNow();
    notifyStudioListeners();
  };

  async function ensureItemBitmapLoaded(item) {
    if (!item || item.bitmapLoaded || item.img) return item;
    const url = item.existingCdnUrl || item.objectUrl;
    if (!url) throw new Error('El asset remoto no tiene URL CDN.');

    let blob = null;
    if (typeof remoteBitmapFetcher === 'function') {
      const res = await remoteBitmapFetcher(url);
      if (res && res.base64) {
        const bin = atob(res.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        blob = new Blob([bytes], { type: res.mimeType || 'image/jpeg' });
      }
    }
    if (!blob) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      blob = await r.blob();
    }

    const blobUrl = URL.createObjectURL(blob);
    const img = await loadImageFromUrl(blobUrl);
    item.objectUrl = blobUrl;
    item.img = img;
    item.origW = img.naturalWidth || item.origW;
    item.origH = img.naturalHeight || item.origH;
    item.origSize = blob.size || item.origSize;
    item.edgeColor = sampleDominantEdgeColor(img);
    item.bitmapLoaded = true;
    return item;
  }

  /**
   * Instantaneously registers already-uploaded Media Library assets without downloading
   * or re-uploading binary files. Runs in <5ms for 50+ assets.
   */
  function registerRemoteMediaItems(remoteAssets, opts = {}) {
    if (opts.replaceExisting) {
      for (const item of state.items) {
        if (item.objectUrl && item.objectUrl.startsWith('blob:')) {
          URL.revokeObjectURL(item.objectUrl);
        }
      }
      state.items = [];
      pruneEmptyAutoGroups();
    }

    const existingUrls = new Set(state.items.map((it) => it.existingCdnUrl).filter(Boolean));
    const preUploadTemplate = (state.items.length === 0 && state.groups[0]) ? { ...state.groups[0] } : null;
    const addedItems = [];

    for (const asset of (remoteAssets || [])) {
      if (!asset || !asset.cdnUrl) continue;
      if (existingUrls.has(asset.cdnUrl)) continue;
      existingUrls.add(asset.cdnUrl);

      const inferred = inferSpecialDimensionsFromName(asset.filename);
      const origW = Number(asset.width) > 0 ? Number(asset.width) : inferred.w;
      const origH = Number(asset.height) > 0 ? Number(asset.height) : inferred.h;
      const grp = assignGroupForImage(origW, origH, preUploadTemplate);

      const item = {
        id: state.nextId++,
        groupId: grp.id,
        file: null,
        isRemoteMedia: true,
        bitmapLoaded: false,
        existingCdnUrl: asset.cdnUrl,
        thumbUrl: asset.thumbUrl || asset.cdnUrl,
        name: asset.filename,
        baseName: stripExtension(asset.filename),
        origSize: Number(asset.fileSize) || 0,
        origW,
        origH,
        objectUrl: asset.cdnUrl,
        img: null,
        edgeColor: '#1E293B',
        crop: { x: 0, y: 0, w: 1, h: 1 },
        overrides: {
          fitMode: 'group',
          bgFill: 'group',
          customColor: grp.customColor,
          scale: null,
          offsetX: null,
          offsetY: null
        },
        els: null
      };
      state.items.push(item);
      addedItems.push(item);
    }

    if (state.items.length && !state.groups.some((g) => g.id === state.activeGroupId)) {
      state.activeGroupId = state.groups[0].id;
    }
    syncSidebarFromActiveGroup();
    rebuildGroupsDOM();
    scheduleRenderAll();
    return addedItems;
  }

  async function importRemoteAsset(file, existingCdnUrl) {
    await handleFiles([file]);
    const newest = state.items[state.items.length - 1];
    if (newest && newest.file === file) {
      newest.existingCdnUrl = existingCdnUrl || null;
      notifyStudioListeners();
    }
    return newest;
  }

  function canReuseExistingCdnUrl(item, targetW, targetH) {
    if (!item || !item.existingCdnUrl) return false;
    if (item.isRemoteMedia) {
      return !hasCustomChanges(item);
    }
    if (item.origW !== targetW || item.origH !== targetH) return false;
    if (hasCustomChanges(item)) return false;
    const grp = getGroupForItem(item);
    return grp.fgScale === 100 && grp.offsetX === 0 && grp.offsetY === 0;
  }

  function getPreviewDataUrl(item, targetW, targetH) {
    if (!item) return '';
    if (item.isRemoteMedia && (!item.bitmapLoaded || !hasCustomChanges(item))) {
      return item.thumbUrl || item.existingCdnUrl || item.objectUrl || '';
    }
    const grp = getGroupForItem(item);
    const w = targetW || grp.targetW;
    const h = targetH || grp.targetH;
    const maxThumb = 360;
    const ratio = Math.min(1, maxThumb / Math.max(w, h));
    const pw = Math.max(16, Math.round(w * ratio));
    const ph = Math.max(16, Math.round(h * ratio));
    const c = document.createElement('canvas');
    renderItemToCanvas(c, item, pw, ph, null, null, ratio);
    return c.toDataURL('image/jpeg', 0.82);
  }

  window.SpecialsStudio = {
    PRESETS,
    classifyCreativeAsset,
    getItems: () => state.items,
    getGroups: () => state.groups,
    getGroupForItem,
    exportItemBlob,
    getExportMimeAndExt,
    getPreviewDataUrl,
    importRemoteAsset,
    registerRemoteMediaItems,
    clearAllItems,
    canReuseExistingCdnUrl,
    setRemoteBitmapFetcher: (fn) => { remoteBitmapFetcher = fn; },
    showToast,
    onChange: (fn) => {
      if (typeof fn === 'function') studioChangeListeners.push(fn);
    },
    onExtraAssets: (fn) => {
      if (typeof fn === 'function') extraAssetsListeners.push(fn);
    }
  };

  // =========================================================================
  // INIT
  // =========================================================================
  initCropBoxInteractions();
  bindEvents();
  syncSidebarFromActiveGroup();
  rebuildGroupsDOM();
})();
