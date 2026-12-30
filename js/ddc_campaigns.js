/**
 * Specials Studio v2.0 — DDC Campaigns Automation, Excel Brief Parser,
 * Two-Stage Fuzzy Image Matcher, Media Library Folder Explorer & API Publisher.
 */
(function () {
  'use strict';

  const DDC_SLOTS = {
    short_vertical: {
      key: 'short_vertical',
      title: 'Short Vertical (Coupon / SL_M)',
      dimLabel: '600×450 (4:3)',
      w: 600,
      h: 450,
      defaultPlacements: {
        desktop_coupon: true,
        mobile_coupon: true,
        mobile_slide: true
      }
    },
    tall_horizontal: {
      key: 'tall_horizontal',
      title: 'Tall Horizontal (Slide SL)',
      dimLabel: '2000×500 (4:1)',
      w: 2000,
      h: 500,
      defaultPlacements: {
        desktop_slide: true
      }
    },
    tall_vertical: {
      key: 'tall_vertical',
      title: 'Tall Vertical (SRP)',
      dimLabel: '600×1067 (9:16)',
      w: 600,
      h: 1067,
      defaultPlacements: {
        desktop_coupon: true,
        desktop_srp: true,
        mobile_coupon: true,
        mobile_srp: true
      }
    },
    short_horizontal: {
      key: 'short_horizontal',
      title: 'Short Horizontal (Banner BN)',
      dimLabel: '2000×200 (10:1)',
      w: 2000,
      h: 200,
      defaultPlacements: {
        desktop_slide: true,
        desktop_srp: true
      }
    }
  };

  // Built-in Automotive Catalog + Domain Rules (augmented live when connected to DDC)
  const BUILTIN_CATALOG = {
    'GMC': ['Sierra 1500', 'Sierra 2500 HD', 'Sierra 3500 HD', 'Canyon', 'Acadia', 'Terrain', 'Yukon', 'Yukon XL', 'HUMMER EV Pickup', 'HUMMER EV SUV', 'Savana Cargo', 'Savana Passenger'],
    'Chevrolet': ['Silverado 1500', 'Silverado 2500 HD', 'Silverado 3500 HD', 'Silverado EV', 'Colorado', 'Equinox', 'Equinox EV', 'Blazer', 'Blazer EV', 'Trailblazer', 'Traverse', 'Tahoe', 'Suburban', 'Trax', 'Malibu', 'Corvette', 'Camaro', 'Express Cargo'],
    'Buick': ['Encore GX', 'Envista', 'Envision', 'Enclave'],
    'Cadillac': ['Escalade', 'Escalade IQ', 'XT4', 'XT5', 'XT6', 'LYRIQ', 'OPTIQ', 'CT4', 'CT5'],
    'Ford': ['F-150', 'F-150 Lightning', 'Super Duty F-250 SRW', 'Super Duty F-350 SRW', 'Ranger', 'Maverick', 'Explorer', 'Escape', 'Edge', 'Expedition', 'Expedition Max', 'Bronco', 'Bronco Sport', 'Mustang', 'Mustang Mach-E', 'Transit Cargo Van'],
    'Lincoln': ['Navigator', 'Aviator', 'Nautilus', 'Corsair'],
    'Jeep': ['Grand Cherokee', 'Grand Cherokee 4xe', 'Grand Cherokee L', 'Wrangler', 'Wrangler 4xe', 'Compass', 'Gladiator', 'Renegade', 'Cherokee', 'Wagoneer', 'Wagoneer S', 'Grand Wagoneer', 'Recon'],
    'Ram': ['1500', '1500 Classic', '2500', '3500', 'ProMaster 1500', 'ProMaster 2500', 'ProMaster 3500', 'ProMaster EV'],
    'Dodge': ['Durango', 'Hornet', 'Charger', 'Challenger'],
    'Chrysler': ['Pacifica', 'Pacifica Hybrid', 'Voyager'],
    'Honda': ['Accord', 'Accord Hybrid', 'Civic', 'Civic Si', 'Civic Type R', 'CR-V', 'CR-V Hybrid', 'HR-V', 'Pilot', 'Passport', 'Odyssey', 'Ridgeline', 'Prologue'],
    'Acura': ['MDX', 'RDX', 'ADX', 'Integra', 'TLX', 'ZDX'],
    'Toyota': ['Camry', 'Corolla', 'Corolla Cross', 'RAV4', 'RAV4 Hybrid', 'RAV4 Prime', 'Highlander', 'Grand Highlander', '4Runner', 'Tacoma', 'Tundra', 'Prius', 'Sienna', 'Sequoia', 'Land Cruiser', 'Crown', 'bZ4X', 'GR86'],
    'Lexus': ['RX', 'NX', 'TX', 'GX', 'LX', 'UX', 'ES', 'IS', 'RZ'],
    'Nissan': ['Altima', 'Sentra', 'Versa', 'Rogue', 'Pathfinder', 'Murano', 'Kicks', 'Armada', 'Frontier', 'ARIYA', 'Z', 'LEAF'],
    'INFINITI': ['QX50', 'QX55', 'QX60', 'QX80'],
    'Hyundai': ['Elantra', 'Elantra Hybrid', 'Sonata', 'Tucson', 'Tucson Hybrid', 'Santa Fe', 'Santa Fe Hybrid', 'Palisade', 'Kona', 'Kona Electric', 'Santa Cruz', 'Venue', 'IONIQ 5', 'IONIQ 6', 'IONIQ 9'],
    'Kia': ['Forte', 'K4', 'K5', 'Sportage', 'Sportage Hybrid', 'Sorento', 'Sorento Hybrid', 'Telluride', 'Seltos', 'Soul', 'Niro', 'Carnival', 'EV6', 'EV9'],
    'Genesis': ['G70', 'G80', 'G90', 'GV60', 'GV70', 'GV80'],
    'Subaru': ['Outback', 'Forester', 'Crosstrek', 'Ascent', 'Impreza', 'Legacy', 'WRX', 'BRZ', 'Solterra'],
    'Mazda': ['CX-30', 'CX-5', 'CX-50', 'CX-70', 'CX-90', 'Mazda3', 'MX-5 Miata'],
    'Volkswagen': ['Jetta', 'Taos', 'Tiguan', 'Atlas', 'Atlas Cross Sport', 'ID.4', 'ID. Buzz', 'Golf GTI', 'Golf R'],
    'Audi': ['Q3', 'Q4 e-tron', 'Q5', 'Q7', 'Q8', 'A3', 'A4', 'A5', 'A6'],
    'BMW': ['X1', 'X3', 'X5', 'X7', '3 Series', '4 Series', '5 Series', 'i4', 'iX'],
    'Mercedes-Benz': ['C-Class', 'E-Class', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'Sprinter'],
    'Volvo': ['XC40', 'XC60', 'XC90', 'EX30', 'EX90', 'S60'],
    'Mitsubishi': ['Outlander', 'Outlander PHEV', 'Outlander Sport', 'Eclipse Cross', 'Mirage']
  };

  const MAKE_ALIASES = {
    'chevy': 'Chevrolet',
    'chevrolet': 'Chevrolet',
    'gmc': 'GMC',
    'vw': 'Volkswagen',
    'volkswagen': 'Volkswagen',
    'merc': 'Mercedes-Benz',
    'mercedes': 'Mercedes-Benz',
    'mercedesbenz': 'Mercedes-Benz',
    'caddy': 'Cadillac',
    'alfa': 'Alfa Romeo',
    'infiniti': 'INFINITI',
    'mini': 'MINI'
  };

  const CTA_STANDARD_MAP = {
    'shop now': 'SHOP_NOW',
    'shop_now': 'SHOP_NOW',
    'view inventory': 'VIEW_INVENTORY',
    'view_inventory': 'VIEW_INVENTORY',
    'view qualifying vehicles': 'VIEW_[NUMBER]_QUALIFYING_VEHICLE(S)',
    'view [number] qualifying vehicle(s)': 'VIEW_[NUMBER]_QUALIFYING_VEHICLE(S)',
    'learn more': 'LEARN_MORE',
    'claim offer': 'CLAIM_OFFER',
    'contact us': 'CONTACT_US',
    'get eprice': 'GET_EPRICE'
  };

  const autoState = {
    activeView: 'images',        // 'images' | 'campaigns'
    bridgeInstalled: false,
    ddcSession: null,            // { connected, tabId, siteId, userId, operator, expiresAt, allTabs }
    folderTree: [],
    selectedFolder: null,        // { id, label, path }
    modalDraftFolder: null,
    ddcMakes: Object.keys(BUILTIN_CATALOG),
    ddcModelsByMake: { ...BUILTIN_CATALOG },
    detectedTaskId: '',          // e.g. "D-191067"
    dealerName: '',
    excelFilename: '',
    campaigns: [],
    nextCampaignId: 1,
    publishing: false,

    // Direct Media Library & Alert Banner state
    assetsSourceLabel: '',
    ignoredAssetNames: [],
    showIgnoredDrawer: false,
    assetsTrayCollapsed: null,   // null = auto (expanded before Excel, compact after Excel)
    alertBanners: [],            // { id, name, baseName, stem, alertRole, origW, origH, cdnUrl, thumbUrl, file, objectUrl }
    alertGroups: [],             // { id, stem, href, desktopId, mobileId }
    alertBriefHints: [],         // { stem, title, href } extracted from Excel Alert Banner rows
    nextAlertId: 1
  };

  const el = {
    appShell: document.getElementById('appShell'),
    workspaceModeTabs: document.getElementById('workspaceModeTabs'),
    imagesTopbarActions: document.getElementById('imagesTopbarActions'),
    campaignsTopbarActions: document.getElementById('campaignsTopbarActions'),
    imagesWorkspaceView: document.getElementById('imagesWorkspaceView'),
    campaignsWorkspaceView: document.getElementById('campaignsWorkspaceView'),
    campaignCountBadge: document.getElementById('campaignCountBadge'),
    goToCampaignsBtn: document.getElementById('goToCampaignsBtn'),
    importFromMediaLibTopBtn: document.getElementById('importFromMediaLibTopBtn'),
    loadMediaFolderTopBtn: document.getElementById('loadMediaFolderTopBtn'),

    excelFileInput: document.getElementById('excelFileInput'),
    uploadExcelBtn: document.getElementById('uploadExcelBtn'),
    buildFromImagesOnlyBtn: document.getElementById('buildFromImagesOnlyBtn'),
    addBlankCampaignBtn: document.getElementById('addBlankCampaignBtn'),
    clearCampaignsBtn: document.getElementById('clearCampaignsBtn'),

    ddcConnDot: document.getElementById('ddcConnDot'),
    ddcConnHeadline: document.getElementById('ddcConnHeadline'),
    ddcOperatorBadge: document.getElementById('ddcOperatorBadge'),
    ddcConnSubtext: document.getElementById('ddcConnSubtext'),
    ddcTabSelect: document.getElementById('ddcTabSelect'),
    ddcSiteIdInput: document.getElementById('ddcSiteIdInput'),
    ddcCheckSessionBtn: document.getElementById('ddcCheckSessionBtn'),
    downloadBridgeExtBtn: document.getElementById('downloadBridgeExtBtn'),

    openFolderExplorerBtn: document.getElementById('openFolderExplorerBtn'),
    reloadSelectedFolderBtn: document.getElementById('reloadSelectedFolderBtn'),
    selectedFolderPathText: document.getElementById('selectedFolderPathText'),
    newSubfolderNameInput: document.getElementById('newSubfolderNameInput'),

    globalStartDateInput: document.getElementById('globalStartDateInput'),
    globalEndDateInput: document.getElementById('globalEndDateInput'),
    applyGlobalEndDateBtn: document.getElementById('applyGlobalEndDateBtn'),
    globalExpChipSelect: document.getElementById('globalExpChipSelect'),
    publishSelectedCampaignsBtn: document.getElementById('publishSelectedCampaignsBtn'),
    publishSelectedCount: document.getElementById('publishSelectedCount'),

    ddcPublishProgressBanner: document.getElementById('ddcPublishProgressBanner'),
    ddcPublishProgressText: document.getElementById('ddcPublishProgressText'),
    ddcPublishProgressPct: document.getElementById('ddcPublishProgressPct'),
    ddcPublishProgressFill: document.getElementById('ddcPublishProgressFill'),

    briefDropZone: document.getElementById('briefDropZone'),
    briefLoadedTitle: document.getElementById('briefLoadedTitle'),
    briefLoadedMeta: document.getElementById('briefLoadedMeta'),
    rematchImagesBtn: document.getElementById('rematchImagesBtn'),

    // Ordered Media Library Preview Tray
    loadedAssetsTraySection: document.getElementById('loadedAssetsTraySection'),
    trayFolderBadge: document.getElementById('trayFolderBadge'),
    trayStatsPills: document.getElementById('trayStatsPills'),
    toggleIgnoredAssetsBtn: document.getElementById('toggleIgnoredAssetsBtn'),
    toggleAssetsTrayBodyBtn: document.getElementById('toggleAssetsTrayBodyBtn'),
    ignoredAssetsDrawer: document.getElementById('ignoredAssetsDrawer'),
    loadedAssetsClustersGrid: document.getElementById('loadedAssetsClustersGrid'),

    campaignsListContainer: document.getElementById('campaignsListContainer'),

    // Green Alert Banner Section (bottom of campaigns)
    alertBannerSection: document.getElementById('alertBannerSection'),
    uploadAlertBannersToMediaBtn: document.getElementById('uploadAlertBannersToMediaBtn'),
    openComposerLinkBtn: document.getElementById('openComposerLinkBtn'),
    composerSiteIdLabel: document.getElementById('composerSiteIdLabel'),
    alertBannerGroupsContainer: document.getElementById('alertBannerGroupsContainer'),

    // Folder Explorer Modal
    folderExplorerModal: document.getElementById('folderExplorerModal'),
    closeFolderExplorerBtn: document.getElementById('closeFolderExplorerBtn'),
    cancelFolderExplorerBtn: document.getElementById('cancelFolderExplorerBtn'),
    folderSearchInput: document.getElementById('folderSearchInput'),
    refreshFoldersTreeBtn: document.getElementById('refreshFoldersTreeBtn'),
    folderTreeContainer: document.getElementById('folderTreeContainer'),
    modalSelectedFolderLabel: document.getElementById('modalSelectedFolderLabel'),
    replaceExistingFolderAssetsCb: document.getElementById('replaceExistingFolderAssetsCb'),
    importAssetsFromSelectedFolderBtn: document.getElementById('importAssetsFromSelectedFolderBtn'),
    confirmFolderSelectionBtn: document.getElementById('confirmFolderSelectionBtn'),

    // Loupe Modal
    imageLoupeModal: document.getElementById('imageLoupeModal'),
    closeLoupeModalBtn: document.getElementById('closeLoupeModalBtn'),
    loupeFullImg: document.getElementById('loupeFullImg')
  };

  function toast(msg) {
    if (window.SpecialsStudio && window.SpecialsStudio.showToast) {
      window.SpecialsStudio.showToast(msg);
    }
  }

  // =========================================================================
  // STRING NORMALIZATION & FUZZY SIMILARITY (Handles typos like "solveado" -> "Silverado", "CRV" -> "CR-V")
  // =========================================================================
  function normAlnum(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function normWords(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const v0 = new Int32Array(b.length + 1);
    const v1 = new Int32Array(b.length + 1);
    for (let i = 0; i <= b.length; i++) v0[i] = i;
    for (let i = 0; i < a.length; i++) {
      v1[0] = i + 1;
      for (let j = 0; j < b.length; j++) {
        const cost = a[i] === b[j] ? 0 : 1;
        v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
      }
      for (let j = 0; j <= b.length; j++) v0[j] = v1[j];
    }
    return v0[b.length];
  }

  function wordSimilarity(w1, w2) {
    const a = normAlnum(w1);
    const b = normAlnum(w2);
    if (!a || !b) return 0;
    if (a === b) return 1.0;
    if (a.length >= 3 && b.length >= 3 && (a.includes(b) || b.includes(a))) {
      return 0.88 + 0.12 * (Math.min(a.length, b.length) / Math.max(a.length, b.length));
    }
    const maxLen = Math.max(a.length, b.length);
    if (maxLen < 3) return 0;
    const dist = levenshtein(a, b);
    return Math.max(0, 1 - dist / maxLen);
  }

  /**
   * Expands compact 2-digit year + model tokens such as "26RAV4" -> "2026 RAV4",
   * "27Camry" -> "2027 Camry", "26F150" -> "2026 F150" without altering "2500HD", "4Runner", "36months".
   */
  function expandCompactYearModel(str) {
    return String(str || '').replace(
      /(^|[^a-z0-9])(2[3-9]|3[0-5])(?!(?:mo|month|months|yr|yrs|year|years|day|days|hr|hrs|k|px)\b)([a-z][a-z0-9]+)/gi,
      '$120$2 $3'
    );
  }

  function extractYearsAndModelNums(str) {
    const expanded = expandCompactYearModel(str);
    const words = normWords(expanded);
    const years = [];
    const modelNums = [];
    for (const w of words) {
      if (/^20[2-3]\d$/.test(w)) {
        if (!years.includes(w)) years.push(w);
        continue;
      }
      if (/^[a-z]{1,3}\d{5,9}$/.test(w) || /^\d{6,9}$/.test(w)) continue;
      const digits = w.match(/\d+/g);
      if (digits) {
        for (const d of digits) {
          if (!/^20[2-3]\d$/.test(d) && !modelNums.includes(d)) {
            modelNums.push(d);
          }
        }
      }
    }
    years.sort();
    modelNums.sort();
    return { years, modelNums };
  }

  const SUBMODEL_MODIFIERS = ['hybrid', 'prime', 'phev', 'ev', 'electric', 'lightning', 'xl', 'max', 'grand', 'cross', 'sport'];

  function phraseFuzzyScore(stemStr, targetText) {
    const expStem = expandCompactYearModel(stemStr);
    const expTarget = expandCompactYearModel(targetText);
    const aFull = normAlnum(expStem);
    const bFull = normAlnum(expTarget);
    if (!aFull || !bFull) return 0;

    const stemNums = extractYearsAndModelNums(expStem);
    const targetNums = extractYearsAndModelNums(expTarget);

    let adjustment = 0;
    if (stemNums.years.length && targetNums.years.length) {
      const sharesYear = stemNums.years.some((y) => targetNums.years.includes(y));
      adjustment += sharesYear ? 0.07 : -0.28;
    }
    if (stemNums.modelNums.length && targetNums.modelNums.length) {
      const sharesModelNum = stemNums.modelNums.some((n) => targetNums.modelNums.includes(n));
      if (!sharesModelNum) adjustment -= 0.26;
    }

    const stemWordsSet = new Set(normWords(expStem));
    const targetWordsSet = new Set(normWords(expTarget));
    for (const mod of SUBMODEL_MODIFIERS) {
      if (!stemWordsSet.has(mod) && targetWordsSet.has(mod)) {
        adjustment -= 0.05;
      } else if (stemWordsSet.has(mod) && targetWordsSet.has(mod)) {
        adjustment += 0.04;
      }
    }

    if (bFull.includes(aFull) && aFull.length >= 3) {
      return Math.max(0, Math.min(1.08, 0.96 + adjustment));
    }

    const stemTokens = normWords(expStem).filter(
      (w) => w.length >= 2 && !/^(19|20)\d{2}$/.test(w) && !/^[a-z]{1,3}\d{5,8}$/.test(w)
    );
    const targetTokens = normWords(expTarget).filter((w) => w.length >= 2);
    if (!stemTokens.length || !targetTokens.length) {
      return Math.max(0, wordSimilarity(aFull, bFull) + adjustment);
    }

    let totalScore = 0;
    let bestSingle = 0;
    for (const st of stemTokens) {
      let bestForToken = 0;
      for (const tt of targetTokens) {
        const s = wordSimilarity(st, tt);
        if (s > bestForToken) bestForToken = s;
      }
      // Also test concatenated pair in target (e.g. "CRV" vs "CR" + "V")
      for (let i = 0; i < targetTokens.length - 1; i++) {
        const joined = targetTokens[i] + targetTokens[i + 1];
        const s2 = wordSimilarity(st, joined);
        if (s2 > bestForToken) bestForToken = s2;
      }
      totalScore += bestForToken;
      if (bestForToken > bestSingle) bestSingle = bestForToken;
    }
    const avg = totalScore / stemTokens.length;
    return Math.max(0, Math.min(1.08, Math.max(avg, bestSingle * 0.92) + adjustment));
  }

  // =========================================================================
  // DATE PARSING & FORMATTING (Excel Disclaimers + DDC Epoch Milliseconds)
  // =========================================================================
  function todayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultEndOfMonthIsoDate() {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const y = last.getFullYear();
    const m = String(last.getMonth() + 1).padStart(2, '0');
    const day = String(last.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isoToDisplayMmDdYyyy(isoStr) {
    if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '';
    const [y, m, d] = isoStr.split('-');
    return `${m}/${d}/${y}`;
  }

  function isoToStartEpochMs(isoStr) {
    const [y, m, d] = isoStr.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  }

  function isoToEndEpochMs(isoStr) {
    const [y, m, d] = isoStr.split('-').map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }

  function extractEndDateFromText(text) {
    const s = String(text || '').trim();
    if (!s) return '';

    // 1. Explicit expiration phrase: "by 1/4/27", "expires 12/31/2026", "through 01/31/27", "ends 1-4-2027"
    const kwRegex = /(?:delivery\s+by|by|expires?(?:\s+on)?|offer\s+ends?|ends?|through|thru|valid\s+(?:through|until)|until|before)\s*:?\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/gi;
    let lastMatch = null;
    let m;
    while ((m = kwRegex.exec(s)) !== null) {
      lastMatch = m;
    }

    // 2. Fallback: trailing date at the very end of disclaimer
    if (!lastMatch) {
      const tailMatch = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\.?\s*$/);
      if (tailMatch) lastMatch = tailMatch;
    }

    if (lastMatch) {
      const mm = parseInt(lastMatch[1], 10);
      const dd = parseInt(lastMatch[2], 10);
      let yy = parseInt(lastMatch[3], 10);
      if (yy < 100) yy += 2000;
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 && yy >= 2024 && yy <= 2035) {
        return `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
      }
    }
    return '';
  }

  function extractTaskIdFromString(str) {
    const m = String(str || '').match(/(?:^|[^a-z0-9])([DA]-\d{5,9}|\d{7,9})(?=$|[^a-z0-9])/i);
    return m ? m[1].toUpperCase() : '';
  }

  function extractDealerSlugFromFilenames(str) {
    const s = String(str || '');
    const dbMatch = s.match(/\/dbcreative\/([a-z0-9_-]+)\//i);
    if (dbMatch) return dbMatch[1].toLowerCase();
    const prefMatch = s.match(/(?:^|[^a-z0-9])\d{4}[-\s_]\d{1,2}[-\s_]([a-z0-9]+?)-(?:[da]-\d{4,9}|\d{6,9})/i);
    if (prefMatch) return prefMatch[1].toLowerCase();
    return '';
  }

  // =========================================================================
  // FLEXIBLE VEHICLE RULES EXTRACTOR (Handles "Sierra HD" -> "Sierra 2500 HD", "solverado" -> "Silverado 1500", no-year titles, etc.)
  // =========================================================================
  function extractVehicleInfo(sources) {
    const title = String(sources.title || '');
    const description = String(sources.description || '');
    const details = String(sources.details || '');
    const disclaimer = String(sources.disclaimer || '');
    const filenames = String(sources.filenames || '');
    const dealerName = String(sources.dealerName || autoState.dealerName || '');

    const normSep = (s) => expandCompactYearModel(String(s || '').replace(/[_\-]+/g, ' '));
    const primaryText = normSep(`${title} ${filenames}`);
    const fullText = `${title} \n ${description} \n ${details} \n ${filenames} \n ${disclaimer}`;

    // 1. Condition
    let condition = 'new';
    if (/\b(certified|cpo)\b/i.test(primaryText)) {
      condition = 'certified';
    } else if (/\b(used|pre\s*owned)\b/i.test(primaryText)) {
      condition = 'used';
    }

    // 2. Year (4 digits 2022..2035, avoiding YYYY-MM-dealer-D-123456 brief prefix)
    const stripBriefPrefix = (txt) =>
      String(txt || '').replace(/(?:^|[^a-z0-9])20[2-3]\d-\d{1,2}-[a-z0-9_-]+?-(?:[da]-\d{4,9}|\d{6,9})/gi, ' ');
    const cleanedForYear = normSep(`${stripBriefPrefix(title)} ${stripBriefPrefix(description)} ${stripBriefPrefix(filenames)}`);
    const yearMatch = cleanedForYear.match(/\b(202[2-9]|203[0-5])\b/);
    const year = yearMatch ? yearMatch[1] : '';

    // 3. Make detection (exact -> alias -> fuzzy -> dealerName fallback)
    let detectedMake = '';
    const allMakes = autoState.ddcMakes.length ? autoState.ddcMakes : Object.keys(BUILTIN_CATALOG);

    const searchForMake = (txt) => {
      const lower = ` ${txt.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
      for (const mk of allMakes) {
        const mkNorm = mk.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (mkNorm && lower.includes(` ${mkNorm} `)) return mk;
      }
      for (const [alias, canonical] of Object.entries(MAKE_ALIASES)) {
        if (lower.includes(` ${alias} `)) {
          const found = allMakes.find((m) => m.toLowerCase() === canonical.toLowerCase());
          return found || canonical;
        }
      }
      return '';
    };

    detectedMake = searchForMake(title) || searchForMake(filenames) || searchForMake(description) || searchForMake(disclaimer) || searchForMake(dealerName);

    // 4. Model detection (with HD rules & typo-tolerant fuzzy match)
    let detectedModel = '';
    const candidateText = normSep(`${title} ${filenames} ${description} ${disclaimer}`);
    const hasHdToken = /\bhd\b|\bheavy\s+duty\b/i.test(normSep(`${title} ${filenames} ${description}`));

    // Explicit HD rules confirmed by user: "Sierra HD" -> "Sierra 2500 HD", "Silverado HD" -> "Silverado 2500 HD"
    if (/\bsierra\s+hd\b/i.test(candidateText)) {
      detectedMake = detectedMake || 'GMC';
      detectedModel = 'Sierra 2500 HD';
    } else if (/\bsilverado\s+hd\b/i.test(candidateText)) {
      detectedMake = detectedMake || 'Chevrolet';
      detectedModel = 'Silverado 2500 HD';
    }

    if (!detectedModel) {
      // Search models within detectedMake (or across all makes if Make wasn't written in title, e.g. "New Accord Lease"!)
      const makesToScan = detectedMake ? [detectedMake] : Object.keys(BUILTIN_CATALOG);
      let bestMatch = { make: detectedMake, model: '', score: 0 };

      const EvaluateTextAgainstModels = (textSegment, weight) => {
        const expandedSeg = normSep(textSegment);
        if (!expandedSeg.trim()) return;
        const words = normWords(expandedSeg).filter((w) => w.length >= 2 && !/^(20[2-3]\d|new|used|lease|finance|apr|for|months|years|save|off|msrp|the|and|with|plus)$/.test(w));
        if (!words.length) return;

        for (const mk of makesToScan) {
          const modelList = (autoState.ddcModelsByMake[mk] && autoState.ddcModelsByMake[mk].length)
            ? autoState.ddcModelsByMake[mk]
            : (BUILTIN_CATALOG[mk] || []);

          for (const mdl of modelList) {
            const mdlAlnum = normAlnum(mdl);
            const segAlnum = normAlnum(expandedSeg);
            let score = 0;

            if (mdlAlnum.length >= 2 && segAlnum.includes(mdlAlnum)) {
              // Exact normalized substring match (e.g. "CRV" matches "CR-V", "Sierra1500" matches "Sierra 1500")
              // Prefer longer/more specific model names (e.g. "Grand Cherokee L" over "Cherokee")
              score = 0.94 + Math.min(0.05, mdlAlnum.length * 0.004);
            } else {
              // Typo-tolerant token match (e.g. "solverado" -> "Silverado 1500" or "Silverado 2500 HD")
              const baseModelWord = normWords(mdl)[0] || '';
              if (baseModelWord.length >= 4) {
                for (const w of words) {
                  const sim = wordSimilarity(w, baseModelWord);
                  if (sim >= 0.72) {
                    let candidateScore = sim * 0.88;
                    // Disambiguate 1500 vs 2500 HD when "hd" is present
                    if (hasHdToken && /2500/.test(mdl)) candidateScore += 0.08;
                    else if (!hasHdToken && /1500/.test(mdl)) candidateScore += 0.04;
                    else if (!/\d/.test(mdl)) candidateScore += 0.03;
                    if (candidateScore > score) score = candidateScore;
                  }
                }
              }
            }

            const weighted = score * weight;
            if (weighted > bestMatch.score && score >= 0.72) {
              bestMatch = { make: mk, model: mdl, score: weighted };
            }
          }
        }
      };

      EvaluateTextAgainstModels(title, 1.0);
      if (bestMatch.score < 0.85) EvaluateTextAgainstModels(filenames, 0.97);
      if (bestMatch.score < 0.82) EvaluateTextAgainstModels(description, 0.9);
      if (bestMatch.score < 0.80) EvaluateTextAgainstModels(disclaimer, 0.85);

      if (bestMatch.model) {
        if (!detectedMake) detectedMake = bestMatch.make;
        detectedModel = bestMatch.model;
      }
    }

    // Re-apply HD upgrade if fuzzy match landed on "Silverado 1500" / "Sierra 1500" when "HD" was in text
    if (hasHdToken && /^Silverado\s+1500$/i.test(detectedModel)) detectedModel = 'Silverado 2500 HD';
    if (hasHdToken && /^Sierra\s+1500$/i.test(detectedModel)) detectedModel = 'Sierra 2500 HD';

    return {
      condition,
      year,
      make: detectedMake,
      model: detectedModel
    };
  }

  // =========================================================================
  // TWO-STAGE IMAGE CLUSTERING & CAMPAIGN MATCHER
  // =========================================================================
  function detectImageSlotKey(item) {
    const lower = item.name.toLowerCase();
    const spaced = lower.replace(/\.\w+$/, '').replace(/[_\-]+/g, ' ');

    // 1. Check specific filename indicators first (underscore & hyphen safe)
    if (
      /(?:^|\s)sl[_\-\s]*m(?:\s|$)/.test(lower.replace(/\.\w+$/, '').replace(/-/g, ' ')) ||
      /\bsl\s+m\b|mobile\s+homepage\s+slide|mobile\s+slide|\bcoupon\b|\bcpn\b|\b600\s*x\s*450\b|\b600\s*x\s*400\b|\b650\s*x\s*400\b/i.test(spaced)
    ) {
      return 'short_vertical';
    }
    if (/\bsrp\b|\b600\s*x\s*1067\b|\b9\s*x\s*16\b/i.test(spaced) && !/\b2000\s*x\s*200\b/i.test(spaced)) {
      return 'tall_vertical';
    }
    if (/(?:^|\s)bn(?:\s|$)|\b2000\s*x\s*200\b|\b10\s*x\s*1\b|short\s+horizontal|list\s+srp/i.test(spaced)) {
      return 'short_horizontal';
    }
    if (/homepage\s+slide\s+desktop|desktop\s+slide|\bsl\b|\b2000\s*x\s*500\b|\b1920\s*x\s*705\b|\b1845\s*x\s*400\b/i.test(spaced)) {
      return 'tall_horizontal';
    }

    // 2. Check target group dimensions in SpecialsStudio
    const grp = window.SpecialsStudio ? window.SpecialsStudio.getGroupForItem(item) : null;
    const w = grp ? grp.targetW : item.origW;
    const h = grp ? grp.targetH : item.origH;
    const ratio = w / Math.max(1, h);

    if (ratio < 0.85) return 'tall_vertical';
    if (ratio < 2.25) return 'short_vertical';
    if (ratio < 6.8) return 'tall_horizontal';
    return 'short_horizontal';
  }

  function extractCleanStemFromRawName(rawBase, sharedPrefix) {
    let base = String(rawBase || '').split('?')[0].replace(/\.[a-z0-9]{2,5}$/i, '');
    // Strip standard Managed Services case prefix: "2026-12-foxlaketoyota-D-190966-" or "...-A-11172322-"
    base = base.replace(/^\d{4}[-\s_]\d{1,2}[-\s_][a-z0-9_-]+?-(?:[da]-\d{4,9}|\d{6,9})[-\s_]*/i, '');

    if (sharedPrefix && base.toLowerCase().startsWith(sharedPrefix.toLowerCase()) && base.length > sharedPrefix.length) {
      base = base.slice(sharedPrefix.length);
    }

    let explicitIndex = null;
    const numMatch =
      base.match(/(?:#|content[\s_-]*|campaign[\s_-]*|promo[\s_-]*)(\d{1,2})(?!\d)/i) ||
      base.match(/(?:^|[\s_-])c(\d{1,2})(?=$|[\s_-])/i);
    if (numMatch) {
      explicitIndex = parseInt(numMatch[1], 10);
    }

    let cleaned = base
      .replace(/(?:^|[\s_\-])\d{3,4}\s*x\s*\d{2,4}(?=$|[\s_\-.])/gi, ' ')
      .replace(/desktop\s*&\s*mobile\s*coupon/gi, ' ')
      .replace(/desktop\s+and\s+mobile\s+coupon/gi, ' ')
      .replace(/homepage\s+slide\s+desktop/gi, ' ')
      .replace(/mobile\s+homepage\s+slide/gi, ' ')
      .replace(/srp\s+banner/gi, ' ')
      .replace(/(?:^|[\-_\s])(bn_a|bn-a|bna|bn_m|bn-m|bnm|ab_d|ab-d|ab_m|ab-m|ab|alert_banner|alert|sl_m|sl-m|slm|sl|srp|cpn|bnr|bn|coupon|slide|banner|desktop|mobile)(?=$|[\-_\s])/gi, ' ')
      .replace(/[\-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    cleaned = expandCompactYearModel(cleaned);
    if (!cleaned && explicitIndex !== null) {
      cleaned = `#${explicitIndex}`;
    }
    return { stem: cleaned || expandCompactYearModel(base) || base, explicitIndex };
  }

  function extractImageCampaignStem(item, sharedPrefix) {
    const rawBase = item.baseName || item.name.replace(/\.\w+$/, '');
    const { stem, explicitIndex } = extractCleanStemFromRawName(rawBase, sharedPrefix);

    return {
      item,
      slotKey: detectImageSlotKey(item),
      explicitIndex,
      stem,
      isCouponVariant: /coupon|cpn/i.test(item.name),
      isMobileSlideVariant: /mobile.*slide|sl[_\-]?m/i.test(item.name)
    };
  }

  function computeMajorityPrefix(items) {
    if (items.length < 3) return '';
    const names = items
      .map((it) => (it.baseName || it.name).replace(/^\d{4}[-\s_]\d{1,2}[-\s_][a-z0-9_-]+?-(?:[da]-\d{4,9}|\d{6,9})[-\s_]*/i, ''))
      .filter((s) => s.length > 4);
    if (names.length < 2) return '';

    const firstWords = names[0].split(/(\s+|[_-]+)/);
    let candidate = '';
    let bestPrefix = '';
    for (const part of firstWords) {
      candidate += part;
      const matchCount = names.filter((n) => n.toLowerCase().startsWith(candidate.toLowerCase()) && n.length > candidate.length + 2).length;
      if (matchCount >= Math.ceil(names.length * 0.7)) {
        if (/[\s_-]$/.test(candidate)) bestPrefix = candidate;
      } else {
        break;
      }
    }
    return bestPrefix;
  }

  function clusterLoadedImages() {
    const items = window.SpecialsStudio ? window.SpecialsStudio.getItems() : [];
    if (!items.length) return [];

    const classify = window.SpecialsStudio && window.SpecialsStudio.classifyCreativeAsset;
    const usableItems = items.filter((it) => {
      if (/creative\s+reference/i.test(it.name)) return false;
      if (classify) {
        const cls = classify(it.name, it.origW, it.origH, { strictMediaLibrary: Boolean(it.isRemoteMedia) });
        if (cls.category !== 'special') return false;
      }
      return true;
    });
    if (!usableItems.length) return [];

    const sharedPrefix = computeMajorityPrefix(usableItems);
    const metas = usableItems.map((it) => extractImageCampaignStem(it, sharedPrefix));
    const clusters = [];

    for (const meta of metas) {
      let matchedCluster = null;

      if (meta.explicitIndex !== null) {
        matchedCluster = clusters.find((c) => c.explicitIndex === meta.explicitIndex);
      }

      if (!matchedCluster) {
        const metaNums = extractYearsAndModelNums(meta.stem);
        let bestSim = 0;

        for (const c of clusters) {
          if (c.explicitIndex !== null && meta.explicitIndex !== null && c.explicitIndex !== meta.explicitIndex) {
            continue;
          }
          const cNums = extractYearsAndModelNums(c.stem);
          // Never merge clusters with different years (2026 Camry vs 2027 Camry) or different model numbers (1500 vs 2500)
          if (metaNums.years.length && cNums.years.length && metaNums.years.join(',') !== cNums.years.join(',')) {
            continue;
          }
          if (metaNums.modelNums.join(',') !== cNums.modelNums.join(',')) {
            continue;
          }

          const a = normAlnum(meta.stem);
          const b = normAlnum(c.stem);
          const sim = (a && a === b) ? 1.0 : wordSimilarity(a, b);
          if (sim >= 0.86 && sim > bestSim) {
            bestSim = sim;
            matchedCluster = c;
          }
        }
      }

      if (!matchedCluster) {
        matchedCluster = {
          explicitIndex: meta.explicitIndex,
          stem: meta.stem,
          entries: []
        };
        clusters.push(matchedCluster);
      }
      matchedCluster.entries.push(meta);
    }

    clusters.sort((a, b) => {
      if (a.explicitIndex !== null && b.explicitIndex !== null) return a.explicitIndex - b.explicitIndex;
      if (a.explicitIndex !== null) return -1;
      if (b.explicitIndex !== null) return 1;
      return a.stem.localeCompare(b.stem, undefined, { numeric: true, sensitivity: 'base' });
    });

    return clusters;
  }

  // =========================================================================
  // EXCEL BRIEF PARSER (SheetJS)
  // =========================================================================
  function parseExcelBriefWorkbook(wb, filename) {
    const COLS = ['E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
    const SHEETS = ['CampaignContent_1_10', 'CampaignContent_11_20'];
    const ROW_LABELS = {
      assets: 'content/rework assets',
      regularAssetsTop: 'sl | sl_m | srp | da',
      alertAssetsTop: 'bn_m | bn_a',
      headline: 'headline',
      offer: 'offer',
      body: 'body',
      cta: 'cta',
      disclaimer: 'disclaimer',
      callout: 'callout',
      links: 'links'
    };

    const cleanCell = (v) => (v == null ? '' : String(v)).replace(/\r/g, '').trim();
    const normLabelCell = (v) => cleanCell(v).toLowerCase().replace(/\s+/g, ' ').replace(/\|\s*\|/g, '|');
    const splitLines = (v) => cleanCell(v).split(/\n+/).map((x) => x.trim()).filter(Boolean);

    function findRowIndex(ws, targetLower) {
      for (let r = 1; r <= 125; r++) {
        const cell = ws['D' + r];
        if (cell && normLabelCell(cell.v) === targetLower) {
          return r;
        }
      }
      return null;
    }

    let dealer = '';
    const extractedCampaigns = [];
    const alertBriefHints = [];

    SHEETS.forEach((sheetName, sheetIdx) => {
      const ws = wb.Sheets[sheetName];
      if (!ws) return;
      if (!dealer && ws['F6']) dealer = cleanCell(ws['F6'].v);

      const rows = {};
      for (const [key, lbl] of Object.entries(ROW_LABELS)) {
        rows[key] = findRowIndex(ws, lbl);
      }
      if (!rows.headline) return;

      COLS.forEach((col, colIdx) => {
        const getVal = (k) => (rows[k] && ws[col + rows[k]] ? cleanCell(ws[col + rows[k]].v) : '');
        const slotNum = sheetIdx * 10 + colIdx + 1;
        const slotLabel = `Content ${slotNum}`;

        const regTop = getVal('regularAssetsTop');
        const alertTop = getVal('alertAssetsTop');
        const combinedRow = getVal('assets');
        const assetsSpec = [combinedRow, regTop !== 'None' ? regTop : '', alertTop !== 'None' ? alertTop : '']
          .filter(Boolean)
          .join(' | ');

        const headlineRaw = getVal('headline');
        const offerRaw = getVal('offer');
        const bodyRaw = getVal('body');
        const ctaRaw = getVal('cta');
        const disclaimerRaw = getVal('disclaimer');
        const linksRaw = getVal('links');

        const specClean = assetsSpec.replace(/\bnone\b/gi, '').trim();
        const hasWebsiteSpecialSpec =
          !specClean ||
          /\b(sl|sl_m|srp|coupon|cpn)\b/i.test(specClean) ||
          /\bbn\b(?![_\-]?[am])/i.test(specClean);
        const hasAlertBannerSpec = /\b(bn[_\-]?a|bn[_\-]?m|ab|alert\s+banner)\b/i.test(specClean);

        if (hasAlertBannerSpec) {
          const firstLink = splitLines(linksRaw)[0] || '';
          alertBriefHints.push({
            slotNumber: slotNum,
            title: headlineRaw || offerRaw || slotLabel,
            href: normalizeHrefToRelativeIfSameSite(firstLink)
          });
        }

        // If column is strictly Alert Banner-only or Off-Site-only (PMAX / DA / OT / Social), do not create a Specials card
        if (specClean && !hasWebsiteSpecialSpec) {
          return;
        }

        // Skip completely unused columns or non-special OT backgrounds with no headline & no offer
        if (!headlineRaw && !offerRaw) return;
        if (/^none$/i.test(headlineRaw) && !offerRaw) return;

        // Support multi-line vehicles in a single slot if written one per line
        const headlines = splitLines(headlineRaw);
        const offers = splitLines(offerRaw);
        const bodies = splitLines(bodyRaw);
        const links = splitLines(linksRaw);
        const count = Math.max(1, headlines.length);

        for (let i = 0; i < count; i++) {
          const title = headlines[i] || headlineRaw || offerRaw;
          const description = (count > 1 && offers.length === count) ? offers[i] : offerRaw;
          const details = (count > 1 && bodies.length === count) ? bodies[i] : bodyRaw;
          const link = (count > 1 && links.length === count) ? links[i] : (links[0] || '');

          extractedCampaigns.push(
            createCampaignObject({
              slotNumber: count === 1 ? slotNum : null,
              slotLabel: count > 1 ? `${slotLabel} (${i + 1}/${count})` : slotLabel,
              assetsSpec,
              title,
              description,
              details,
              ctaText: ctaRaw || 'Shop Now',
              disclaimer: disclaimerRaw,
              customLink: link,
              dealerName: dealer
            })
          );
        }
      });
    });

    // Fallback: if workbook is a simple flat table instead of CampaignContent_1_10
    if (!extractedCampaigns.length && wb.SheetNames.length > 0) {
      const firstWs = wb.Sheets[wb.SheetNames[0]];
      const rowsJson = XLSX.utils.sheet_to_json(firstWs, { defval: '' });
      rowsJson.forEach((rowObj, idx) => {
        const normRow = {};
        for (const [k, v] of Object.entries(rowObj)) {
          normRow[k.trim().toLowerCase()] = cleanCell(v);
        }
        const title = normRow.headline || normRow.title || normRow.titulo || '';
        const description = normRow.offer || normRow.description || normRow.oferta || '';
        if (!title && !description) return;
        extractedCampaigns.push(
          createCampaignObject({
            slotNumber: idx + 1,
            slotLabel: `Row ${idx + 1}`,
            assetsSpec: normRow.assets || normRow['content/rework assets'] || '',
            title,
            description,
            details: normRow.body || normRow.details || normRow.additionaldetails || '',
            ctaText: normRow.cta || 'Shop Now',
            disclaimer: normRow.disclaimer || '',
            customLink: normRow.link || normRow.links || normRow.url || ''
          })
        );
      });
    }

    const taskFromFilename = extractTaskIdFromString(filename);
    return {
      dealer,
      taskId: taskFromFilename,
      campaigns: extractedCampaigns,
      alertBriefHints
    };
  }

  function createCampaignObject(opts = {}) {
    const disclaimer = opts.disclaimer || '';
    const extractedEnd = extractEndDateFromText(`${disclaimer} ${opts.details || ''} ${opts.description || ''}`);
    const endDate = opts.endDate || extractedEnd || el.globalEndDateInput.value || defaultEndOfMonthIsoDate();

    const veh = extractVehicleInfo({
      title: opts.title,
      description: opts.description,
      details: opts.details,
      disclaimer,
      filenames: opts.filenames || '',
      dealerName: opts.dealerName
    });

    const condition = opts.condition || veh.condition || 'new';
    let destinationUrl = (opts.customLink || '').trim();
    if (!destinationUrl) {
      const invPath = condition === 'used' || condition === 'certified' ? '/used-inventory/index.htm' : '/new-inventory/index.htm';
      destinationUrl = `${invPath}?promotionId=[promotionId]`;
    }

    const rawCta = (opts.ctaText || 'Shop Now').trim();
    const mappedCta = CTA_STANDARD_MAP[rawCta.toLowerCase()] || rawCta;

    // Initialize 4 asset slots based on Excel Content/Rework Assets spec ("SL | SL_M | SRP", etc.)
    const specUpper = String(opts.assetsSpec || '').toUpperCase();
    const hasSpecTokens = /\b(SL|SL_M|SRP|CPN|BN)\b/.test(specUpper);

    const slots = {};
    for (const [sKey, sDef] of Object.entries(DDC_SLOTS)) {
      let enabledBySpec = false;
      if (hasSpecTokens) {
        if (sKey === 'tall_horizontal') enabledBySpec = /\bSL\b/.test(specUpper.replace(/SL_M/g, ''));
        if (sKey === 'short_vertical') enabledBySpec = /\bSL_M\b|\bCPN\b|\bCOUPON\b/.test(specUpper);
        if (sKey === 'tall_vertical') enabledBySpec = /\bSRP\b/.test(specUpper);
        if (sKey === 'short_horizontal') enabledBySpec = /\bBN\b|\bBANNER\b/.test(specUpper);
      }
      slots[sKey] = {
        itemId: null,
        enabled: enabledBySpec,
        uploadedCdnUrl: '',
        placements: { ...sDef.defaultPlacements }
      };
    }

    return {
      id: autoState.nextCampaignId++,
      selected: true,
      slotNumber: opts.slotNumber || null,
      slotLabel: opts.slotLabel || `Campaign ${autoState.nextCampaignId - 1}`,
      assetsSpec: opts.assetsSpec || '',
      promoType: opts.promoType || 'VEHICLE', // 'VEHICLE' | 'EVENT'
      title: opts.title || '',
      description: opts.description || '',
      details: opts.details || '',
      ctaLabel: mappedCta,
      destinationUrl,
      endDate,
      disclaimer,
      condition,
      year: opts.year !== undefined ? opts.year : veh.year,
      make: opts.make !== undefined ? opts.make : veh.make,
      model: opts.model !== undefined ? opts.model : veh.model,
      slots,
      status: 'pending', // 'pending' | 'working' | 'published' | 'error'
      statusText: 'Listo para revisar',
      publishedId: null
    };
  }

  /**
   * Pairs clustered images from View 1 onto `autoState.campaigns` using:
   * 1. Explicit campaign index (#1 -> Content 1)
   * 2. Fuzzy stem similarity against Title + Model + Offer + Disclaimer (handles typos like "solveado" -> "Silverado")
   */
  function pairImagesWithCampaigns(resetExisting = false) {
    if (!autoState.campaigns.length) {
      renderLoadedAssetsTray();
      renderAlertBannerSection();
      return;
    }

    const studioItems = window.SpecialsStudio ? window.SpecialsStudio.getItems() : [];
    const validIds = new Set(studioItems.map((it) => it.id));
    for (const camp of autoState.campaigns) {
      for (const slot of Object.values(camp.slots)) {
        if (resetExisting || (slot.itemId !== null && !validIds.has(slot.itemId))) {
          slot.itemId = null;
          slot.uploadedCdnUrl = '';
        }
      }
    }

    const clusters = clusterLoadedImages();
    if (!clusters.length) {
      renderCampaignCards();
      return;
    }

    const usedClusters = new Set();
    const assignedCampaignIds = new Set();

    // Pass 1: Explicit index matches (#1 -> Content 1)
    for (let ci = 0; ci < clusters.length; ci++) {
      const cl = clusters[ci];
      if (cl.explicitIndex !== null) {
        const targetCamp =
          autoState.campaigns.find((c) => c.slotNumber === cl.explicitIndex) ||
          autoState.campaigns[cl.explicitIndex - 1];
        if (targetCamp) {
          assignClusterToCampaign(cl, targetCamp);
          usedClusters.add(ci);
          assignedCampaignIds.add(targetCamp.id);
        }
      }
    }

    // Pass 2: Best Fuzzy Similarity Matrix between remaining clusters and campaigns
    const candidatePairs = [];
    for (let ci = 0; ci < clusters.length; ci++) {
      if (usedClusters.has(ci)) continue;
      const cl = clusters[ci];
      for (const camp of autoState.campaigns) {
        if (assignedCampaignIds.has(camp.id)) continue;
        const primaryVehicleTarget = `${camp.title} ${camp.year} ${camp.make} ${camp.model}`;
        const fullTarget = `${primaryVehicleTarget} ${camp.description}`;
        const score = Math.max(
          phraseFuzzyScore(cl.stem, primaryVehicleTarget),
          phraseFuzzyScore(cl.stem, fullTarget) * 0.9
        );
        if (score >= 0.52) {
          candidatePairs.push({ ci, camp, score });
        }
      }
    }

    candidatePairs.sort((a, b) => b.score - a.score);

    for (const pair of candidatePairs) {
      if (usedClusters.has(pair.ci) || assignedCampaignIds.has(pair.camp.id)) continue;
      assignClusterToCampaign(clusters[pair.ci], pair.camp);
      usedClusters.add(pair.ci);
      assignedCampaignIds.add(pair.camp.id);
    }

    renderCampaignCards();
  }

  function assignClusterToCampaign(cluster, camp) {
    for (const entry of cluster.entries) {
      const slot = camp.slots[entry.slotKey];
      if (!slot) continue;
      // Assign image to slot (if slot not yet filled, or prefer non-duplicate)
      if (!slot.itemId) {
        slot.itemId = entry.item.id;
        slot.enabled = true;
        slot.uploadedCdnUrl = '';
      }
      // If cluster has both Mobile Slide and Coupon 600x450 files, ensure all 3 short_vertical placements are checked
      if (entry.slotKey === 'short_vertical') {
        if (entry.isCouponVariant) {
          slot.placements.desktop_coupon = true;
          slot.placements.mobile_coupon = true;
        }
        if (entry.isMobileSlideVariant) {
          slot.placements.mobile_slide = true;
        }
      }
    }

    // Re-enrich vehicle make/model if campaign title lacked vehicle info but filename had it
    if (!camp.model || !camp.make) {
      const fnames = cluster.entries.map((e) => e.item.baseName).join(' ');
      const enriched = extractVehicleInfo({
        title: camp.title,
        description: camp.description,
        details: camp.details,
        disclaimer: camp.disclaimer,
        filenames: fnames
      });
      if (!camp.make && enriched.make) camp.make = enriched.make;
      if (!camp.model && enriched.model) camp.model = enriched.model;
      if (!camp.year && enriched.year) camp.year = enriched.year;
    }

    // Extract task ID if found in image filename
    if (!autoState.detectedTaskId && cluster.entries[0]) {
      const tid = extractTaskIdFromString(cluster.entries[0].item.name);
      if (tid) {
        autoState.detectedTaskId = tid;
        if (!el.newSubfolderNameInput.value) el.newSubfolderNameInput.value = tid;
      }
    }
  }

  function buildCampaignsFromImagesOnly() {
    const clusters = clusterLoadedImages();
    if (!clusters.length) {
      toast('Primero sube o importa imágenes en el Paso 1.');
      return;
    }

    clusters.sort((a, b) => {
      if (a.explicitIndex !== null && b.explicitIndex !== null) return a.explicitIndex - b.explicitIndex;
      return a.stem.localeCompare(b.stem);
    });

    autoState.campaigns = clusters.map((cl, idx) => {
      const fnames = cl.entries.map((e) => e.item.baseName).join(' ');
      const veh = extractVehicleInfo({ title: cl.stem, filenames: fnames });
      const niceTitle = [veh.year, veh.make, veh.model].filter(Boolean).join(' ') || cl.stem;
      const camp = createCampaignObject({
        slotNumber: cl.explicitIndex || idx + 1,
        slotLabel: cl.explicitIndex ? `Campaign #${cl.explicitIndex}` : `Grupo ${idx + 1}`,
        title: niceTitle,
        filenames: fnames
      });
      assignClusterToCampaign(cl, camp);
      return camp;
    });

    renderCampaignCards();
    toast(`Creados ${autoState.campaigns.length} Campaigns automáticamente desde tus imágenes`);
  }

  // =========================================================================
  // CHROME BRIDGE EXTENSION RPC CLIENT & EXTENSION .ZIP GENERATOR
  // =========================================================================
  const pendingBridgeCalls = new Map();
  let bridgeReqSeq = 1;

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== 'SPECIALS_DDC_BRIDGE') return;

    if (msg.type === 'BRIDGE_READY') {
      autoState.bridgeInstalled = true;
      checkDdcSession(true);
      return;
    }

    if (msg.reqId && pendingBridgeCalls.has(msg.reqId)) {
      const { resolve, reject, timer } = pendingBridgeCalls.get(msg.reqId);
      clearTimeout(timer);
      pendingBridgeCalls.delete(msg.reqId);
      if (msg.ok) resolve(msg.data);
      else reject(new Error(msg.error || 'Error en extensión DDC Bridge'));
    }
  });

  function callDdcBridge(action, payload = {}, timeoutMs = 45000) {
    return new Promise((resolve, reject) => {
      const reqId = `req_${Date.now()}_${bridgeReqSeq++}`;
      const timer = setTimeout(() => {
        pendingBridgeCalls.delete(reqId);
        reject(
          new Error(
            action === 'BRIDGE_HANDSHAKE'
              ? 'BRIDGE_NOT_INSTALLED'
              : 'Tiempo agotado esperando respuesta de la extensión DDC Bridge.'
          )
        );
      }, timeoutMs);

      pendingBridgeCalls.set(reqId, { resolve, reject, timer });
      window.postMessage({ source: 'SPECIALS_STUDIO_APP', reqId, action, payload }, '*');
    });
  }

  async function checkDdcSession(silent = false) {
    try {
      await callDdcBridge('BRIDGE_HANDSHAKE', {}, 1400);
      autoState.bridgeInstalled = true;
    } catch (_) {
      autoState.bridgeInstalled = false;
      updateDdcConnectionBanner();
      if (!silent) {
        toast('Instala/activa la Extensión Puente DDC (.ZIP) en chrome://extensions y recarga esta página.');
      }
      return;
    }

    try {
      const preferredTabId = el.ddcTabSelect.value ? Number(el.ddcTabSelect.value) : undefined;
      const overrideSiteId = el.ddcSiteIdInput.value.trim() || undefined;
      const sess = await callDdcBridge('CHECK_SESSION', { tabId: preferredTabId, siteId: overrideSiteId }, 8000);
      autoState.ddcSession = sess;
      if (sess.siteId && !el.ddcSiteIdInput.value.trim()) {
        el.ddcSiteIdInput.value = sess.siteId;
      }
      updateDdcConnectionBanner();

      if (sess.connected && sess.siteId) {
        await loadDealerCatalogAndFolders(true);
      } else if (!silent) {
        toast(sess.message || 'Abre una pestaña logueada en apps.dealercenter.coxautoinc.com');
      }
    } catch (err) {
      console.error(err);
      if (!silent) toast(err.message);
      updateDdcConnectionBanner();
    }
  }

  function updateDdcConnectionBanner() {
    if (!autoState.bridgeInstalled) {
      el.ddcConnDot.className = 'conn-dot disconnected';
      el.ddcConnHeadline.textContent = 'Extensión Puente DDC no detectada en este navegador';
      el.ddcOperatorBadge.classList.add('hidden');
      el.ddcConnSubtext.innerHTML = 'Haz clic en <strong>🧩 Extensión Puente (.ZIP)</strong>, descomprímela y cárgala en <code>chrome://extensions</code> (Modo desarrollador → Cargar descomprimida).';
      return;
    }

    const s = autoState.ddcSession;
    if (!s || !s.tabId) {
      el.ddcConnDot.className = 'conn-dot warning';
      el.ddcConnHeadline.textContent = 'Extensión activa • Falta abrir pestaña de DDC';
      el.ddcOperatorBadge.classList.add('hidden');
      el.ddcConnSubtext.innerHTML = 'Abre una pestaña en <code>apps.dealercenter.coxautoinc.com</code> e inicia sesión en el dealer.';
      return;
    }

    // Populate DDC tabs dropdown if multiple dealer tabs are open
    if (Array.isArray(s.allTabs) && s.allTabs.length > 1) {
      el.ddcTabSelect.classList.remove('hidden');
      el.ddcTabSelect.innerHTML = '';
      for (const t of s.allTabs) {
        const opt = document.createElement('option');
        opt.value = String(t.tabId);
        opt.textContent = t.siteId ? `Pestaña: ${t.siteId}` : t.title.slice(0, 32);
        if (t.tabId === s.tabId) opt.selected = true;
        el.ddcTabSelect.appendChild(opt);
      }
    } else {
      el.ddcTabSelect.classList.add('hidden');
    }

    if (!s.connected) {
      el.ddcConnDot.className = 'conn-dot warning';
      el.ddcConnHeadline.textContent = 'Sesión DDC expirada o sin cookie JWTAuth';
      el.ddcOperatorBadge.classList.add('hidden');
      el.ddcConnSubtext.textContent = 'Recarga tu pestaña de apps.dealercenter.coxautoinc.com y pulsa "↻ Conectar DDC".';
      return;
    }

    const minsLeft = s.expiresAt ? Math.max(1, Math.round((s.expiresAt - Date.now()) / 60000)) : null;
    const activeSite = el.ddcSiteIdInput.value.trim() || s.siteId || '(ingresa Site ID)';
    el.ddcConnDot.className = 'conn-dot connected';
    el.ddcConnHeadline.textContent = `Conectado a DDC: ${activeSite}`;
    el.ddcOperatorBadge.textContent = minsLeft ? `${s.operator} • ${minsLeft} min` : s.operator;
    el.ddcOperatorBadge.classList.remove('hidden');
    el.ddcConnSubtext.textContent = `Listo para explorar carpetas de Media Library y publicar Specials por API sin Selenium.`;
  }

  async function loadDealerCatalogAndFolders(silent = false) {
    const s = autoState.ddcSession;
    const siteId = el.ddcSiteIdInput.value.trim() || (s && s.siteId) || '';
    if (!s || !s.tabId || !siteId) return;

    try {
      const data = await callDdcBridge('GET_CATALOG_AND_FOLDERS', {
        tabId: s.tabId,
        siteId,
        userId: `${siteId}-admin`
      });
      if (Array.isArray(data.folderTree) && data.folderTree.length) {
        autoState.folderTree = data.folderTree;
        renderFolderTreeList();
      }
      if (Array.isArray(data.makes) && data.makes.length) {
        autoState.ddcMakes = data.makes;
      }
      // Pre-fetch official DDC models for any make currently present in campaigns
      const activeMakes = new Set(autoState.campaigns.map((c) => c.make).filter(Boolean));
      for (const mk of activeMakes) {
        await ensureModelsLoadedForMake(mk);
      }
      renderCampaignCards();
      if (!silent) toast(`Catálogo y carpetas cargados para ${siteId}`);
    } catch (err) {
      console.error(err);
      if (!silent) toast(err.message);
    }
  }

  async function ensureModelsLoadedForMake(make) {
    if (!make || !autoState.bridgeInstalled || !autoState.ddcSession || !autoState.ddcSession.connected) return;
    const siteId = el.ddcSiteIdInput.value.trim() || autoState.ddcSession.siteId;
    if (!siteId) return;
    try {
      const res = await callDdcBridge('GET_MODELS_FOR_MAKE', {
        tabId: autoState.ddcSession.tabId,
        siteId,
        make
      });
      if (res && Array.isArray(res.models) && res.models.length) {
        autoState.ddcModelsByMake[make] = res.models;
      }
    } catch (_) {}
  }

  async function downloadBridgeExtensionZip() {
    try {
      // Try direct pre-packaged ZIP first, fallback to assembling via JSZip from /ddc_bridge_extension/*
      const zip = new JSZip();
      const filesToFetch = ['manifest.json', 'content_bridge.js', 'background.js'];
      for (const fname of filesToFetch) {
        const r = await fetch(`./ddc_bridge_extension/${fname}`);
        if (!r.ok) throw new Error(`No se encontró ${fname}`);
        zip.file(fname, await r.text());
      }
      for (const sz of [16, 48, 128]) {
        const c = document.createElement('canvas');
        c.width = sz;
        c.height = sz;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#6366f1';
        ctx.fillRect(0, 0, sz, sz);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, sz / 10);
        const pad = Math.max(2, sz / 5);
        ctx.strokeRect(pad, pad, sz - pad * 2, sz - pad * 2);
        const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
        zip.file(`icons/icon-${sz}.png`, blob);
      }

      const outBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(outBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'specials_ddc_bridge_extension.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast('Extensión descargada. Descomprímela y cárgala en chrome://extensions');
    } catch (err) {
      console.error(err);
      toast('Error generando ZIP de la extensión: ' + err.message);
    }
  }

  // =========================================================================
  // INTERACTIVE MEDIA LIBRARY FOLDER EXPLORER (Upload Destination & Import Assets)
  // =========================================================================
  function flattenFolderTree(nodes, depth = 0, out = []) {
    for (const n of nodes) {
      out.push({ id: n.id, label: n.label, path: n.path, depth });
      if (Array.isArray(n.children) && n.children.length) {
        flattenFolderTree(n.children, depth + 1, out);
      }
    }
    return out;
  }

  function openFolderExplorer() {
    autoState.modalDraftFolder = autoState.selectedFolder ? { ...autoState.selectedFolder } : null;
    el.modalSelectedFolderLabel.textContent = autoState.modalDraftFolder ? autoState.modalDraftFolder.path : 'Ninguna';
    el.confirmFolderSelectionBtn.disabled = !autoState.modalDraftFolder;
    el.importAssetsFromSelectedFolderBtn.disabled = !autoState.modalDraftFolder;

    el.folderExplorerModal.classList.remove('hidden');
    if (!autoState.folderTree.length && autoState.bridgeInstalled) {
      loadDealerCatalogAndFolders(false);
    } else {
      renderFolderTreeList();
    }
  }

  function closeFolderExplorer() {
    el.folderExplorerModal.classList.add('hidden');
  }

  function renderFolderTreeList() {
    el.folderTreeContainer.innerHTML = '';
    if (!autoState.folderTree.length) {
      const p = document.createElement('p');
      p.className = 'empty-tree-msg';
      p.textContent = autoState.bridgeInstalled
        ? 'Pulsa "↻ Recargar Árbol" con una pestaña de DDC abierta y un Site ID válido.'
        : 'Conecta primero la Extensión Puente DDC para ver las carpetas reales del Media Library.';
      el.folderTreeContainer.appendChild(p);
      return;
    }

    const flat = flattenFolderTree(autoState.folderTree);
    const query = el.folderSearchInput.value.trim().toLowerCase();
    const filtered = query
      ? flat.filter((f) => f.label.toLowerCase().includes(query) || f.path.toLowerCase().includes(query))
      : flat;

    if (!filtered.length) {
      const p = document.createElement('p');
      p.className = 'empty-tree-msg';
      p.textContent = `No se encontraron carpetas que coincidan con "${query}".`;
      el.folderTreeContainer.appendChild(p);
      return;
    }

    for (const node of filtered) {
      const row = document.createElement('div');
      const isSel = autoState.modalDraftFolder && autoState.modalDraftFolder.id === node.id;
      row.className = 'folder-node-row' + (isSel ? ' selected' : '');
      row.style.paddingLeft = query ? '10px' : `${10 + Math.min(node.depth, 7) * 16}px`;

      row.innerHTML = `
        <span>📁 ${escapeHtml(node.label)}</span>
        ${query ? `<span class="folder-node-path-hint">${escapeHtml(node.path)}</span>` : ''}
      `;
      row.addEventListener('click', () => {
        autoState.modalDraftFolder = { id: node.id, label: node.label, path: node.path };
        el.modalSelectedFolderLabel.textContent = node.path;
        el.confirmFolderSelectionBtn.disabled = false;
        el.importAssetsFromSelectedFolderBtn.disabled = false;
        renderFolderTreeList();
      });
      el.folderTreeContainer.appendChild(row);
    }
  }

  function extractCleanAssetFilename(asset) {
    const cdnUrl = String(asset.name || asset.url || '').trim();
    const urlPathPart = decodeURIComponent(cdnUrl.split('?')[0].split('/').pop() || '');
    const urlExtMatch = urlPathPart.match(/\.(jpe?g|png|webp|gif)$/i);
    const fallbackExt = urlExtMatch ? urlExtMatch[0].toLowerCase() : '.jpg';

    let label = String(asset.label || '').trim();
    if (!label) {
      label = urlPathPart || `media_${Date.now()}${fallbackExt}`;
    } else if (!/\.[a-z0-9]{2,5}$/i.test(label)) {
      label += fallbackExt;
    }
    return label;
  }

  /**
   * Instant Media Library Folder Reader:
   * Reads all assets from the selected Media Library folder via API metadata in <0.5s
   * WITHOUT downloading or re-uploading binary files, filters out PMAX/LB/MR/WS ads,
   * separates Alert Banners (BN_A, BN_M, AB, 2000x60, 600x100), orders Specials clusters,
   * and auto-pairs with any loaded Excel Brief.
   */
  async function loadFolderAssetsDirect(folderNode, replaceExisting = true) {
    if (!folderNode || !autoState.ddcSession || !autoState.ddcSession.tabId) {
      toast('Conecta primero una pestaña activa de DDC para leer carpetas de Media Library.');
      return;
    }

    const btn = el.importAssetsFromSelectedFolderBtn;
    const reloadBtn = el.reloadSelectedFolderBtn;
    const origTxt = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⚡ Leyendo carpeta al instante...';
    }
    if (reloadBtn) reloadBtn.disabled = true;

    try {
      const res = await callDdcBridge('LIST_FOLDER_ASSETS', {
        tabId: autoState.ddcSession.tabId,
        folderId: folderNode.id
      });

      const rawItems = Array.isArray(res && res.items) ? res.items : [];
      if (!rawItems.length) {
        toast('Esta carpeta de Media Library está vacía.');
        return;
      }

      const classify = window.SpecialsStudio.classifyCreativeAsset;
      const specialRemoteAssets = [];
      const detectedAlerts = [];
      const ignoredNames = [];

      for (const raw of rawItems) {
        const cdnUrl = String(raw.name || raw.url || '').trim();
        if (!/^https?:\/\//i.test(cdnUrl)) continue;

        const filename = extractCleanAssetFilename(raw);
        const w = Number(raw.width) || 0;
        const h = Number(raw.height) || 0;
        const cls = classify(filename, w, h, { strictMediaLibrary: true });

        if (cls.category === 'ignore') {
          ignoredNames.push(filename);
          continue;
        }

        if (cls.category === 'alert_banner') {
          detectedAlerts.push({
            name: filename,
            baseName: filename.replace(/\.[a-z0-9]{2,5}$/i, ''),
            alertRole: cls.alertRole,
            origW: w || (cls.alertRole === 'desktop' ? 2000 : 600),
            origH: h || (cls.alertRole === 'desktop' ? 60 : 100),
            cdnUrl,
            thumbUrl: String(raw.thumbName || cdnUrl).trim(),
            file: null,
            objectUrl: cdnUrl
          });
          continue;
        }

        specialRemoteAssets.push({
          filename,
          cdnUrl,
          thumbUrl: String(raw.thumbName || cdnUrl).trim(),
          width: w,
          height: h,
          fileSize: Number(raw.fileSize) || 0
        });
      }

      if (!specialRemoteAssets.length && !detectedAlerts.length) {
        toast(`No se encontraron Specials ni Alert Banners útiles (${ignoredNames.length} assets PMAX/Display ignorados).`);
        return;
      }

      if (replaceExisting) {
        clearAlertBannersState();
        autoState.ignoredAssetNames = [];
      }

      window.SpecialsStudio.registerRemoteMediaItems(specialRemoteAssets, { replaceExisting });

      autoState.assetsSourceLabel = `Media Library: ${folderNode.path}`;
      autoState.ignoredAssetNames = replaceExisting
        ? ignoredNames
        : autoState.ignoredAssetNames.concat(ignoredNames);

      if (detectedAlerts.length) {
        ingestAlertBannerAssets(detectedAlerts);
      }

      // Auto-extract Task ID from folder label or first filename
      const tid =
        extractTaskIdFromString(folderNode.label) ||
        extractTaskIdFromString((specialRemoteAssets[0] && specialRemoteAssets[0].filename) || '');
      if (tid) {
        autoState.detectedTaskId = tid;
      }

      autoState.selectedFolder = { ...folderNode };
      el.selectedFolderPathText.textContent = folderNode.path;
      el.reloadSelectedFolderBtn.classList.remove('hidden');
      closeFolderExplorer();

      // Switch to View 2 (Campaigns & DDC Publisher) so user immediately sees ordered groups + Alert Banner
      switchWorkspaceView('campaigns');

      if (autoState.campaigns.length) {
        pairImagesWithCampaigns(replaceExisting);
      } else {
        autoState.assetsTrayCollapsed = false;
        renderCampaignCards();
      }

      const parts = [];
      if (specialRemoteAssets.length) parts.push(`${specialRemoteAssets.length} Specials ordenados`);
      if (detectedAlerts.length) parts.push(`🟢 ${detectedAlerts.length} Alert Banner`);
      if (ignoredNames.length) parts.push(`${ignoredNames.length} PMAX/Display ignorados`);
      toast(`⚡ Carpeta cargada al instante: ${parts.join(' • ')}`);
    } catch (err) {
      console.error(err);
      toast(err.message);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origTxt;
      }
      if (reloadBtn) reloadBtn.disabled = false;
    }
  }

  async function importAssetsFromDraftFolder() {
    if (!autoState.modalDraftFolder) return;
    const replaceExisting = el.replaceExistingFolderAssetsCb ? el.replaceExistingFolderAssetsCb.checked : true;
    await loadFolderAssetsDirect(autoState.modalDraftFolder, replaceExisting);
  }

  // =========================================================================
  // ALERT BANNERS (AB, BN_A, BN_M — 2000×60 Desktop & 600×100 Mobile) & COMPOSER
  // =========================================================================
  function normalizeHrefToRelativeIfSameSite(rawHref) {
    const val = String(rawHref || '').trim();
    if (!val) return '';
    if (val.startsWith('/')) return val;
    if (/^https?:\/\//i.test(val)) {
      try {
        const u = new URL(val);
        return (u.pathname || '/') + (u.search || '') + (u.hash || '');
      } catch (_) {
        return val;
      }
    }
    return val;
  }

  function clearAlertBannersState() {
    for (const ab of autoState.alertBanners) {
      if (ab.objectUrl && ab.objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(ab.objectUrl);
      }
    }
    autoState.alertBanners = [];
    autoState.alertGroups = [];
  }

  function ingestAlertBannerAssets(newAlerts) {
    for (const raw of (newAlerts || [])) {
      const dup = autoState.alertBanners.find(
        (x) => (raw.cdnUrl && x.cdnUrl === raw.cdnUrl) || (x.name === raw.name && Boolean(x.cdnUrl) === Boolean(raw.cdnUrl))
      );
      if (dup) continue;

      const { stem } = extractCleanStemFromRawName(raw.baseName || raw.name, '');
      autoState.alertBanners.push({
        id: autoState.nextAlertId++,
        name: raw.name,
        baseName: raw.baseName || raw.name.replace(/\.[a-z0-9]{2,5}$/i, ''),
        stem: stem || 'Alert Banner',
        alertRole: raw.alertRole === 'mobile' ? 'mobile' : 'desktop',
        origW: Number(raw.origW) || (raw.alertRole === 'mobile' ? 600 : 2000),
        origH: Number(raw.origH) || (raw.alertRole === 'mobile' ? 100 : 60),
        cdnUrl: raw.cdnUrl || '',
        thumbUrl: raw.thumbUrl || raw.cdnUrl || raw.objectUrl || '',
        file: raw.file || null,
        objectUrl: raw.objectUrl || raw.cdnUrl || ''
      });
    }
    rebuildAlertBannerGroups();
  }

  function rebuildAlertBannerGroups() {
    if (!autoState.alertBanners.length) {
      autoState.alertGroups = [];
      return;
    }

    // Preserve user-edited href values by stem when rebuilding
    const prevHrefByStem = new Map();
    for (const g of autoState.alertGroups) {
      if (g.href) prevHrefByStem.set(normAlnum(g.stem), g.href);
    }

    const desktops = autoState.alertBanners.filter((a) => a.alertRole === 'desktop');
    const mobiles = autoState.alertBanners.filter((a) => a.alertRole === 'mobile');

    // Fast common case: 1 Desktop and/or 1 Mobile -> 1 unified Alert Banner pair
    if (desktops.length <= 1 && mobiles.length <= 1) {
      const stem = (desktops[0] && desktops[0].stem) || (mobiles[0] && mobiles[0].stem) || 'Alert Banner';
      const stemKey = normAlnum(stem);
      const hintHref = (autoState.alertBriefHints.find((h) => h.href) || {}).href || '';
      const href = prevHrefByStem.get(stemKey) || hintHref || '/new-inventory/index.htm';
      autoState.alertGroups = [
        {
          id: 'ab_grp_1',
          stem,
          href,
          desktopId: desktops[0] ? desktops[0].id : null,
          mobileId: mobiles[0] ? mobiles[0].id : null
        }
      ];
      return;
    }

    // General case: multiple Alert Banner themes in the same folder -> pair by stem similarity
    const groups = [];
    const usedMobileIds = new Set();

    for (const d of desktops) {
      let bestMob = null;
      let bestSim = 0;
      for (const m of mobiles) {
        if (usedMobileIds.has(m.id)) continue;
        const sim = normAlnum(d.stem) === normAlnum(m.stem) ? 1.0 : wordSimilarity(d.stem, m.stem);
        if (sim >= 0.72 && sim > bestSim) {
          bestSim = sim;
          bestMob = m;
        }
      }
      if (bestMob) usedMobileIds.add(bestMob.id);
      const stemKey = normAlnum(d.stem);
      const matchingHint = autoState.alertBriefHints.find((h) => h.href && phraseFuzzyScore(d.stem, h.title) >= 0.55) ||
        autoState.alertBriefHints.find((h) => h.href);
      groups.push({
        id: `ab_grp_${groups.length + 1}`,
        stem: d.stem,
        href: prevHrefByStem.get(stemKey) || (matchingHint && matchingHint.href) || '/new-inventory/index.htm',
        desktopId: d.id,
        mobileId: bestMob ? bestMob.id : null
      });
    }

    for (const m of mobiles) {
      if (usedMobileIds.has(m.id)) continue;
      const stemKey = normAlnum(m.stem);
      const matchingHint = autoState.alertBriefHints.find((h) => h.href);
      groups.push({
        id: `ab_grp_${groups.length + 1}`,
        stem: m.stem,
        href: prevHrefByStem.get(stemKey) || (matchingHint && matchingHint.href) || '/new-inventory/index.htm',
        desktopId: null,
        mobileId: m.id
      });
    }

    autoState.alertGroups = groups;
  }

  function resolveComposerSiteAndUser() {
    const manualSite = el.ddcSiteIdInput ? el.ddcSiteIdInput.value.trim() : '';
    const sessSite = autoState.ddcSession && autoState.ddcSession.siteId ? autoState.ddcSession.siteId.trim() : '';

    let inferredSite = '';
    if (!manualSite && !sessSite) {
      const sampleStr = [
        autoState.excelFilename,
        ...(autoState.alertBanners.map((a) => `${a.cdnUrl} ${a.name}`)),
        ...((window.SpecialsStudio ? window.SpecialsStudio.getItems() : []).slice(0, 3).map((i) => `${i.existingCdnUrl || ''} ${i.name}`))
      ].join(' ');
      inferredSite = extractDealerSlugFromFilenames(sampleStr);
    }

    const siteId = manualSite || sessSite || inferredSite || 'mojix';
    const userId =
      (autoState.ddcSession && autoState.ddcSession.siteId === siteId && autoState.ddcSession.userId)
        ? autoState.ddcSession.userId
        : `${siteId}-admin`;

    return { siteId, userId };
  }

  function buildComposerUrl(siteId, userId) {
    const s = encodeURIComponent(siteId);
    const u = encodeURIComponent(userId || `${siteId}-admin`);
    return `https://${s}.website.dealercenter.coxautoinc.com/cc-website/as/${s}/${u}/composer/index?lang=en_US&format=&__ssuMode=true#website`;
  }

  function buildAlertBannerHtmlCode(hrefVal, cdnUrl) {
    const cleanHref = String(hrefVal || '/new-inventory/index.htm').trim() || '/new-inventory/index.htm';
    const cleanImg = String(cdnUrl || '').trim();
    if (!cleanImg) {
      return '<!-- Sube primero este Alert Banner a Media Library para obtener su URL https://images.dealer.com/... -->';
    }
    return `<center><a href="${cleanHref}"><img src="${cleanImg}"></a></center>`;
  }

  async function uploadPendingLocalAlertBanners() {
    const pending = autoState.alertBanners.filter((a) => !a.cdnUrl && a.file);
    if (!pending.length) return;

    await checkDdcSession(true);
    const sess = autoState.ddcSession;
    const siteId = el.ddcSiteIdInput.value.trim() || (sess && sess.siteId) || '';
    if (!autoState.bridgeInstalled || !sess || !sess.connected || !siteId) {
      throw new Error('Conecta una pestaña activa de DDC para subir los Alert Banners a Media Library.');
    }

    const targetFolderId = await resolveDestinationFolderId(siteId);
    const btn = el.uploadAlertBannersToMediaBtn;
    const origLabel = btn ? btn.textContent : '';
    if (btn) btn.disabled = true;

    try {
      for (let i = 0; i < pending.length; i++) {
        const ab = pending[i];
        if (btn) btn.textContent = `☁️ Subiendo ${i + 1}/${pending.length}...`;
        const b64 = await blobToBase64(ab.file);
        const upRes = await callDdcBridge(
          'UPLOAD_IMAGE',
          {
            tabId: sess.tabId,
            siteId,
            operator: sess.operator,
            folderId: targetFolderId,
            filename: ab.name,
            mimeType: ab.file.type || 'image/jpeg',
            base64Data: b64
          },
          90000
        );
        ab.cdnUrl = upRes.cdnUrl;
        ab.thumbUrl = upRes.cdnUrl;
      }
      renderAlertBannerSection();
      toast(`✅ ${pending.length} Alert Banner(s) subidos a Media Library con código HTML listo.`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    }
  }

  async function copyTextToClipboard(text, btnEl, successLabel = '✅ ¡Copiado!') {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btnEl) {
      const prev = btnEl.innerHTML;
      btnEl.textContent = successLabel;
      setTimeout(() => { btnEl.innerHTML = prev; }, 1600);
    }
    toast('Código copiado al portapapeles');
  }

  function renderAlertBannerSection() {
    if (!el.alertBannerSection) return;
    const hasAlerts = autoState.alertGroups.length > 0 && autoState.alertBanners.length > 0;
    el.alertBannerSection.classList.toggle('hidden', !hasAlerts);
    if (!hasAlerts) return;

    const { siteId, userId } = resolveComposerSiteAndUser();
    el.composerSiteIdLabel.textContent = siteId;
    el.openComposerLinkBtn.href = buildComposerUrl(siteId, userId);

    const hasPendingLocalUpload = autoState.alertBanners.some((a) => !a.cdnUrl && a.file);
    el.uploadAlertBannersToMediaBtn.classList.toggle('hidden', !hasPendingLocalUpload);

    el.alertBannerGroupsContainer.innerHTML = '';

    for (const grp of autoState.alertGroups) {
      const card = document.createElement('div');
      card.className = 'alert-group-card';

      const hrefBar = document.createElement('div');
      hrefBar.className = 'alert-href-bar';
      hrefBar.innerHTML = `
        <div class="alert-href-input-wrap">
          <label>🔗 URL Destino del Alert Banner (href) ${autoState.alertGroups.length > 1 ? `— ${escapeHtml(grp.stem)}` : ''}</label>
          <input type="text" class="alert-href-input" value="${escapeHtml(grp.href)}" placeholder="/new-inventory/index.htm o ruta custom ej. /new-chevy/suvs-edgefield-sc.htm" spellcheck="false" />
        </div>
        <div class="alert-href-quick-btns">
          <button type="button" class="btn-mini" data-quickhref="/new-inventory/index.htm">New Inventory</button>
          <button type="button" class="btn-mini" data-quickhref="/used-inventory/index.htm">Used Inventory</button>
          <button type="button" class="btn-mini" data-relhref="1" title="Si pegaste un dominio completo https://..., extrae únicamente la ruta /...">Usar ruta relativa (/...)</button>
        </div>
      `;

      const snippetsGrid = document.createElement('div');
      snippetsGrid.className = 'alert-snippets-grid';

      const roleConfigs = [
        { role: 'desktop', prop: 'desktopId', label: '🖥 Desktop Alert Banner (BN_A / AB)', expectedDim: '2000 × 60 px' },
        { role: 'mobile', prop: 'mobileId', label: '📱 Mobile Alert Banner (BN_M)', expectedDim: '600 × 100 px' }
      ];

      const codeTextareas = {};

      for (const rc of roleConfigs) {
        const asset = autoState.alertBanners.find((a) => a.id === grp[rc.prop]) || null;
        const hasCdn = Boolean(asset && asset.cdnUrl);

        const box = document.createElement('div');
        box.className = 'alert-snippet-box' + (hasCdn ? ' ready' : '');

        const top = document.createElement('div');
        top.className = 'alert-snippet-top';
        top.innerHTML = `
          <span class="alert-role-title">${rc.label}</span>
          <span class="alert-dim-tag">${asset ? `${asset.origW}×${asset.origH} px` : rc.expectedDim}</span>
        `;

        const preview = document.createElement('div');
        preview.className = 'alert-preview-well';
        if (asset && (asset.cdnUrl || asset.objectUrl || asset.thumbUrl)) {
          const img = document.createElement('img');
          img.src = asset.cdnUrl || asset.objectUrl || asset.thumbUrl;
          img.alt = asset.name;
          preview.appendChild(img);

          const loupeBtn = document.createElement('button');
          loupeBtn.type = 'button';
          loupeBtn.className = 'slot-loupe-btn';
          loupeBtn.textContent = '🔍 Lupa';
          loupeBtn.addEventListener('click', () => {
            el.loupeFullImg.src = asset.cdnUrl || asset.objectUrl;
            el.imageLoupeModal.classList.remove('hidden');
          });
          preview.appendChild(loupeBtn);
        } else {
          const empty = document.createElement('span');
          empty.className = 'slot-empty-placeholder';
          empty.textContent = `Sin imagen ${rc.expectedDim} asignada`;
          preview.appendChild(empty);
        }

        // Asset selector dropdown
        const sel = document.createElement('select');
        sel.className = 'slot-select';
        const noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = `— Sin ${rc.role === 'desktop' ? 'Desktop (2000×60)' : 'Mobile (600×100)'} —`;
        sel.appendChild(noneOpt);
        for (const abItem of autoState.alertBanners) {
          const opt = document.createElement('option');
          opt.value = String(abItem.id);
          opt.textContent = `${abItem.name} (${abItem.origW}×${abItem.origH})${abItem.cdnUrl ? ' • ☁️ Media Lib' : ' • Local'}`;
          if (asset && abItem.id === asset.id) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => {
          grp[rc.prop] = sel.value ? Number(sel.value) : null;
          renderAlertBannerSection();
        });

        const codeArea = document.createElement('textarea');
        codeArea.className = 'alert-code-textarea';
        codeArea.readOnly = true;
        codeArea.rows = 2;
        codeArea.value = asset
          ? buildAlertBannerHtmlCode(grp.href, asset.cdnUrl)
          : `<!-- No se detectó imagen para ${rc.label} -->`;
        codeArea.addEventListener('click', () => codeArea.select());
        codeTextareas[rc.role] = { textarea: codeArea, getAsset: () => autoState.alertBanners.find((a) => a.id === grp[rc.prop]) || null };

        const copyRow = document.createElement('div');
        copyRow.className = 'alert-copy-row';

        const copyHtmlBtn = document.createElement('button');
        copyHtmlBtn.type = 'button';
        copyHtmlBtn.className = 'btn-copy-green';
        copyHtmlBtn.disabled = !hasCdn;
        copyHtmlBtn.innerHTML = `📋 Copiar HTML ${rc.role === 'desktop' ? 'Desktop' : 'Mobile'}`;
        copyHtmlBtn.addEventListener('click', () => {
          copyTextToClipboard(codeArea.value, copyHtmlBtn);
        });

        const copyImgOnlyBtn = document.createElement('button');
        copyImgOnlyBtn.type = 'button';
        copyImgOnlyBtn.className = 'btn-mini';
        copyImgOnlyBtn.disabled = !hasCdn;
        copyImgOnlyBtn.title = 'Copiar únicamente el link directo de la imagen en Media Library';
        copyImgOnlyBtn.textContent = '🔗 Solo IMG';
        copyImgOnlyBtn.addEventListener('click', () => {
          if (asset && asset.cdnUrl) copyTextToClipboard(asset.cdnUrl, copyImgOnlyBtn, '✅ URL');
        });

        copyRow.appendChild(copyHtmlBtn);
        copyRow.appendChild(copyImgOnlyBtn);

        box.appendChild(top);
        box.appendChild(preview);
        box.appendChild(sel);
        box.appendChild(codeArea);
        box.appendChild(copyRow);
        snippetsGrid.appendChild(box);
      }

      const refreshSnippetsLive = () => {
        for (const entry of Object.values(codeTextareas)) {
          const curAsset = entry.getAsset();
          entry.textarea.value = curAsset
            ? buildAlertBannerHtmlCode(grp.href, curAsset.cdnUrl)
            : entry.textarea.value;
        }
      };

      const hrefInput = hrefBar.querySelector('.alert-href-input');
      hrefInput.addEventListener('input', () => {
        grp.href = hrefInput.value;
        refreshSnippetsLive();
      });

      hrefBar.querySelectorAll('[data-quickhref]').forEach((qBtn) => {
        qBtn.addEventListener('click', () => {
          grp.href = qBtn.dataset.quickhref;
          hrefInput.value = grp.href;
          refreshSnippetsLive();
        });
      });

      const relBtn = hrefBar.querySelector('[data-relhref]');
      relBtn.addEventListener('click', () => {
        grp.href = normalizeHrefToRelativeIfSameSite(hrefInput.value) || '/new-inventory/index.htm';
        hrefInput.value = grp.href;
        refreshSnippetsLive();
      });

      card.appendChild(hrefBar);
      card.appendChild(snippetsGrid);
      el.alertBannerGroupsContainer.appendChild(card);
    }
  }

  // =========================================================================
  // ORDERED MEDIA LIBRARY / LOADED ASSETS PREVIEW TRAY
  // =========================================================================
  function renderLoadedAssetsTray() {
    if (!el.loadedAssetsTraySection) return;
    const clusters = clusterLoadedImages();
    const studioItems = window.SpecialsStudio ? window.SpecialsStudio.getItems() : [];
    const alertCount = autoState.alertBanners.length;
    const ignoredCount = autoState.ignoredAssetNames.length;

    const shouldShow = studioItems.length > 0 || alertCount > 0 || ignoredCount > 0;
    el.loadedAssetsTraySection.classList.toggle('hidden', !shouldShow);
    if (!shouldShow) return;

    const remoteCount = studioItems.filter((i) => i.isRemoteMedia || i.existingCdnUrl).length;
    el.trayFolderBadge.textContent = autoState.assetsSourceLabel
      ? `📂 ${autoState.assetsSourceLabel}`
      : (remoteCount > 0 ? '📂 Assets de Media Library' : '💻 Imágenes Locales Cargadas');

    el.trayStatsPills.innerHTML = '';

    if (studioItems.length > 0) {
      const spPill = document.createElement('span');
      spPill.className = 'tray-pill specials';
      spPill.textContent = `🖼️ ${studioItems.length} Specials en ${clusters.length} ${clusters.length === 1 ? 'grupo' : 'grupos'}${remoteCount === studioItems.length ? ' (☁️ Sin re-subir)' : ''}`;
      el.trayStatsPills.appendChild(spPill);
    }

    if (alertCount > 0) {
      const abPill = document.createElement('span');
      abPill.className = 'tray-pill alerts';
      abPill.title = 'Ir a la sección verde de Alert Banner abajo';
      abPill.textContent = `🟢 ${alertCount} Alert Banner (Ver abajo ↓)`;
      abPill.addEventListener('click', () => {
        el.alertBannerSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      el.trayStatsPills.appendChild(abPill);
    }

    if (ignoredCount > 0) {
      const igPill = document.createElement('span');
      igPill.className = 'tray-pill ignored';
      igPill.textContent = `🚫 ${ignoredCount} PMAX / Display Ads ignorados`;
      el.trayStatsPills.appendChild(igPill);
    }

    el.toggleIgnoredAssetsBtn.classList.toggle('hidden', ignoredCount === 0);
    el.toggleIgnoredAssetsBtn.textContent = autoState.showIgnoredDrawer ? 'Ocultar ignorados' : 'Ver ignorados';
    el.ignoredAssetsDrawer.classList.toggle('hidden', !autoState.showIgnoredDrawer || ignoredCount === 0);
    if (autoState.showIgnoredDrawer && ignoredCount > 0) {
      el.ignoredAssetsDrawer.innerHTML =
        `<strong>Archivos omitidos automáticamente (${ignoredCount}):</strong><br>` +
        autoState.ignoredAssetNames.map((n) => `<code>${escapeHtml(n)}</code>`).join(' • ');
    }

    const isCollapsed = autoState.assetsTrayCollapsed !== null
      ? autoState.assetsTrayCollapsed
      : autoState.campaigns.length > 0;

    el.loadedAssetsClustersGrid.classList.toggle('hidden', isCollapsed || clusters.length === 0);
    el.toggleAssetsTrayBodyBtn.classList.toggle('hidden', clusters.length === 0);
    el.toggleAssetsTrayBodyBtn.textContent = isCollapsed
      ? `▾ Ver ${clusters.length} grupos ordenados`
      : '▴ Ocultar vista previa';

    if (!isCollapsed && clusters.length > 0) {
      el.loadedAssetsClustersGrid.innerHTML = '';
      const shortSlotNames = {
        tall_horizontal: 'SL (2000×500)',
        short_vertical: 'SL_M (600×450)',
        tall_vertical: 'SRP (600×1067)',
        short_horizontal: 'BN (2000×200)'
      };

      for (const cl of clusters) {
        const box = document.createElement('div');
        box.className = 'asset-cluster-mini-card';

        const allCloud = cl.entries.every((e) => e.item.isRemoteMedia || e.item.existingCdnUrl);
        box.innerHTML = `
          <div class="cluster-mini-top">
            <h4 class="cluster-mini-title">${escapeHtml(cl.stem)}</h4>
            <span class="cluster-mini-count">${cl.entries.length} ${cl.entries.length === 1 ? 'img' : 'imgs'}${allCloud ? ' • ☁️ Lista' : ''}</span>
          </div>
        `;

        const thumbsRow = document.createElement('div');
        thumbsRow.className = 'cluster-mini-thumbs';

        for (const entry of cl.entries) {
          const slotDiv = document.createElement('div');
          slotDiv.className = 'cluster-mini-slot';
          slotDiv.title = `${entry.item.name} — Clic para ampliar`;
          const previewSrc = window.SpecialsStudio.getPreviewDataUrl(entry.item);
          slotDiv.innerHTML = `
            <img src="${escapeHtml(previewSrc)}" alt="${escapeHtml(entry.item.name)}" loading="lazy" />
            <span>${escapeHtml(shortSlotNames[entry.slotKey] || entry.slotKey)}</span>
          `;
          slotDiv.addEventListener('click', () => {
            el.loupeFullImg.src = entry.item.existingCdnUrl || entry.item.objectUrl;
            el.imageLoupeModal.classList.remove('hidden');
          });
          thumbsRow.appendChild(slotDiv);
        }

        box.appendChild(thumbsRow);
        el.loadedAssetsClustersGrid.appendChild(box);
      }
    }
  }

  // =========================================================================
  // CAMPAIGN CARDS UI RENDERING
  // =========================================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function countCampaignsNeedingUpload(campaignsList) {
    const studioItems = window.SpecialsStudio ? window.SpecialsStudio.getItems() : [];
    let uploadSlots = 0;
    for (const camp of campaignsList) {
      for (const [sKey, slotState] of Object.entries(camp.slots)) {
        if (!slotState.enabled || !slotState.itemId) continue;
        const item = studioItems.find((it) => it.id === slotState.itemId);
        const sDef = DDC_SLOTS[sKey];
        if (item && !window.SpecialsStudio.canReuseExistingCdnUrl(item, sDef.w, sDef.h) && !slotState.uploadedCdnUrl) {
          uploadSlots++;
        }
      }
    }
    return uploadSlots;
  }

  function updateCampaignCounters() {
    const total = autoState.campaigns.length;
    const selectedCamps = autoState.campaigns.filter((c) => c.selected);
    const selectedCount = selectedCamps.length;
    el.campaignCountBadge.textContent = String(total);
    el.publishSelectedCampaignsBtn.disabled = selectedCount === 0 || autoState.publishing;
    el.clearCampaignsBtn.classList.toggle('hidden', total === 0);

    const uploadSlots = countCampaignsNeedingUpload(selectedCamps);
    if (selectedCount > 0 && uploadSlots === 0) {
      el.publishSelectedCampaignsBtn.innerHTML = `⚡ Publicar Directo en DDC (<span id="publishSelectedCount">${selectedCount}</span>) — Sin Subir`;
    } else {
      el.publishSelectedCampaignsBtn.innerHTML = `🚀 Subir y Publicar en DDC (<span id="publishSelectedCount">${selectedCount}</span>)`;
    }
  }

  function renderCampaignCards() {
    updateCampaignCounters();
    renderLoadedAssetsTray();
    renderAlertBannerSection();
    el.campaignsListContainer.innerHTML = '';

    const studioItems = window.SpecialsStudio ? window.SpecialsStudio.getItems() : [];

    for (const camp of autoState.campaigns) {
      const card = document.createElement('article');
      card.className =
        'campaign-card' +
        (camp.status === 'published' ? ' published' : '') +
        (!camp.selected ? ' disabled-card' : '');

      // HEADER
      const header = document.createElement('div');
      header.className = 'campaign-card-header';

      const hLeft = document.createElement('div');
      hLeft.className = 'campaign-header-left';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = camp.selected;
      chk.title = 'Incluir este Campaign al publicar';
      chk.addEventListener('change', () => {
        camp.selected = chk.checked;
        card.classList.toggle('disabled-card', !camp.selected);
        updateCampaignCounters();
      });

      const badge = document.createElement('span');
      badge.className = 'campaign-slot-badge';
      badge.textContent = camp.slotLabel;

      const hTitle = document.createElement('h3');
      hTitle.className = 'campaign-header-title';
      hTitle.textContent = camp.title || '(Sin título)';

      const statusPill = document.createElement('span');
      const stClass =
        camp.status === 'published' ? ' ok' : camp.status === 'error' ? ' err' : camp.status === 'working' ? ' working' : '';
      statusPill.className = 'campaign-status-pill' + stClass;
      statusPill.textContent = camp.statusText;

      hLeft.appendChild(chk);
      hLeft.appendChild(badge);
      hLeft.appendChild(hTitle);
      hLeft.appendChild(statusPill);

      const hRight = document.createElement('div');
      hRight.className = 'campaign-header-right';

      const typeSelect = document.createElement('select');
      typeSelect.className = 'grouping-select';
      typeSelect.innerHTML = `
        <option value="VEHICLE" ${camp.promoType === 'VEHICLE' ? 'selected' : ''}>Tipo: Vehicle</option>
        <option value="EVENT" ${camp.promoType === 'EVENT' ? 'selected' : ''}>Tipo: Event (Sin reglas)</option>
      `;
      typeSelect.addEventListener('change', () => {
        camp.promoType = typeSelect.value;
        renderCampaignCards();
      });

      const pubOneBtn = document.createElement('button');
      pubOneBtn.type = 'button';
      pubOneBtn.className = 'btn-mini';
      pubOneBtn.disabled = autoState.publishing;
      pubOneBtn.textContent = camp.status === 'published' ? '↻ Republicar Copia' : '🚀 Publicar Solo Este';
      pubOneBtn.addEventListener('click', () => publishCampaignsBatch([camp]));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-mini';
      delBtn.textContent = '✕';
      delBtn.title = 'Eliminar Campaign de la lista';
      delBtn.addEventListener('click', () => {
        autoState.campaigns = autoState.campaigns.filter((c) => c.id !== camp.id);
        renderCampaignCards();
      });

      hRight.appendChild(typeSelect);
      hRight.appendChild(pubOneBtn);
      hRight.appendChild(delBtn);

      header.appendChild(hLeft);
      header.appendChild(hRight);

      // BODY: LEFT (4 Asset Slots) + RIGHT (Form Fields & Vehicle Rules)
      const body = document.createElement('div');
      body.className = 'campaign-card-body';

      // LEFT: 4 ASSET SLOTS
      const assetsGrid = document.createElement('div');
      assetsGrid.className = 'campaign-assets-grid';

      for (const sDef of Object.values(DDC_SLOTS)) {
        const slotState = camp.slots[sDef.key];
        const assignedItem = studioItems.find((it) => it.id === slotState.itemId) || null;
        if (!assignedItem && slotState.itemId !== null) {
          slotState.itemId = null;
        }
        const isSlotActive = Boolean(slotState.enabled && assignedItem);

        const box = document.createElement('div');
        box.className = 'asset-slot-box' + (isSlotActive ? ' slot-active' : '');

        const top = document.createElement('div');
        top.className = 'slot-box-top';
        const isCloudReady = Boolean(assignedItem && (assignedItem.isRemoteMedia || assignedItem.existingCdnUrl || slotState.uploadedCdnUrl));
        top.innerHTML = `
          <label class="inline-check" style="font-weight:700;color:var(--text-primary)">
            <input type="checkbox" class="slot-enable-cb" ${slotState.enabled ? 'checked' : ''} />
            <span class="slot-box-name">${sDef.title.split(' (')[0]}</span>
          </label>
          ${isCloudReady ? '<span class="slot-cloud-tag" title="Ya existe en Media Library — 0s de subida">☁️ Media Lib</span>' : `<span class="slot-box-dim">${sDef.dimLabel}</span>`}
        `;
        top.querySelector('.slot-enable-cb').addEventListener('change', (e) => {
          slotState.enabled = e.target.checked;
          box.classList.toggle('slot-active', Boolean(slotState.enabled && slotState.itemId));
        });

        const well = document.createElement('div');
        well.className = 'slot-thumb-well';
        if (assignedItem) {
          const thumbImg = document.createElement('img');
          thumbImg.src = window.SpecialsStudio.getPreviewDataUrl(assignedItem, sDef.w, sDef.h);
          thumbImg.alt = assignedItem.name;
          well.appendChild(thumbImg);

          const loupeBtn = document.createElement('button');
          loupeBtn.type = 'button';
          loupeBtn.className = 'slot-loupe-btn';
          loupeBtn.title = 'Ampliar imagen original para leer fechas o letra chica';
          loupeBtn.textContent = '🔍 Lupa';
          loupeBtn.addEventListener('click', () => {
            el.loupeFullImg.src = assignedItem.existingCdnUrl || assignedItem.objectUrl;
            el.imageLoupeModal.classList.remove('hidden');
          });
          well.appendChild(loupeBtn);
        } else {
          const empty = document.createElement('span');
          empty.className = 'slot-empty-placeholder';
          empty.textContent = slotState.enabled ? '⚠️ Activo sin imagen (elige abajo)' : 'Omitido en este Special';
          well.appendChild(empty);
        }

        const imgSelect = document.createElement('select');
        imgSelect.className = 'slot-select';
        const noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = '— Sin imagen asignada —';
        imgSelect.appendChild(noneOpt);

        for (const it of studioItems) {
          const opt = document.createElement('option');
          opt.value = String(it.id);
          opt.textContent = `${it.name} (${it.origW}×${it.origH})`;
          if (it.id === slotState.itemId) opt.selected = true;
          imgSelect.appendChild(opt);
        }

        imgSelect.addEventListener('change', () => {
          const val = imgSelect.value ? Number(imgSelect.value) : null;
          slotState.itemId = val;
          slotState.enabled = val !== null;
          slotState.uploadedCdnUrl = '';
          renderCampaignCards();
        });

        // Placement pills checkboxes
        const pChecks = document.createElement('div');
        pChecks.className = 'slot-placements-checks';
        const placementDefs = getPlacementCheckboxDefs(sDef.key);
        for (const pDef of placementDefs) {
          const lbl = document.createElement('label');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = Boolean(slotState.placements[pDef.prop]);
          cb.addEventListener('change', () => {
            slotState.placements[pDef.prop] = cb.checked;
          });
          lbl.appendChild(cb);
          lbl.appendChild(document.createTextNode(pDef.label));
          pChecks.appendChild(lbl);
        }

        box.appendChild(top);
        box.appendChild(well);
        box.appendChild(imgSelect);
        box.appendChild(pChecks);
        assetsGrid.appendChild(box);
      }

      // RIGHT: FORM FIELDS & VEHICLE INVENTORY RULES
      const fieldsCol = document.createElement('div');
      fieldsCol.className = 'campaign-fields-col';

      // Row 1: Title & Description
      const row1 = document.createElement('div');
      row1.className = 'campaign-form-grid-2';
      row1.innerHTML = `
        <div class="c-field">
          <label>Title (Headline)</label>
          <input type="text" data-k="title" value="${escapeHtml(camp.title)}" placeholder="ej. 2026 GMC Sierra 1500" />
        </div>
        <div class="c-field">
          <label>Description (Offer)</label>
          <input type="text" data-k="description" value="${escapeHtml(camp.description)}" placeholder="ej. Finance for 0% APR for 5 Years" />
        </div>
      `;

      // Row 2: Additional Details (Body)
      const row2 = document.createElement('div');
      row2.className = 'c-field';
      row2.innerHTML = `
        <label>Details (Body — Opcional)</label>
        <input type="text" data-k="details" value="${escapeHtml(camp.details)}" placeholder="ej. Plus, $2,000 Purchase Allowance..." />
      `;

      // Row 3: CTA Text, Destination Link, End Date
      const row3 = document.createElement('div');
      row3.className = 'campaign-form-grid-3';
      row3.innerHTML = `
        <div class="c-field">
          <label>CTA Text (o código DDC)</label>
          <input type="text" data-k="ctaLabel" list="ddcCtaSuggestions" value="${escapeHtml(camp.ctaLabel)}" placeholder="SHOP_NOW o texto libre" />
        </div>
        <div class="c-field">
          <label>Destination Link (URL o LEAD)</label>
          <input type="text" data-k="destinationUrl" value="${escapeHtml(camp.destinationUrl)}" placeholder="/new-inventory/index.htm?promotionId=[promotionId]" />
        </div>
        <div class="c-field">
          <label>End Date</label>
          <input type="date" data-k="endDate" value="${escapeHtml(camp.endDate)}" />
        </div>
      `;

      // Row 4: Vehicle Inventory Rules (when promoType === 'VEHICLE')
      let rulesBar = null;
      if (camp.promoType === 'VEHICLE') {
        rulesBar = document.createElement('div');
        rulesBar.className = 'vehicle-rules-bar';

        const makeOptionsHtml = ['<option value="">— Cualquier Marca —</option>']
          .concat(
            autoState.ddcMakes.map(
              (mk) => `<option value="${escapeHtml(mk)}" ${mk.toLowerCase() === (camp.make || '').toLowerCase() ? 'selected' : ''}>${escapeHtml(mk)}</option>`
            )
          )
          .join('');

        const modelsForCurrentMake = camp.make ? (autoState.ddcModelsByMake[camp.make] || BUILTIN_CATALOG[camp.make] || []) : [];
        const datalistId = `models_dl_${camp.id}`;
        const modelDatalistHtml = modelsForCurrentMake.map((m) => `<option value="${escapeHtml(m)}"></option>`).join('');

        rulesBar.innerHTML = `
          <div class="c-field">
            <label>Condition</label>
            <select data-k="condition">
              <option value="new" ${camp.condition === 'new' ? 'selected' : ''}>New</option>
              <option value="used" ${camp.condition === 'used' ? 'selected' : ''}>Used</option>
              <option value="certified" ${camp.condition === 'certified' ? 'selected' : ''}>Certified</option>
            </select>
          </div>
          <div class="c-field">
            <label>Year (Opc.)</label>
            <input type="number" data-k="year" value="${escapeHtml(camp.year)}" placeholder="Todos" min="2015" max="2032" />
          </div>
          <div class="c-field">
            <label>Make (Regla DDC)</label>
            <select data-k="make">${makeOptionsHtml}</select>
          </div>
          <div class="c-field">
            <label>Model (Sierra HD → Sierra 2500 HD)</label>
            <input type="text" data-k="model" list="${datalistId}" value="${escapeHtml(camp.model)}" placeholder="Todos los modelos" />
            <datalist id="${datalistId}">${modelDatalistHtml}</datalist>
          </div>
        `;
      }

      // Row 5: Disclaimer
      const row5 = document.createElement('div');
      row5.className = 'c-field';
      row5.innerHTML = `
        <label>Disclaimer</label>
        <textarea data-k="disclaimer" rows="2" placeholder="Texto legal / disclaimer del Special...">${escapeHtml(camp.disclaimer)}</textarea>
      `;

      fieldsCol.appendChild(row1);
      fieldsCol.appendChild(row2);
      fieldsCol.appendChild(row3);
      if (rulesBar) fieldsCol.appendChild(rulesBar);
      fieldsCol.appendChild(row5);

      // Bind field inputs cleanly back to `camp` state
      fieldsCol.querySelectorAll('[data-k]').forEach((inp) => {
        const key = inp.dataset.k;
        inp.addEventListener('input', async () => {
          camp[key] = inp.value;
          if (key === 'title') {
            hTitle.textContent = camp.title || '(Sin título)';
          }
          if (key === 'make' && camp.make) {
            await ensureModelsLoadedForMake(camp.make);
            renderCampaignCards();
          }
        });
      });

      body.appendChild(assetsGrid);
      body.appendChild(fieldsCol);

      card.appendChild(header);
      card.appendChild(body);
      el.campaignsListContainer.appendChild(card);
    }
  }

  function getPlacementCheckboxDefs(slotKey) {
    if (slotKey === 'short_vertical') {
      return [
        { prop: 'desktop_coupon', label: 'Desk: Coupon' },
        { prop: 'mobile_coupon', label: 'Mob: Coupon' },
        { prop: 'mobile_slide', label: 'Mob: Slide' }
      ];
    }
    if (slotKey === 'tall_horizontal') {
      return [{ prop: 'desktop_slide', label: 'Desk: Slide' }];
    }
    if (slotKey === 'tall_vertical') {
      return [
        { prop: 'desktop_coupon', label: 'Desk: Coupon' },
        { prop: 'desktop_srp', label: 'Desk: Grid SRP' },
        { prop: 'mobile_coupon', label: 'Mob: Coupon' },
        { prop: 'mobile_srp', label: 'Mob: SRP' }
      ];
    }
    return [
      { prop: 'desktop_slide', label: 'Desk: Slide' },
      { prop: 'desktop_srp', label: 'Desk: List SRP' }
    ];
  }

  // =========================================================================
  // PAYLOAD BUILDER & BATCH PUBLISHER TO DDC MEDIA LIBRARY + SPECIALS API v2
  // =========================================================================
  function buildDdcPromotionPayload(camp, siteId, operator, uploadedSlotUrls) {
    const startIso = el.globalStartDateInput.value || todayIsoDate();
    const endIso = camp.endDate || el.globalEndDateInput.value || defaultEndOfMonthIsoDate();

    const rawCta = (camp.ctaLabel || 'SHOP_NOW').trim();
    const destinationLabel = CTA_STANDARD_MAP[rawCta.toLowerCase()] || rawCta;

    let destUrl = (camp.destinationUrl || '').trim();
    if (!destUrl) {
      const inv = camp.condition === 'used' || camp.condition === 'certified' ? '/used-inventory/index.htm' : '/new-inventory/index.htm';
      destUrl = `${inv}?promotionId=[promotionId]`;
    }

    let ctaConfig;
    if (destUrl.toUpperCase() === 'LEAD') {
      destUrl = 'LEAD';
      ctaConfig = { type: 'LEAD', openInNewTab: false, dynamicParams: {} };
    } else if (/^https?:\/\//i.test(destUrl)) {
      ctaConfig = { type: 'EXTERNAL', openInNewTab: true, dynamicParams: {} };
    } else if (destUrl.includes('[promotionId]')) {
      ctaConfig = { type: 'INTERNAL', openInNewTab: false, dynamicParams: { '[promotionId]': ['promotionId'] } };
    } else {
      ctaConfig = { type: 'INTERNAL', openInNewTab: false, dynamicParams: {} };
    }

    // Build placement.en_US object ONLY for enabled slots
    const placementEnUs = {};
    let hasAnyCustomImage = false;

    for (const [sKey, slotState] of Object.entries(camp.slots)) {
      if (!slotState.enabled) continue;
      const assetUrl = uploadedSlotUrls[sKey] || '';
      if (assetUrl) hasAnyCustomImage = true;
      const p = slotState.placements;

      if (sKey === 'tall_horizontal') {
        placementEnUs.tall_horizontal = {
          customAsset: assetUrl,
          customAssetVideo: '',
          enabled: true,
          desktop: { slide: Boolean(p.desktop_slide) }
        };
      } else if (sKey === 'short_horizontal') {
        placementEnUs.short_horizontal = {
          customAsset: assetUrl,
          customAssetVideo: '',
          enabled: true,
          desktop: { slide: Boolean(p.desktop_slide), srp: Boolean(p.desktop_srp) }
        };
      } else if (sKey === 'tall_vertical') {
        placementEnUs.tall_vertical = {
          customAsset: assetUrl,
          customAssetVideo: '',
          enabled: true,
          desktop: { coupon: Boolean(p.desktop_coupon), srp: Boolean(p.desktop_srp) },
          mobile: { coupon: Boolean(p.mobile_coupon), srp: Boolean(p.mobile_srp) }
        };
      } else if (sKey === 'short_vertical') {
        placementEnUs.short_vertical = {
          customAsset: assetUrl,
          customAssetVideo: '',
          enabled: true,
          desktop: { coupon: Boolean(p.desktop_coupon) },
          mobile: { coupon: Boolean(p.mobile_coupon), slide: Boolean(p.mobile_slide) }
        };
      }
    }

    const payload = {
      accountId: siteId,
      enabledAppleWallet: false,
      createdBy: operator,
      lastUpdatedBy: operator,
      defaultLocale: 'en_US',
      destinationLabel,
      secondaryDestinationLabel: null,
      destinationUrl: destUrl,
      secondaryDestinationUrl: null,
      ctaConfig,
      secondaryCtaConfig: null,
      startDate: isoToStartEpochMs(startIso),
      startDateDisplay: isoToDisplayMmDdYyyy(startIso),
      endDate: isoToEndEpochMs(endIso),
      endDateDisplay: isoToDisplayMmDdYyyy(endIso),
      i18n: {
        en_US: {
          title: (camp.title || '').trim(),
          description: (camp.description || '').trim(),
          additionalDetails: (camp.details || '').trim(),
          disclaimer: (camp.disclaimer || '').trim()
        }
      },
      placement: {
        en_US: placementEnUs
      },
      tags: [],
      type: camp.promoType,
      emphasizedType: 'DESCRIPTION',
      metadata: {
        visibleByDefault: true,
        tracking: { recordId: '' }
      },
      showExpirationChip: el.globalExpChipSelect.value || 'NONE',
      lastUpdated: new Date().toISOString()
    };

    if (camp.promoType === 'VEHICLE') {
      const ruleClause = [
        { field: 'CONDITION', operator: 'eq', value: camp.condition || 'new' }
      ];
      const yr = parseInt(camp.year, 10);
      if (Number.isFinite(yr) && yr >= 2015 && yr <= 2035) {
        ruleClause.push({ field: 'YEAR', operator: 'range', value: { min: yr, max: yr } });
      }
      if (camp.make && camp.make.trim()) {
        ruleClause.push({ field: 'MAKE', operator: 'eq', value: camp.make.trim() });
      }
      if (camp.model && camp.model.trim()) {
        ruleClause.push({ field: 'MODEL', operator: 'eq', value: camp.model.trim() });
      }
      payload.rules = [ruleClause];
    }

    return { payload, hasAnyCustomImage };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => reject(new Error('No se pudo leer el Blob procesado.'));
      reader.readAsDataURL(blob);
    });
  }

  async function resolveDestinationFolderId(siteId) {
    if (!autoState.selectedFolder) {
      throw new Error('Primero elige una carpeta de Media Library usando el botón "📁 Elegir carpeta en Media Library...".');
    }

    const subName = el.newSubfolderNameInput.value.trim();
    if (!subName) {
      return autoState.selectedFolder.id;
    }

    // Check if subfolder already exists inside selectedFolder in our loaded folderTree
    const findNodeById = (nodes, targetId) => {
      for (const n of nodes) {
        if (n.id === targetId) return n;
        if (n.children) {
          const found = findNodeById(n.children, targetId);
          if (found) return found;
        }
      }
      return null;
    };

    const parentNode = findNodeById(autoState.folderTree, autoState.selectedFolder.id);
    if (parentNode && Array.isArray(parentNode.children)) {
      const existingChild = parentNode.children.find((c) => c.label.trim().toLowerCase() === subName.toLowerCase());
      if (existingChild && existingChild.id) {
        return existingChild.id;
      }
    }

    // Create the subfolder via API
    const created = await callDdcBridge('CREATE_FOLDER', {
      tabId: autoState.ddcSession.tabId,
      siteId,
      parentId: autoState.selectedFolder.id,
      libraryName: subName
    });

    // Select newly created folder so subsequent batches reuse it without re-creating
    const newPath = `${autoState.selectedFolder.path} › ${subName}`;
    autoState.selectedFolder = { id: created.folderId, label: subName, path: newPath };
    el.selectedFolderPathText.textContent = newPath;
    el.newSubfolderNameInput.value = '';
    return created.folderId;
  }

  async function publishCampaignsBatch(targetCampaigns) {
    if (!targetCampaigns.length || autoState.publishing) return;

    await checkDdcSession(true);
    if (!autoState.bridgeInstalled) {
      toast('Instala primero la Extensión Puente DDC (.ZIP) para publicar en DDC.');
      return;
    }
    const sess = autoState.ddcSession;
    const siteId = el.ddcSiteIdInput.value.trim() || (sess && sess.siteId) || '';
    if (!sess || !sess.connected || !siteId) {
      toast('Conecta una pestaña activa y logueada de apps.dealercenter.coxautoinc.com.');
      return;
    }

    // Check if any campaign requires uploading local images
    const studioItems = window.SpecialsStudio.getItems();
    let needsMediaUpload = false;
    for (const camp of targetCampaigns) {
      for (const [sKey, slotState] of Object.entries(camp.slots)) {
        if (!slotState.enabled || !slotState.itemId) continue;
        const item = studioItems.find((it) => it.id === slotState.itemId);
        const sDef = DDC_SLOTS[sKey];
        if (item && !window.SpecialsStudio.canReuseExistingCdnUrl(item, sDef.w, sDef.h) && !slotState.uploadedCdnUrl) {
          needsMediaUpload = true;
        }
      }
    }

    const pendingLocalAlerts = autoState.alertBanners.filter((a) => !a.cdnUrl && a.file);
    if (pendingLocalAlerts.length) {
      needsMediaUpload = true;
    }

    autoState.publishing = true;
    updateCampaignCounters();
    el.ddcPublishProgressBanner.classList.remove('hidden');

    // Cache uploaded (itemId + WxH) within this run so shared images across campaigns upload only once
    const runUploadCache = new Map();
    let publishedOk = 0;

    try {
      let targetFolderId = null;
      if (needsMediaUpload) {
        el.ddcPublishProgressText.textContent = 'Verificando carpeta destino en Media Library...';
        targetFolderId = await resolveDestinationFolderId(siteId);
      }

      if (pendingLocalAlerts.length && targetFolderId) {
        for (let ai = 0; ai < pendingLocalAlerts.length; ai++) {
          const ab = pendingLocalAlerts[ai];
          el.ddcPublishProgressText.textContent = `Subiendo Alert Banner ${ai + 1}/${pendingLocalAlerts.length} (${ab.name}) a Media Library...`;
          const b64 = await blobToBase64(ab.file);
          const upRes = await callDdcBridge(
            'UPLOAD_IMAGE',
            {
              tabId: sess.tabId,
              siteId,
              operator: sess.operator,
              folderId: targetFolderId,
              filename: ab.name,
              mimeType: ab.file.type || 'image/jpeg',
              base64Data: b64
            },
            90000
          );
          ab.cdnUrl = upRes.cdnUrl;
          ab.thumbUrl = upRes.cdnUrl;
        }
        renderAlertBannerSection();
      }

      for (let idx = 0; idx < targetCampaigns.length; idx++) {
        const camp = targetCampaigns[idx];
        camp.status = 'working';
        camp.statusText = 'Procesando assets...';
        renderCampaignCards();

        try {
          if (!camp.title.trim()) {
            throw new Error('El campo Title (Headline) es obligatorio.');
          }

          const uploadedSlotUrls = {};
          const { ext, mime } = window.SpecialsStudio.getExportMimeAndExt();

          for (const [sKey, slotState] of Object.entries(camp.slots)) {
            if (!slotState.enabled) continue;
            const sDef = DDC_SLOTS[sKey];
            const item = studioItems.find((it) => it.id === slotState.itemId);
            if (!item) continue;

            if (slotState.uploadedCdnUrl) {
              uploadedSlotUrls[sKey] = slotState.uploadedCdnUrl;
              continue;
            }

            if (window.SpecialsStudio.canReuseExistingCdnUrl(item, sDef.w, sDef.h)) {
              uploadedSlotUrls[sKey] = item.existingCdnUrl;
              slotState.uploadedCdnUrl = item.existingCdnUrl;
              continue;
            }

            const cacheKey = `${item.id}_${sDef.w}x${sDef.h}`;
            if (runUploadCache.has(cacheKey)) {
              const cachedUrl = runUploadCache.get(cacheKey);
              uploadedSlotUrls[sKey] = cachedUrl;
              slotState.uploadedCdnUrl = cachedUrl;
              continue;
            }

            camp.statusText = `Subiendo ${sDef.w}×${sDef.h} a Media Library...`;
            el.ddcPublishProgressText.textContent = `[${idx + 1}/${targetCampaigns.length}] ${camp.slotLabel}: Subiendo ${item.baseName}_${sDef.w}x${sDef.h}.${ext}...`;
            renderCampaignCards();

            const blob = await window.SpecialsStudio.exportItemBlob(item, sDef.w, sDef.h);
            const b64 = await blobToBase64(blob);
            const outFilename = `${item.baseName}_${sDef.w}x${sDef.h}.${ext}`;

            const upRes = await callDdcBridge(
              'UPLOAD_IMAGE',
              {
                tabId: sess.tabId,
                siteId,
                operator: sess.operator,
                folderId: targetFolderId,
                filename: outFilename,
                mimeType: mime,
                base64Data: b64
              },
              90000
            );

            uploadedSlotUrls[sKey] = upRes.cdnUrl;
            slotState.uploadedCdnUrl = upRes.cdnUrl;
            runUploadCache.set(cacheKey, upRes.cdnUrl);
          }

          camp.statusText = 'Publicando Special en DDC...';
          el.ddcPublishProgressText.textContent = `[${idx + 1}/${targetCampaigns.length}] Publicando Special "${camp.title}"...`;
          renderCampaignCards();

          const { payload, hasAnyCustomImage } = buildDdcPromotionPayload(camp, siteId, sess.operator, uploadedSlotUrls);
          const createRes = await callDdcBridge(
            'CREATE_PROMOTION',
            {
              tabId: sess.tabId,
              siteId,
              operator: sess.operator,
              promotionPayload: payload,
              needsFallbackDesign: !hasAnyCustomImage
            },
            45000
          );

          camp.status = 'published';
          camp.publishedId = createRes.id || null;
          camp.statusText = createRes.id ? `✅ Publicado (ID: ${createRes.id.slice(-8)})` : '✅ Publicado';
          publishedOk++;
        } catch (campErr) {
          console.error('Error en campaign:', camp.slotLabel, campErr);
          camp.status = 'error';
          camp.statusText = `❌ ${campErr.message}`;
        }

        const pct = Math.round(((idx + 1) / targetCampaigns.length) * 100);
        el.ddcPublishProgressPct.textContent = `${pct}%`;
        el.ddcPublishProgressFill.style.width = `${pct}%`;
        renderCampaignCards();
      }

      toast(`Proceso finalizado: ${publishedOk} de ${targetCampaigns.length} Specials publicados en DDC.`);
    } catch (err) {
      console.error(err);
      toast(err.message);
    } finally {
      autoState.publishing = false;
      updateCampaignCounters();
      setTimeout(() => {
        el.ddcPublishProgressBanner.classList.add('hidden');
        el.ddcPublishProgressFill.style.width = '0%';
      }, 2400);
    }
  }

  // =========================================================================
  // VIEW SWITCHING & EVENT BINDINGS
  // =========================================================================
  function switchWorkspaceView(viewName) {
    autoState.activeView = viewName;
    const isCamp = viewName === 'campaigns';

    el.appShell.classList.toggle('campaigns-mode', isCamp);
    el.imagesTopbarActions.classList.toggle('hidden', isCamp);
    el.campaignsTopbarActions.classList.toggle('hidden', !isCamp);
    el.imagesWorkspaceView.classList.toggle('hidden', isCamp);
    el.campaignsWorkspaceView.classList.toggle('hidden', !isCamp);

    el.workspaceModeTabs.querySelectorAll('.main-mode-tab').forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (isCamp) {
      checkDdcSession(true);
      renderCampaignCards();
    }
  }

  async function loadExcelFile(file) {
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      toast('La librería SheetJS (XLSX) aún no terminó de cargar.');
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const parsed = parseExcelBriefWorkbook(wb, file.name);

      if (!parsed.campaigns.length && !(parsed.alertBriefHints && parsed.alertBriefHints.length)) {
        toast('No se detectaron columnas con Headline u Offer dentro del Excel.');
        return;
      }

      autoState.excelFilename = file.name;
      autoState.dealerName = parsed.dealer || autoState.dealerName;
      autoState.alertBriefHints = parsed.alertBriefHints || [];
      if (autoState.alertBanners.length) {
        rebuildAlertBannerGroups();
      }
      if (parsed.taskId) {
        autoState.detectedTaskId = parsed.taskId;
        if (!el.newSubfolderNameInput.value) el.newSubfolderNameInput.value = parsed.taskId;
      }
      autoState.campaigns = parsed.campaigns;

      // Sync global End Date input if first campaign extracted an End Date from Disclaimer
      const firstDetectedEnd = parsed.campaigns.map((c) => c.endDate).find(Boolean);
      if (firstDetectedEnd) {
        el.globalEndDateInput.value = firstDetectedEnd;
      }

      el.briefLoadedTitle.textContent = `✅ Brief cargado: ${file.name}${parsed.dealer ? ` (${parsed.dealer})` : ''}`;
      el.briefLoadedMeta.textContent = `${parsed.campaigns.length} Campaigns extraídos del documento. Revisa el emparejamiento de imágenes, reglas de vehículo y End Date antes de publicar.`;

      switchWorkspaceView('campaigns');
      pairImagesWithCampaigns();

      // Load official DDC models for any detected makes if connected
      const detectedMakes = new Set(parsed.campaigns.map((c) => c.make).filter(Boolean));
      for (const mk of detectedMakes) {
        await ensureModelsLoadedForMake(mk);
      }
      renderCampaignCards();
      toast(`Excel leído: ${parsed.campaigns.length} Campaigns listos`);
    } catch (err) {
      console.error(err);
      toast('No se pudo leer el archivo Excel: ' + err.message);
    }
  }

  function bindAutomationEvents() {
    el.globalStartDateInput.value = todayIsoDate();
    el.globalEndDateInput.value = defaultEndOfMonthIsoDate();

    el.workspaceModeTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.main-mode-tab');
      if (tab) switchWorkspaceView(tab.dataset.view);
    });

    el.goToCampaignsBtn.addEventListener('click', () => {
      switchWorkspaceView('campaigns');
      if (!autoState.campaigns.length && window.SpecialsStudio.getItems().length) {
        buildCampaignsFromImagesOnly();
      }
    });

    el.importFromMediaLibTopBtn.addEventListener('click', () => {
      openFolderExplorer();
    });

    if (el.loadMediaFolderTopBtn) {
      el.loadMediaFolderTopBtn.addEventListener('click', () => {
        openFolderExplorer();
      });
    }

    if (el.reloadSelectedFolderBtn) {
      el.reloadSelectedFolderBtn.addEventListener('click', () => {
        if (autoState.selectedFolder) {
          loadFolderAssetsDirect(autoState.selectedFolder, true);
        } else {
          openFolderExplorer();
        }
      });
    }

    if (el.toggleIgnoredAssetsBtn) {
      el.toggleIgnoredAssetsBtn.addEventListener('click', () => {
        autoState.showIgnoredDrawer = !autoState.showIgnoredDrawer;
        renderLoadedAssetsTray();
      });
    }

    if (el.toggleAssetsTrayBodyBtn) {
      el.toggleAssetsTrayBodyBtn.addEventListener('click', () => {
        const curCollapsed = autoState.assetsTrayCollapsed !== null
          ? autoState.assetsTrayCollapsed
          : autoState.campaigns.length > 0;
        autoState.assetsTrayCollapsed = !curCollapsed;
        renderLoadedAssetsTray();
      });
    }

    if (el.uploadAlertBannersToMediaBtn) {
      el.uploadAlertBannersToMediaBtn.addEventListener('click', async () => {
        try {
          await uploadPendingLocalAlertBanners();
        } catch (err) {
          toast(err.message);
        }
      });
    }

    el.uploadExcelBtn.addEventListener('click', () => el.excelFileInput.click());
    el.briefDropZone.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      el.excelFileInput.click();
    });

    el.excelFileInput.addEventListener('change', () => {
      if (el.excelFileInput.files && el.excelFileInput.files[0]) {
        loadExcelFile(el.excelFileInput.files[0]);
        el.excelFileInput.value = '';
      }
    });

    el.buildFromImagesOnlyBtn.addEventListener('click', buildCampaignsFromImagesOnly);

    el.addBlankCampaignBtn.addEventListener('click', () => {
      autoState.campaigns.push(
        createCampaignObject({
          slotLabel: `Manual ${autoState.campaigns.length + 1}`,
          title: ''
        })
      );
      renderCampaignCards();
    });

    el.clearCampaignsBtn.addEventListener('click', () => {
      autoState.campaigns = [];
      autoState.assetsTrayCollapsed = false;
      el.briefLoadedTitle.textContent = 'Arrastra aquí el Excel del Campaign Brief (.xlsx) o haz clic para cargarlo';
      renderCampaignCards();
      toast('Lista de Campaigns limpiada');
    });

    const clearAllImagesBtn = document.getElementById('clearAllBtn');
    if (clearAllImagesBtn) {
      clearAllImagesBtn.addEventListener('click', () => {
        clearAlertBannersState();
        autoState.ignoredAssetNames = [];
        autoState.assetsSourceLabel = '';
        renderLoadedAssetsTray();
        renderAlertBannerSection();
      });
    }

    el.rematchImagesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!autoState.campaigns.length) {
        buildCampaignsFromImagesOnly();
      } else {
        pairImagesWithCampaigns(true);
        toast('Imágenes re-emparejadas con los Campaigns');
      }
    });

    el.applyGlobalEndDateBtn.addEventListener('click', () => {
      const val = el.globalEndDateInput.value;
      if (!val) return;
      for (const c of autoState.campaigns) {
        c.endDate = val;
      }
      renderCampaignCards();
      toast(`End Date (${isoToDisplayMmDdYyyy(val)}) aplicado a todos los Campaigns`);
    });

    el.ddcCheckSessionBtn.addEventListener('click', () => checkDdcSession(false));
    el.ddcTabSelect.addEventListener('change', () => checkDdcSession(false));
    el.ddcSiteIdInput.addEventListener('input', () => renderAlertBannerSection());
    el.ddcSiteIdInput.addEventListener('change', () => {
      renderAlertBannerSection();
      loadDealerCatalogAndFolders(false);
    });
    el.downloadBridgeExtBtn.addEventListener('click', downloadBridgeExtensionZip);

    // Folder Explorer Modal
    el.openFolderExplorerBtn.addEventListener('click', openFolderExplorer);
    el.closeFolderExplorerBtn.addEventListener('click', closeFolderExplorer);
    el.cancelFolderExplorerBtn.addEventListener('click', closeFolderExplorer);
    el.folderExplorerModal.addEventListener('click', (e) => {
      if (e.target === el.folderExplorerModal) closeFolderExplorer();
    });
    el.folderSearchInput.addEventListener('input', renderFolderTreeList);
    el.refreshFoldersTreeBtn.addEventListener('click', () => loadDealerCatalogAndFolders(false));
    el.importAssetsFromSelectedFolderBtn.addEventListener('click', importAssetsFromDraftFolder);
    el.confirmFolderSelectionBtn.addEventListener('click', () => {
      if (!autoState.modalDraftFolder) return;
      autoState.selectedFolder = { ...autoState.modalDraftFolder };
      el.selectedFolderPathText.textContent = autoState.selectedFolder.path;
      if (el.reloadSelectedFolderBtn) el.reloadSelectedFolderBtn.classList.remove('hidden');
      closeFolderExplorer();
      toast(`Carpeta destino: ${autoState.selectedFolder.path}`);
    });

    // Loupe Modal
    el.closeLoupeModalBtn.addEventListener('click', () => el.imageLoupeModal.classList.add('hidden'));
    el.imageLoupeModal.addEventListener('click', (e) => {
      if (e.target === el.imageLoupeModal) el.imageLoupeModal.classList.add('hidden');
    });

    // Main Batch Publish CTA
    el.publishSelectedCampaignsBtn.addEventListener('click', () => {
      const selected = autoState.campaigns.filter((c) => c.selected);
      publishCampaignsBatch(selected);
    });

    // Wire remote bitmap fetcher for lazy View 1 crop/download of Media Library items
    if (window.SpecialsStudio && window.SpecialsStudio.setRemoteBitmapFetcher) {
      window.SpecialsStudio.setRemoteBitmapFetcher((url) => callDdcBridge('FETCH_REMOTE_IMAGE', { url }));
    }

    // Receive Alert Banners & ignored PMAX/Display Ad counts from local PC file drops
    if (window.SpecialsStudio && window.SpecialsStudio.onExtraAssets) {
      window.SpecialsStudio.onExtraAssets(({ alertBanners, ignoredNames }) => {
        if (Array.isArray(ignoredNames) && ignoredNames.length) {
          autoState.ignoredAssetNames = autoState.ignoredAssetNames.concat(ignoredNames);
        }
        if (Array.isArray(alertBanners) && alertBanners.length) {
          ingestAlertBannerAssets(alertBanners);
        }
        renderLoadedAssetsTray();
        renderAlertBannerSection();
      });
    }

    // Re-pair or refresh thumbnails whenever images in View 1 change
    if (window.SpecialsStudio && window.SpecialsStudio.onChange) {
      window.SpecialsStudio.onChange(() => {
        if (autoState.campaigns.length) {
          const hasUnassigned = autoState.campaigns.some((c) =>
            Object.values(c.slots).every((s) => !s.itemId)
          );
          if (hasUnassigned) {
            pairImagesWithCampaigns();
          } else if (autoState.activeView === 'campaigns') {
            renderCampaignCards();
          }
        } else if (autoState.activeView === 'campaigns') {
          renderLoadedAssetsTray();
          renderAlertBannerSection();
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.folderExplorerModal.classList.contains('hidden')) closeFolderExplorer();
        if (!el.imageLoupeModal.classList.contains('hidden')) el.imageLoupeModal.classList.add('hidden');
      }
    });
  }

  window.SpecialsDdcAutomation = {
    loadExcelFile,
    pairImagesWithCampaigns,
    buildCampaignsFromImagesOnly,
    switchWorkspaceView,
    // Exposed for automated unit testing
    _test: {
      extractVehicleInfo,
      extractEndDateFromText,
      expandCompactYearModel,
      phraseFuzzyScore,
      buildDdcPromotionPayload,
      createCampaignObject,
      clusterLoadedImages,
      buildComposerUrl,
      buildAlertBannerHtmlCode,
      ingestAlertBannerAssets,
      getAutoState: () => autoState
    }
  };

  bindAutomationEvents();
  setTimeout(() => checkDdcSession(true), 500);
})();
