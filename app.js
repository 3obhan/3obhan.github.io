(function () {
  'use strict';

  var LANG_KEY = 'sg_lang_v1';
  var DATA = window.SG_DATA || {};
  var POEMS = window.SG_POEMS || [];
  var ROOT = (document.body && document.body.getAttribute('data-root')) || '.';

  function pageUrl(relPath) {
    var clean = String(relPath || '').replace(/^\.\//, '').replace(/^\/+/, '');
    if (!clean || clean === 'index.html') {
      return ROOT === '.' ? './' : ROOT + '/';
    }
    return ROOT + '/' + clean;
  }

  function assetUrl(u) {
    var s = String(u || '');
    if (!s) return s;
    if (/^(https?:|data:|blob:|\/\/)/i.test(s)) return s;
    if (s.indexOf('./') === 0) return ROOT + s.slice(1);
    if (s.charAt(0) === '/') return ROOT + s;
    return ROOT + '/' + s;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toFaDigits(v) {
    return String(v == null ? '' : v).replace(/\d/g, function (d) {
      return FA_DIGITS[Number(d)];
    });
  }

  function toEnDigits(v) {
    return String(v == null ? '' : v).replace(/[۰-۹]/g, function (d) {
      return String(FA_DIGITS.indexOf(d));
    });
  }

  function fmtDigits(v, isFa) {
    return isFa ? toFaDigits(v) : toEnDigits(v);
  }

  function fmtPct(v, isFa) {
    var n = Math.round(v);
    return isFa ? toFaDigits(n) + '٪' : n + '%';
  }

  function getLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      return saved === 'fa' ? 'fa' : 'en';
    } catch (e) {
      return 'en';
    }
  }

  function setLang(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {
      // ignore storage errors
    }
    applyLangAttr(lang);
  }

  function applyLangAttr(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.body.classList.remove('lang-fa', 'lang-en');
    document.body.classList.add(lang === 'fa' ? 'lang-fa' : 'lang-en');
  }

  function consumeUrlParams() {
    var mode = '';
    try {
      if (typeof URLSearchParams === 'undefined') return mode;
      var sp = new URLSearchParams(window.location.search);
      var qLang = sp.get('lang');
      if (qLang === 'fa' || qLang === 'en') {
        setLang(qLang);
      }
      mode = (sp.get('mode') || '').toLowerCase();
      if ((sp.has('lang') || sp.has('mode')) && window.history && window.history.replaceState) {
        sp.delete('lang');
        sp.delete('mode');
        var rest = sp.toString();
        var nextUrl = window.location.pathname + (rest ? '?' + rest : '') + window.location.hash;
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {
      // ignore URL parsing errors
    }
    return mode;
  }

  /* ==================== UNIVERSAL DEEP-LINK SHARE HELPERS ==================== */
  var SHARE_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>';
  var CHECK_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  var sgToastTimer = null;

  function getQueryParams() {
    var out = {};
    try {
      if (typeof URLSearchParams === 'undefined') return out;
      var sp = new URLSearchParams(window.location.search);
      sp.forEach(function (v, k) {
        if (v) out[k] = v;
      });
    } catch (e) {
      // ignore
    }
    return out;
  }

  function buildShareUrl(relFolder, params) {
    try {
      var folder = relFolder || '';
      var remaining = {};
      if (params) {
        Object.keys(params).forEach(function (k) {
          var v = params[k];
          if (v !== undefined && v !== null && String(v) !== '') {
            remaining[k] = String(v);
          }
        });
      }
      if (folder === 'read/poems/' && remaining.poem) {
        folder = 'read/poems/' + encodeURIComponent(remaining.poem) + '/';
        delete remaining.poem;
        delete remaining.cat;
      } else if (folder === 'read/books/' && remaining.book) {
        folder = 'read/books/' + encodeURIComponent(remaining.book) + '/';
        delete remaining.book;
        delete remaining.lang;
      } else if (folder === 'read/notes/' && remaining.note) {
        folder = 'read/notes/' + encodeURIComponent(remaining.note) + '/';
        delete remaining.note;
      } else if (folder === 'listen/music/' && remaining.album && !remaining.track) {
        folder = 'listen/music/' + encodeURIComponent(remaining.album) + '/';
        delete remaining.album;
      } else if (folder === 'listen/podcasts/' && remaining.show && !remaining.ep) {
        folder = 'listen/podcasts/' + encodeURIComponent(remaining.show) + '/';
        delete remaining.show;
      } else if (folder === 'watch/films/' && remaining.film) {
        folder = 'watch/films/' + encodeURIComponent(remaining.film) + '/';
        delete remaining.film;
      } else if (folder === 'watch/videos/' && remaining.playlist && !remaining.video) {
        folder = 'watch/videos/' + encodeURIComponent(remaining.playlist) + '/';
        delete remaining.playlist;
      }
      var rel = pageUrl(folder);
      var resolved = new URL(rel, window.location.href);
      resolved.search = '';
      resolved.hash = '';
      Object.keys(remaining).forEach(function (k) {
        resolved.searchParams.set(k, remaining[k]);
      });
      return resolved.toString();
    } catch (e) {
      return window.location.href;
    }
  }

  function syncShareQuery(params) {
    try {
      if (!window.history || !window.history.replaceState || typeof URLSearchParams === 'undefined') return;
      var sp = new URLSearchParams();
      if (params) {
        Object.keys(params).forEach(function (k) {
          var v = params[k];
          if (v !== undefined && v !== null && String(v) !== '') {
            sp.set(k, String(v));
          }
        });
      }
      var qs = sp.toString();
      var nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      var curUrl = window.location.pathname + window.location.search + window.location.hash;
      if (nextUrl !== curUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {
      // ignore
    }
  }

  function shareButtonHtml(opts) {
    var o = opts || {};
    var isFa = Boolean(o.isFa);
    var iconOnly = Boolean(o.iconOnly);
    var label = o.label || (isFa ? 'اشتراک‌گذاری' : 'Share');
    var cls = 'sg-share-btn';
    if (o.variant === 'subtle') cls += ' sg-share-btn--subtle';
    else if (o.variant === 'icon') cls += ' sg-share-btn--icon';
    else if (o.variant === 'kindle') cls += ' sg-share-btn--kindle';
    var urlAttr = o.current ? ' data-share-current="1"' : ' data-share-url="' + esc(o.url || '') + '"';
    var titleAttr = o.title ? ' data-share-title="' + esc(o.title) + '"' : '';
    var labelAttr = ' data-share-label="' + esc(label) + '"';
    var copiedLabel = isFa ? 'کپی شد' : 'Copied';
    return (
      '<button type="button" class="' + cls + '"' + urlAttr + titleAttr + labelAttr +
      ' data-share-copied="' + esc(copiedLabel) + '"' +
      ' data-share-icon-only="' + (iconOnly ? '1' : '0') + '"' +
      ' title="' + esc(label) + '" aria-label="' + esc(label) + '">' +
      SHARE_ICON_SVG +
      (iconOnly ? '' : '<span>' + esc(label) + '</span>') +
      '</button>'
    );
  }

  function showShareToast(msg) {
    var el = document.getElementById('sg-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sg-toast';
      el.className = 'sg-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-open');
    if (sgToastTimer) clearTimeout(sgToastTimer);
    sgToastTimer = setTimeout(function () {
      el.classList.remove('is-open');
    }, 2000);
  }

  function fallbackCopyText(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function markButtonCopied(btnEl) {
    if (!btnEl) return;
    var copiedText = btnEl.getAttribute('data-share-copied') || (getLang() === 'fa' ? 'کپی شد' : 'Copied');
    var iconOnly = btnEl.getAttribute('data-share-icon-only') === '1';
    var origLabel = btnEl.getAttribute('data-share-label') || (getLang() === 'fa' ? 'اشتراک‌گذاری' : 'Share');
    btnEl.classList.add('is-copied');
    btnEl.innerHTML = CHECK_ICON_SVG + (iconOnly ? '' : '<span>' + esc(copiedText) + '</span>');
    if (btnEl._sgResetTimer) clearTimeout(btnEl._sgResetTimer);
    btnEl._sgResetTimer = setTimeout(function () {
      btnEl.classList.remove('is-copied');
      btnEl.innerHTML = SHARE_ICON_SVG + (iconOnly ? '' : '<span>' + esc(origLabel) + '</span>');
    }, 2000);
  }

  function performShare(url, title, btnEl) {
    var isFa = getLang() === 'fa';
    var targetUrl = String(url || window.location.href);
    var toastMsg = isFa ? 'لینک کپی شد!' : 'Link copied!';

    var isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse && navigator && typeof navigator.share === 'function') {
      navigator.share({ title: title || document.title, url: targetUrl }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(targetUrl).then(function () {
            markButtonCopied(btnEl);
            showShareToast(toastMsg);
          }).catch(function () {
            if (fallbackCopyText(targetUrl)) {
              markButtonCopied(btnEl);
              showShareToast(toastMsg);
            }
          });
        } else if (fallbackCopyText(targetUrl)) {
          markButtonCopied(btnEl);
          showShareToast(toastMsg);
        }
      });
      return;
    }

    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(targetUrl).then(function () {
        markButtonCopied(btnEl);
        showShareToast(toastMsg);
      }).catch(function () {
        if (fallbackCopyText(targetUrl)) {
          markButtonCopied(btnEl);
          showShareToast(toastMsg);
        }
      });
    } else if (fallbackCopyText(targetUrl)) {
      markButtonCopied(btnEl);
      showShareToast(toastMsg);
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-share-url],[data-share-current]') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var targetUrl = btn.hasAttribute('data-share-current')
      ? window.location.href
      : btn.getAttribute('data-share-url');
    var title = btn.getAttribute('data-share-title') || document.title;
    performShare(targetUrl, title, btn);
  }, true);

  function openLegalModal(type) {
    var modal = document.getElementById('sg-legal-modal');
    var titleEl = document.getElementById('sg-legal-title');
    var bodyEl = document.getElementById('sg-legal-body');
    if (!modal || !titleEl || !bodyEl) return;

    var lang = getLang();
    var isFa = lang === 'fa';
    if (type === 'privacy') {
      titleEl.textContent = isFa ? 'حریم خصوصی و داده‌های کاربر' : 'Privacy & Static Architecture';
      bodyEl.textContent = isFa
        ? 'این وب‌سایت به‌صورت کامل ایستا (Static) اجرا می‌شود و هیچ‌گونه ردیاب، کوکی تبلیغاتی یا پایگاه داده سمت سرور برای ذخیره اطلاعات شخصی ندارد. تنها ترجیح زبان در مرورگر شما (localStorage) نگهداری می‌شود.'
        : 'This archive operates as a pure static web build without advertising trackers, server databases, or profiling cookies. Only your language preference remains locally in your browser.';
    } else {
      titleEl.textContent = isFa ? 'مجوز آثار و حق نشر' : 'Copyright & Works License';
      bodyEl.textContent = isFa
        ? 'کلیه شعرها، کتاب‌ها، یادداشت‌ها، آثار موسیقایی، پادکست‌ها، فیلم‌های کوتاه و طراحی‌ها تحت نام سبحان گنجی و ابزارهای «منطک» و «آقای دادگر» تحت نام شرکت «هر دو» منتشر شده‌اند.'
        : 'All poems, books, essays, music releases, podcasts, short films, graphic works, and Hardo tools (Mantec & Mr Judge) are published by Sobhan Ganji.';
    }
    modal.classList.add('is-open');
  }

  function injectSharedChrome(activeKey, onRerender) {
    var lang = getLang();
    var isFa = lang === 'fa';
    applyLangAttr(lang);

    var headerSlot = document.getElementById('sg-header');
    if (headerSlot) {
      var brandHtml = isFa
        ? '<span class="brand-black">سبحان</span><span class="brand-white">گنجی</span>'
        : '<span class="brand-black">SOBHAN</span><span class="brand-white">GANJI</span>';

      var links = [
        { key: 'listen', href: pageUrl('listen/'), en: 'LISTEN', fa: 'شنیدنی' },
        { key: 'watch', href: pageUrl('watch/'), en: 'WATCH', fa: 'دیدنی' },
        { key: 'read', href: pageUrl('read/'), en: 'READ', fa: 'خواندنی' },
        { key: 'do', href: pageUrl('do/'), en: 'DO', fa: 'کردنی' },
      ];

      var navHtml = links
        .map(function (l) {
          var activeCls = activeKey === l.key ? ' is-active' : '';
          return (
            '<a class="nav-link' + activeCls + '" href="' + l.href + '">' +
            (isFa ? l.fa : l.en) +
            '</a>'
          );
        })
        .join('');

      headerSlot.innerHTML =
        '<header class="site-header">' +
        '<div class="nav-inner">' +
        '<a class="brand-mark" href="' + pageUrl('') + '" aria-label="Home / About">' + brandHtml + '</a>' +
        '<nav class="nav-links" aria-label="' + (isFa ? 'بخش‌های سایت' : 'Site sections') + '">' +
        navHtml +
        '</nav>' +
        '<button type="button" id="sg-lang-toggle" class="lang-btn">' + (isFa ? 'EN' : 'FA') + '</button>' +
        '</div></header>';

      var langBtn = document.getElementById('sg-lang-toggle');
      if (langBtn) {
        langBtn.addEventListener('click', function () {
          setLang(getLang() === 'fa' ? 'en' : 'fa');
          injectSharedChrome(activeKey, onRerender);
          if (typeof onRerender === 'function') onRerender();
        });
      }
    }

    var footerSlot = document.getElementById('sg-footer');
    if (footerSlot) {
      var linksData = DATA.STUDIO_LINKS || {};
      footerSlot.innerHTML =
        '<footer class="site-footer" id="contact">' +
        '<div class="container">' +
        '<div class="footer-top">' +
        '<div>' +
        '<p class="eyebrow" style="color:rgba(255,255,255,0.9);">' +
        (isFa ? 'ارتباط مستقیم و پیوندها' : 'DIRECT LINKS & STUDIO') +
        '</p>' +
        '<div class="font-condensed" style="font-size:clamp(26px,4vw,44px);font-weight:700;text-transform:uppercase;">' +
        (isFa
          ? '<span style="color:#050505;">سبحان</span> <span style="color:#ffffff;">گنجی</span>'
          : '<span style="color:#050505;">SOBHAN</span> <span style="color:#ffffff;">GANJI</span>') +
        '</div></div></div>' +
        '<div class="footer-links">' +
        '<a href="' + esc(linksData.mantecUrl || 'https://mantecapp.vercel.app') + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'اپلیکیشن منطک ↗' : 'MANTEC APP ↗') + '</a>' +
        '<a href="' + esc(linksData.mrJudgeUrl || 'https://mr-judge.vercel.app') + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'اپلیکیشن آقای دادگر ↗' : 'MR JUDGE APP ↗') + '</a>' +
        (linksData.imdb
          ? '<a href="' + esc(linksData.imdb) + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'آی‌ام‌دی‌بی ↗' : 'IMDb ↗') + '</a>'
          : '') +
        '<a href="mailto:' + esc(linksData.email || 'Sobhan.Ganji@Yahoo.com') + '">' + (isFa ? 'ایمیل ↗' : 'EMAIL ↗') + '</a>' +
        '<a href="' + esc(linksData.spotifyUrl || '#') + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'اسپاتیفای ↗' : 'SPOTIFY ↗') + '</a>' +
        '<a href="' + esc(linksData.youtubePlaylist || '#') + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'یوتیوب ↗' : 'YOUTUBE ↗') + '</a>' +
        '<a href="' + esc(linksData.amazonShort || '#') + '" target="_blank" rel="noopener noreferrer">' + (isFa ? 'آمازون ↗' : 'AMAZON ↗') + '</a>' +
        '<button type="button" id="sg-privacy-btn" style="background:none;border:none;font-weight:800;cursor:pointer;padding:0;color:inherit;">' + (isFa ? 'حریم خصوصی' : 'PRIVACY') + '</button>' +
        '<button type="button" id="sg-license-btn" style="background:none;border:none;font-weight:800;cursor:pointer;padding:0;color:inherit;">' + (isFa ? 'مجوز آثار' : 'LICENSE') + '</button>' +
        '</div>' +
        '<div class="footer-bottom">' +
        '<span>' +
        (isFa
          ? '© ۱۴۰۵ سبحان گنجی'
          : '© 2026 SOBHAN GANJI') +
        '</span>' +
        '<a class="enamad-badge" referrerPolicy="origin" target="_blank" rel="noopener noreferrer" href="' +
        esc(linksData.enamadUrl || 'https://trustseal.enamad.ir/') + '" aria-label="eNamad">' +
        '<img referrerpolicy="origin" src="' + esc(assetUrl('./assets/enamad.png')) + '" alt="eNamad Trust Seal" />' +
        '</a></div></div></footer>';

      var privBtn = document.getElementById('sg-privacy-btn');
      if (privBtn) privBtn.addEventListener('click', function () { openLegalModal('privacy'); });
      var licBtn = document.getElementById('sg-license-btn');
      if (licBtn) licBtn.addEventListener('click', function () { openLegalModal('license'); });
    }

    if (!document.getElementById('sg-legal-modal')) {
      var overlayHtml =
        '<div id="sg-legal-modal" class="modal-backdrop" role="dialog" aria-modal="true">' +
        '<div class="modal-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
        '<h3 id="sg-legal-title" class="font-condensed" style="margin:0;font-size:24px;"></h3>' +
        '<button type="button" id="sg-close-legal" class="btn">✕</button></div>' +
        '<p id="sg-legal-body" style="font-size:14px;line-height:1.8;color:#d4d4d8;margin:0;"></p>' +
        '</div></div>';

      var wrap = document.createElement('div');
      wrap.innerHTML = overlayHtml;
      document.body.appendChild(wrap);

      document.getElementById('sg-close-legal').addEventListener('click', function () {
        document.getElementById('sg-legal-modal').classList.remove('is-open');
      });
      document.getElementById('sg-legal-modal').addEventListener('click', function (e) {
        if (e.target.id === 'sg-legal-modal') e.target.classList.remove('is-open');
      });
    }
  }

  function getSubPage(initMode, allowed) {
    var attr = (document.body.getAttribute('data-subpage') || '').toLowerCase();
    if (attr && allowed.indexOf(attr) !== -1) return attr;
    if (initMode && allowed.indexOf(initMode) !== -1) return initMode;
    return '';
  }

  function dedicatedBackStripHtml(isFa, sectionKey, subKey) {
    var secMeta = {
      listen: { href: pageUrl('listen/'), fa: 'شنیدنی', en: 'LISTEN' },
      watch: { href: pageUrl('watch/'), fa: 'دیدنی', en: 'WATCH' },
      read: { href: pageUrl('read/'), fa: 'خواندنی', en: 'READ' },
      do: { href: pageUrl('do/'), fa: 'کردنی', en: 'DO' },
    }[sectionKey] || { href: pageUrl(''), fa: 'اصلی', en: 'HOME' };

    var subLabelMap = {
      music: { fa: 'موسیقی', en: 'MUSIC' },
      podcasts: { fa: 'پادکست‌ها', en: 'PODCASTS' },
      films: { fa: 'فیلم‌ها', en: 'FILMS' },
      videos: { fa: 'ویدیوها', en: 'VIDEOS' },
      designs: { fa: 'طراحی‌ها', en: 'DESIGNS' },
      books: { fa: 'کتاب‌ها', en: 'BOOKS' },
      poems: { fa: 'شعرها', en: 'POEMS' },
      notes: { fa: 'یادداشت‌ها', en: 'NOTES' },
      mantec: { fa: 'منطک', en: 'MANTEC' },
      'mr-judge': { fa: 'آقای دادگر', en: 'MR JUDGE' },
      xan: { fa: 'خوان', en: 'XAN' },
      'vajhe-tasfie': { fa: 'وجه تصفیه', en: 'VAJHE TASFIE' },
    };

    var navLeft = subKey
      ? '<div class="dedicated-crumb-nav">' +
        '<a href="' + secMeta.href + '" class="dedicated-back-link">' +
        (isFa ? '→ بازگشت به بخش ' + secMeta.fa : '← Back to ' + secMeta.en) +
        '</a>' +
        '<span style="color:#444;">/</span>' +
        '<a href="' + pageUrl('') + '" class="dedicated-back-link" style="color:#888888;">' +
        (isFa ? 'صفحه اصلی' : 'Home') +
        '</a></div>'
      : '<a href="' + pageUrl('') + '" class="dedicated-back-link">' +
        (isFa ? '→ بازگشت به صفحه اصلی' : '← Back to Home Page') +
        '</a>';

    var rightLabel = subKey && subLabelMap[subKey]
      ? (isFa ? 'بخش ' + secMeta.fa + ' · ' + subLabelMap[subKey].fa : secMeta.en + ' · ' + subLabelMap[subKey].en)
      : (isFa ? 'صفحه اختصاصی بخش ' + secMeta.fa : secMeta.en + ' SECTION');

    return (
      '<div class="dedicated-back-strip">' +
      '<div class="dedicated-back-inner">' +
      navLeft +
      '<div style="display:flex;align-items:center;gap:12px;">' +
      '<span class="font-mono-tabular" style="color:#888888;text-transform:uppercase;">' +
      esc(rightLabel) +
      '</span>' +
      shareButtonHtml({
        current: true,
        isFa: isFa,
        variant: 'subtle',
        label: isFa ? 'اشتراک‌گذاری صفحه' : 'Share'
      }) +
      '</div>' +
      '</div></div>'
    );
  }

  /* ==================== HOME / ABOUT PAGE (CONCISE ACCORDION DRAWERS) ==================== */
  function initHomePage() {
    consumeUrlParams();
    var root = document.getElementById('home-root');
    var bio = DATA.ARTIST_BIO || {};

    var openState = {
      about: true,
      do: false,
      listen: false,
      read: false,
      watch: false,
    };

    function briefPanelHtml(key, isFa) {
      if (!openState[key]) return '';
      var arrowChar = isFa ? '←' : '→';

      var briefMap = {
        do: {
          href: pageUrl('do/'),
          img: assetUrl('./assets/do_page.jpg'),
          focus: '50% 52%',
          alt: isFa ? 'بخش کردنی' : 'DO Section',
          parts: [
            { href: pageUrl('do/mantec/'), label: isFa ? 'منطک' : 'Mantec' },
            { href: pageUrl('do/mr-judge/'), label: isFa ? 'آقای دادگر' : 'Mr Judge' },
            { href: pageUrl('do/xan/'), label: isFa ? 'خوان' : 'Xan' },
            { href: pageUrl('do/vajhe-tasfie/'), label: isFa ? 'وجه تصفیه' : 'Vajhe Tasfie' },
          ],
        },
        listen: {
          href: pageUrl('listen/'),
          img: assetUrl('./assets/listen_page.jpg'),
          focus: '78% 15%',
          alt: isFa ? 'بخش شنیدنی' : 'LISTEN Section',
          parts: [
            { href: pageUrl('listen/music/'), label: isFa ? 'موسیقی' : 'Music' },
            { href: pageUrl('listen/podcasts/'), label: isFa ? 'پادکست‌ها' : 'Podcasts' },
          ],
        },
        read: {
          href: pageUrl('read/'),
          img: assetUrl('./assets/read_page.jpg'),
          focus: '50% 38%',
          alt: isFa ? 'بخش خواندنی' : 'READ Section',
          parts: [
            { href: pageUrl('read/books/'), label: isFa ? 'کتاب‌ها' : 'Books' },
            { href: pageUrl('read/poems/'), label: isFa ? 'شعرها' : 'Poetry' },
            { href: pageUrl('read/notes/'), label: isFa ? 'یادداشت‌ها' : 'Notes' },
          ],
        },
        watch: {
          href: pageUrl('watch/'),
          img: assetUrl('./assets/watch_page.jpg'),
          focus: '76% 18%',
          alt: isFa ? 'بخش دیدنی' : 'WATCH Section',
          parts: [
            { href: pageUrl('watch/films/'), label: isFa ? 'فیلم‌ها' : 'Films' },
            { href: pageUrl('watch/videos/'), label: isFa ? 'ویدیوها' : 'Videos' },
            { href: pageUrl('watch/designs/'), label: isFa ? 'طراحی‌ها' : 'Designs' },
          ],
        },
      };

      var cfg = briefMap[key];
      if (!cfg) return '';

      var partsHtml = cfg.parts
        .map(function (part, idx) {
          var sep = idx > 0 ? '<span class="brief-profile-sep" aria-hidden="true">/</span>' : '';
          return sep + '<a href="' + esc(part.href) + '" class="brief-profile-part">' + esc(part.label) + '</a>';
        })
        .join('');

      return (
        '<div class="accordion-brief-panel"><div class="brief-profile-wrap">' +
        '<div class="brief-profile-card">' +
        '<a href="' + esc(cfg.href) + '" class="brief-profile-cover-link" aria-label="' + esc(cfg.alt) + '">' +
        '<img src="' + esc(cfg.img) + '" alt="' + esc(cfg.alt) + '" style="object-position:' + esc(cfg.focus) + ';" />' +
        '</a>' +
        '<div class="brief-profile-scrim" aria-hidden="true"></div>' +
        '<div class="brief-profile-overlay">' +
        '<div class="brief-profile-parts">' + partsHtml + '</div>' +
        '<a href="' + esc(cfg.href) + '" class="brief-profile-arrow" aria-label="' + esc(cfg.alt) + '">' + arrowChar + '</a>' +
        '</div></div></div></div>'
      );
    }

    function render() {
      var lang = getLang();
      var isFa = lang === 'fa';
      var faBody = (bio.summary || '').replace(/^سبحان گنجی\s*/, '');
      var enBody = (bio.summaryEn || '').replace(/^SOBHAN GANJI\s*/, '');

      var bioHtml = isFa
        ? '<p class="about-copy-fa"><span class="about-inline-mark"><span class="brand-black">سبحان</span><span class="brand-white">گنجی</span></span>' + esc(faBody) + '</p>'
        : '<p class="about-copy-en"><span class="about-inline-mark"><span class="brand-black">SOBHAN</span><span class="brand-white">GANJI</span></span>' + esc(enBody) + '</p>';

      var barsConfig = [
        { key: 'do', cls: 'stagger-do', title: isFa ? 'کردنی' : 'DO' },
        { key: 'listen', cls: 'stagger-listen', title: isFa ? 'شنیدنی' : 'LISTEN' },
        { key: 'read', cls: 'stagger-read', title: isFa ? 'خواندنی' : 'READ' },
        { key: 'watch', cls: 'stagger-watch', title: isFa ? 'دیدنی' : 'WATCH' },
      ];

      var barsHtml = barsConfig
        .map(function (b) {
          var isOpen = !!openState[b.key];
          return (
            '<div>' +
            '<button type="button" class="recessed-bar-link ' + b.cls + '" data-toggle-home="' + b.key + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
            '<div class="recessed-bar-inner">' +
            '<span class="section-bar-title">' + b.title + '</span>' +
            '<span class="accordion-pm">' + (isOpen ? '−' : '+') + '</span>' +
            '</div></button>' +
            briefPanelHtml(b.key, isFa) +
            '</div>'
          );
        })
        .join('');

      root.innerHTML =
        '<section class="portrait-stage">' +
        '<div class="portrait-frame"><div class="portrait-inner">' +
        '<img src="' + esc(assetUrl('./assets/about_page.jpg')) + '" alt="' + (isFa ? 'پرتره سبحان گنجی' : 'Sobhan Ganji portrait by the window') + '" class="portrait-img" />' +
        '</div></div>' +
        '<div class="red-top-depth" aria-hidden="true"></div>' +
        '</section>' +

        '<section>' +
        '<button type="button" class="section-bar-btn" data-toggle-home="about" aria-expanded="' + (openState.about ? 'true' : 'false') + '">' +
        '<div class="section-bar-inner"><span class="section-bar-title">' + (isFa ? 'درباره' : 'ABOUT') + '</span><span class="accordion-pm">' + (openState.about ? '−' : '+') + '</span></div>' +
        '</button>' +
        (openState.about ? '<div class="about-striped-stage"><div class="about-copy-wrap">' + bioHtml + '</div></div>' : '') +
        '</section>' +

        (openState.about
          ? '<div class="signature-band"><img src="' + esc(assetUrl('./assets/signature.png')) + '" alt="' + (isFa ? 'امضای سبحان گنجی' : 'Sobhan Ganji signature') + '" class="signature-img" /></div>'
          : '') +

        '<section class="shelf-bay-wrapper">' +
        '<div class="shelf-relief-wrap shelf-relief-wrap--top">' +
        '<img src="' + esc(assetUrl('./assets/shelf.jpg')) + '" alt="" aria-hidden="true" class="shelf-relief-img" />' +
        '</div>' +

        '<div class="recessed-bars-bay">' +
        barsHtml +
        '</div>' +

        '<div class="shelf-relief-wrap shelf-relief-wrap--bottom" aria-hidden="true">' +
        '<img src="' + esc(assetUrl('./assets/shelf.jpg')) + '" alt="" class="shelf-relief-img shelf-relief-img--flipped" />' +
        '</div>' +
        '</section>';

      root.querySelectorAll('[data-toggle-home]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-toggle-home');
          openState[key] = !openState[key];
          render();
        });
      });
    }
    injectSharedChrome('home', render);
    render();
  }

  /* ==================== LISTEN: MUSIC SHUFFLE PLAYER & DEDICATED PODCAST DESK ==================== */
  function initListenPage() {
    var initMode = consumeUrlParams();
    var qParams = getQueryParams();
    var subPage = getSubPage(initMode, ['music', 'podcasts']);
    if (!subPage && (qParams.show || qParams.ep)) subPage = 'podcasts';
    else if (!subPage && (qParams.album || qParams.track)) subPage = 'music';
    var root = document.getElementById('listen-root');
    var albums = DATA.STORE_ALBUMS || [];
    var podcasts = DATA.PODCASTS_DATA || [];
    var links = DATA.STUDIO_LINKS || {};

    var initialAlbumId = albums[0] ? albums[0].id : '';
    var initialTrackId = albums[0] && albums[0].tracks[0] ? albums[0].tracks[0].id : '';
    if (qParams.album && albums.some(function (a) { return a.id === qParams.album; })) {
      initialAlbumId = qParams.album;
      var qAlbObj = albums.find(function (a) { return a.id === qParams.album; });
      if (qAlbObj && qAlbObj.tracks && qAlbObj.tracks[0]) initialTrackId = qAlbObj.tracks[0].id;
    }
    var hasTrackDeepLink = false;
    if (qParams.track) {
      var foundTrAlb = albums.find(function (a) {
        return (a.tracks || []).some(function (t) { return t.id === qParams.track; });
      });
      if (foundTrAlb) {
        initialAlbumId = foundTrAlb.id;
        initialTrackId = qParams.track;
        hasTrackDeepLink = true;
      }
    }
    var hasAlbumDeepLink = Boolean(qParams.album && albums.some(function (a) { return a.id === qParams.album; }));

    var activeMode = subPage === 'podcasts' ? 'podcasts' : 'music';
    var catalogFilter = subPage === 'podcasts' ? 'podcasts' : 'all';
    var selectedAlbumId = initialAlbumId;
    var activeTrackId = initialTrackId;
    var shuffleMode = true;
    var showSpotifyEmbed = false;
    var spotifyEmbedSrc = links.spotifyEmbedUrl || '';
    var showYoutubeEmbed = true;
    var ytTrackId = hasTrackDeepLink ? initialTrackId : null;
    var ytAutoplay = false;
    var showLyrics = false;
    var isPlaying = false;
    var volume = 0.72;
    var isMuted = false;
    var progressSec = 0;
    var durationSec = 30;
    var audioEl = new Audio();
    audioEl.preload = 'metadata';

    // Classic 1st-gen White iPod UI navigation state
    var ipodMode = hasTrackDeepLink ? 'now' : 'menu'; // 'menu' | 'playlists' | 'artists' | 'albums' | 'songs' | 'settings' | 'about' | 'now'
    var ipodSel = 0;
    var ipodTitle = hasTrackDeepLink ? (getLang() === 'fa' ? 'در حال پخش' : 'Now Playing') : 'iPod';
    var ipodPlaylistFilter = 'all'; // 'all' | 'album' | 'ep' | 'single'
    var ipodScopeAlbumId = null;
    var ipodHistory = [];
    var ipodVolNotice = '';
    var ipodVolTimer = null;
    var ipodLastTrackId = activeTrackId;
    var ipodLastPlaying = false;

    // Dedicated Podcast Desk state (separate from Music iPod Shuffle)
    var initialPodShowId = podcasts[0] ? podcasts[0].id : 'sedastan';
    if (qParams.show && podcasts.some(function (s) { return s.id === qParams.show; })) {
      initialPodShowId = qParams.show;
    } else if (qParams.ep) {
      var ownerShow = podcasts.find(function (s) {
        return (s.episodes || []).some(function (e) { return e.id === qParams.ep; });
      });
      if (ownerShow) {
        initialPodShowId = ownerShow.id;
      }
    }
    var selectedPodShowId = initialPodShowId;
    var selectedPodEpByShow = {};
    var hasPodDeepLink = Boolean(qParams.ep);
    var initialShowObj = podcasts.find(function (s) { return s.id === initialPodShowId; }) || null;
    var isBundledPodEp = Boolean(
      qParams.ep && initialShowObj && (initialShowObj.episodes || []).some(function (e) { return e.id === qParams.ep; })
    );
    var pendingPodDeepLink = qParams.ep && !isBundledPodEp ? { showId: qParams.show || initialPodShowId, epId: qParams.ep } : null;
    var pendingPodSyncs = 0;
    if (qParams.ep) {
      selectedPodEpByShow[initialPodShowId] = qParams.ep;
    }
    var livePodEpisodesByShow = {};
    var podAudioEl = new Audio();
    podAudioEl.preload = 'metadata';
    var podIsPlaying = false;
    var podIsLoading = false;
    var podAudioError = false;
    var podProgressSec = 0;
    var podDurationSec = 0;
    var podVolume = 0.85;
    var podMuted = false;
    var podRate = 1;
    var podShowTgEmbed = false;
    var podSearchQuery = '';

    var allTracks = [];
    albums.forEach(function (al) {
      al.tracks.forEach(function (tr) {
        allTracks.push({ album: al, track: tr });
      });
    });

    var playableTracks = allTracks.filter(function (item) {
      return Boolean(item.track && item.track.sampleAudioUrl);
    });

    function cleanRssHtml(raw) {
      return String(raw || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{2,}/g, '\n')
        .trim();
    }

    function fmtTime(s) {
      if (!s || isNaN(s) || !isFinite(s)) return '0:00';
      var total = Math.max(0, Math.floor(s));
      var h = Math.floor(total / 3600);
      var m = Math.floor((total % 3600) / 60);
      var r = total % 60;
      if (h > 0) {
        return h + ':' + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
      }
      return m + ':' + (r < 10 ? '0' : '') + r;
    }

    function getPodShow() {
      return podcasts.find(function (s) { return s.id === selectedPodShowId; }) || podcasts[0] || null;
    }

    function getPodEpisodes(show) {
      if (!show) return [];
      var live = livePodEpisodesByShow[show.id];
      return live && live.length ? live : (show.episodes || []);
    }

    function getActivePodEpisode() {
      var show = getPodShow();
      if (!show) return null;
      var eps = getPodEpisodes(show);
      var epId = selectedPodEpByShow[show.id] || (eps[0] ? eps[0].id : '');
      var idx = eps.findIndex(function (e) { return e.id === epId; });
      if (idx < 0) idx = 0;
      return { show: show, episodes: eps, index: idx, episode: eps[idx] || null };
    }

    function pausePodcastAudio() {
      podAudioEl.pause();
      podIsPlaying = false;
      podIsLoading = false;
    }

    function focusDeepLinkedPodcast() {
      window.setTimeout(function () {
        var desk = document.getElementById('sg-podcast-desk');
        if (desk) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var selRow = document.querySelector('.podcast-ep-list .podcast-ep-row.is-selected');
        if (selRow && typeof selRow.scrollIntoView === 'function') {
          selRow.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
      }, 120);
    }

    function loadPodcastEpisodeAudio(autoPlay, quietAutoplay) {
      var info = getActivePodEpisode();
      var ep = info && info.episode;
      podAudioEl.pause();
      podIsPlaying = false;
      podIsLoading = false;
      podAudioError = false;
      podProgressSec = 0;
      podDurationSec = 0;
      podShowTgEmbed = false;

      if (info && info.show && info.show.embedUrl) {
        podAudioEl.removeAttribute('src');
        podAudioEl.load();
      } else if (ep && ep.audioUrl) {
        podAudioEl.src = assetUrl(ep.audioUrl);
        podAudioEl.playbackRate = podRate;
        podAudioEl.volume = podMuted ? 0 : podVolume;
        podAudioEl.load();
        if (autoPlay) {
          pauseAudio();
          podIsLoading = true;
          podAudioEl.play().then(function () {
            podIsPlaying = true;
            podIsLoading = false;
            render();
          }).catch(function (err) {
            podIsPlaying = false;
            podIsLoading = false;
            if (!(quietAutoplay && err && err.name === 'NotAllowedError')) {
              podAudioError = true;
            }
            render();
          });
        }
      } else {
        podAudioEl.removeAttribute('src');
        podAudioEl.load();
      }
    }

    function updatePodScrubberDom() {
      var isFa = getLang() === 'fa';
      var fillEl = document.getElementById('sg-pod-bar-fill');
      var curEl = document.getElementById('sg-pod-cur');
      var durEl = document.getElementById('sg-pod-dur');
      var freqEl = document.getElementById('sg-pod-freq');
      var topFreqEl = document.getElementById('sg-pod-top-freq');
      var pct = podDurationSec > 0 ? Math.min(100, (podProgressSec / podDurationSec) * 100) : 0;
      if (fillEl) {
        fillEl.style.width = pct + '%';
      }
      var mhz = (88 + (pct / 100) * 20).toFixed(1);
      if (freqEl) {
        freqEl.textContent = 'FM ' + mhz + ' MHz';
      }
      if (topFreqEl) {
        topFreqEl.textContent = (podIsPlaying ? 'ON AIR' : 'STANDBY') + ' · ' + mhz + ' MHz';
      }
      if (curEl) {
        curEl.textContent = fmtDigits(fmtTime(podProgressSec), isFa);
      }
      if (durEl && podDurationSec > 0) {
        durEl.textContent = fmtDigits(fmtTime(podDurationSec), isFa);
      }
    }

    podAudioEl.addEventListener('loadedmetadata', function () {
      if (podAudioEl.duration && !isNaN(podAudioEl.duration)) {
        podDurationSec = Math.floor(podAudioEl.duration);
        updatePodScrubberDom();
      }
    });

    podAudioEl.addEventListener('timeupdate', function () {
      if (podAudioEl.duration && !isNaN(podAudioEl.duration)) {
        podDurationSec = Math.floor(podAudioEl.duration);
      }
      podProgressSec = Math.floor(podAudioEl.currentTime || 0);
      updatePodScrubberDom();
    });

    podAudioEl.addEventListener('playing', function () {
      podIsLoading = false;
      podIsPlaying = true;
      podAudioError = false;
    });

    podAudioEl.addEventListener('pause', function () {
      podIsPlaying = false;
    });

    podAudioEl.addEventListener('ended', function () {
      var info = getActivePodEpisode();
      if (info && info.index + 1 < info.episodes.length && info.episodes[info.index + 1].audioUrl) {
        selectedPodEpByShow[info.show.id] = info.episodes[info.index + 1].id;
        loadPodcastEpisodeAudio(true);
        render();
        return;
      }
      podIsPlaying = false;
      podProgressSec = 0;
      render();
    });

    podAudioEl.addEventListener('error', function () {
      if (podAudioEl.getAttribute('src')) {
        podIsLoading = false;
        podIsPlaying = false;
        podAudioError = true;
        render();
      }
    });

    // Incrementally merge newly published Anchor RSS episodes onto bundled podcast archives
    (function syncAnchorPodcastsRss() {
      if (typeof window.fetch !== 'function' || typeof window.DOMParser === 'undefined') {
        return;
      }
      function normTitle(s) {
        return String(s || '')
          .replace(/\s*\([^)]*\)\s*$/, '')
          .replace(/[\s\u200c\-–—:؛،.!؟?()«»"’']/g, '')
          .toLowerCase();
      }
      function dayDiff(a, b) {
        if (!a || !b) return 9999;
        var ta = Date.parse(a);
        var tb = Date.parse(b);
        if (isNaN(ta) || isNaN(tb)) return 9999;
        return Math.abs(ta - tb) / 86400000;
      }
      podcasts.forEach(function (show) {
        if (!show || show.embedUrl || !show.rssUrl || show.rssUrl.indexOf('anchor.fm/') === -1) {
          return;
        }
        pendingPodSyncs += 1;
        window.fetch(show.rssUrl).then(function (res) {
          if (!res.ok) throw new Error('RSS fetch failed');
          return res.text();
        }).then(function (xmlText) {
          if (!xmlText || xmlText.indexOf('<item') === -1) return;
          var doc = new DOMParser().parseFromString(xmlText, 'text/xml');
          var nodes = Array.prototype.slice.call(doc.querySelectorAll('item'));
          if (!nodes.length) return;

          var existingLinks = {};
          var existingAudio = {};
          var existingTitles = [];
          (show.episodes || []).forEach(function (ep) {
            if (ep.link) existingLinks[ep.link] = true;
            if (ep.audioUrl) existingAudio[ep.audioUrl] = true;
            existingTitles.push({
              t: normTitle(ep.title),
              d: String(ep.pubDate || '').slice(0, 10)
            });
          });

          var fresh = [];
          var seenFresh = {};
          nodes.slice(0, 15).forEach(function (node, index) {
            var titleNode = node.querySelector('title');
            var title = cleanRssHtml(titleNode ? titleNode.textContent : '');
            if (!title) return;

            var linkNode = node.querySelector('link');
            var link = linkNode && linkNode.textContent ? linkNode.textContent.trim() : '';
            var encNode = node.querySelector('enclosure');
            var audioUrl = encNode ? (encNode.getAttribute('url') || '') : '';
            var pubNode = node.querySelector('pubDate');
            var isoDate = '';
            if (pubNode && pubNode.textContent) {
              var d = new Date(pubNode.textContent.trim());
              if (!isNaN(d.getTime())) isoDate = d.toISOString().slice(0, 10);
            }

            var nt = normTitle(title);
            var freshKey = link || audioUrl || (nt + '|' + isoDate);
            if (seenFresh[freshKey]) return;
            var isDup =
              Boolean(link && existingLinks[link]) ||
              Boolean(audioUrl && existingAudio[audioUrl]) ||
              existingTitles.some(function (e) {
                return dayDiff(e.d, isoDate) <= 7 && (e.t === nt || (nt.length > 0 && e.t.length >= nt.length && e.t.slice(e.t.length - nt.length) === nt));
              });
            if (isDup) return;
            seenFresh[freshKey] = true;

            var descNode = node.querySelector('description');
            var durNodes = node.getElementsByTagName('itunes:duration');

            fresh.push({
              id: show.id + '-live-' + (isoDate || index) + '-' + index,
              title: title,
              description: cleanRssHtml(descNode ? descNode.textContent : ''),
              pubDate: isoDate || undefined,
              duration: durNodes && durNodes[0] ? String(durNodes[0].textContent || '').trim() : undefined,
              link: link,
              audioUrl: audioUrl || undefined
            });
          });

          if (fresh.length > 0) {
            livePodEpisodesByShow[show.id] = fresh.concat(show.episodes || []);
            var resolvedAnchor = false;
            if (pendingPodDeepLink && (!pendingPodDeepLink.showId || pendingPodDeepLink.showId === show.id)) {
              if (fresh.some(function (f) { return f.id === pendingPodDeepLink.epId; })) {
                selectedPodShowId = show.id;
                selectedPodEpByShow[show.id] = pendingPodDeepLink.epId;
                pendingPodDeepLink = null;
                resolvedAnchor = true;
              }
            }
            if (activeMode === 'podcasts') {
              render();
              if (resolvedAnchor) {
                loadPodcastEpisodeAudio(true, true);
                focusDeepLinkedPodcast();
              }
            }
          }
        }).catch(function () {
          // Silent fallback to bundled archive
        }).then(function () {
          pendingPodSyncs = Math.max(0, pendingPodSyncs - 1);
          if (pendingPodSyncs === 0 && pendingPodDeepLink) {
            pendingPodDeepLink = null;
          }
        });
      });
    })();

    function syncGanjoorApi(show) {
      if (!show || !show.rssUrl || show.rssUrl.indexOf('api.ganjoor.net') === -1) return;
      pendingPodSyncs += 1;
      window.fetch(show.rssUrl, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('Ganjoor API failed');
        return res.json();
      }).then(function (items) {
        if (!Array.isArray(items)) return;
        var existingIds = {};
        var existingAudio = {};
        (show.episodes || []).forEach(function (ep) {
          if (ep.id) existingIds[ep.id] = true;
          if (ep.audioUrl) existingAudio[ep.audioUrl] = true;
        });
        var fresh = [];
        items.forEach(function (item) {
          if (!item || String(item.audioArtist || '').indexOf('سبحان گنجی') === -1) return;
          var epId = 'ganjoor-' + item.id;
          if (existingIds[epId] || (item.mp3Url && existingAudio[item.mp3Url])) return;
          var fullTitle = String(item.poemFullTitle || '').trim();
          var poet = fullTitle.split('»')[0].trim();
          var rawTitle = String(item.audioTitle || '').trim();
          var title = rawTitle.indexOf(poet) === 0 ? rawTitle : (poet + ' — ' + rawTitle);
          var lines = String(item.plainText || '').replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
          var excerpt = lines.slice(0, 2).join(' / ');
          fresh.push({
            id: epId,
            title: title,
            titleEn: title,
            description: excerpt ? (fullTitle + ' — ' + excerpt.slice(0, 130) + (excerpt.length > 130 ? '…' : '')) : fullTitle,
            descriptionEn: fullTitle + ' — Recited by Sobhan Ganji',
            pubDate: item.publishDate ? String(item.publishDate).slice(0, 10) : undefined,
            link: item.poemFullUrl ? ('https://ganjoor.net' + item.poemFullUrl) : 'https://ava.ganjoor.net/',
            audioUrl: item.mp3Url
          });
        });
        if (fresh.length > 0) {
          fresh.sort(function (a, b) {
            return String(b.pubDate || '').localeCompare(String(a.pubDate || ''));
          });
          livePodEpisodesByShow[show.id] = fresh.concat(show.episodes || []);
          var resolvedGanjoor = false;
          if (pendingPodDeepLink && (!pendingPodDeepLink.showId || pendingPodDeepLink.showId === show.id)) {
            if (fresh.some(function (f) { return f.id === pendingPodDeepLink.epId; })) {
              selectedPodShowId = show.id;
              selectedPodEpByShow[show.id] = pendingPodDeepLink.epId;
              pendingPodDeepLink = null;
              resolvedGanjoor = true;
            }
          }
          if (activeMode === 'podcasts') {
            render();
            if (resolvedGanjoor) {
              loadPodcastEpisodeAudio(true, true);
              focusDeepLinkedPodcast();
            }
          }
        }
      }).catch(function () {
        // Silent fallback to bundled Ganjoor archive
      }).then(function () {
        pendingPodSyncs = Math.max(0, pendingPodSyncs - 1);
        if (pendingPodSyncs === 0 && pendingPodDeepLink) {
          pendingPodDeepLink = null;
        }
      });
    }

    var ganjoorShowInit = podcasts.find(function (s) { return s.id === 'ganjoor'; });
    if (ganjoorShowInit) {
      syncGanjoorApi(ganjoorShowInit);
    }

    // Initialize audio source for initial podcast episode if entering on podcasts mode
    loadPodcastEpisodeAudio(activeMode === 'podcasts' && hasPodDeepLink, true);

    function toSpotifyEmbedUrl(url) {
      if (!url) return links.spotifyEmbedUrl || '';
      var m = String(url).match(/open\.spotify\.com\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/);
      if (m) {
        return 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] + '?utm_source=generator&theme=0';
      }
      return links.spotifyEmbedUrl || '';
    }

    function openSpotifyForTrack(tr, alb) {
      var targetUrl = (tr && tr.spotifyUrl) || (alb && alb.spotifyUrl) || links.spotifyUrl || '';
      spotifyEmbedSrc = toSpotifyEmbedUrl(targetUrl);
      showSpotifyEmbed = true;
    }

    function toYoutubeEmbedUrl(videoId, playlistId, autoplay) {
      var ap = autoplay ? '&autoplay=1' : '';
      if (videoId && playlistId) {
        return 'https://www.youtube.com/embed/' + videoId + '?list=' + playlistId + '&rel=0' + ap;
      }
      if (videoId) {
        return 'https://www.youtube.com/embed/' + videoId + '?rel=0' + ap;
      }
      if (playlistId) {
        return 'https://www.youtube.com/embed/videoseries?list=' + playlistId + '&rel=0' + ap;
      }
      return '';
    }

    function getActiveYoutubeInfo(selectedAlbum, activeTrack) {
      var trList = selectedAlbum && selectedAlbum.tracks ? selectedAlbum.tracks : [];
      var target =
        (ytTrackId && trList.find(function (t) { return t.id === ytTrackId; })) ||
        (activeTrack && trList.some(function (t) { return t.id === activeTrack.id; }) ? activeTrack : null) ||
        trList.find(function (t) { return Boolean(t.youtubeVideoId); }) ||
        trList[0] ||
        null;
      var vid = target && target.youtubeVideoId ? target.youtubeVideoId : '';
      var pl = selectedAlbum && selectedAlbum.youtubePlaylistId ? selectedAlbum.youtubePlaylistId : '';
      var embedUrl = toYoutubeEmbedUrl(vid, pl, ytAutoplay);
      var watchUrl = vid
        ? ('https://www.youtube.com/watch?v=' + vid + (pl ? '&list=' + pl : ''))
        : (pl ? ('https://www.youtube.com/playlist?list=' + pl) : (links.youtubeReleases || 'https://www.youtube.com/@SobhanGanji/releases'));
      return { track: target, embedUrl: embedUrl, watchUrl: watchUrl };
    }

    function openYoutubeForTrack(tr, alb, autoplay) {
      pauseAudio();
      pausePodcastAudio();
      if (tr) {
        ytTrackId = tr.id;
      } else if (alb && alb.tracks && alb.tracks[0]) {
        ytTrackId = alb.tracks[0].id;
      }
      ytAutoplay = autoplay !== false;
      showYoutubeEmbed = true;
    }

    function scrollStageIfNeeded(alwaysScroll) {
      var stageEl = document.getElementById('sg-listen-stage');
      if (stageEl) {
        var rect = stageEl.getBoundingClientRect();
        if (alwaysScroll || rect.top < 76 || rect.top > window.innerHeight * 0.4) {
          stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }

    function updateScrubberDom() {
      var isFa = getLang() === 'fa';
      var pct = durationSec > 0 ? Math.max(0, Math.min(100, (progressSec / durationSec) * 100)) : 0;
      var timeStr = fmtDigits(fmtTime(progressSec), isFa) + ' / ' + fmtDigits(fmtTime(durationSec), isFa);
      var ipodFill = document.getElementById('sg-ipod-bar-fill');
      var ipodTime = document.getElementById('sg-ipod-time');
      var compTime = document.getElementById('sg-shuffle-time');
      if (ipodFill) {
        ipodFill.style.width = pct.toFixed(1) + '%';
      }
      if (ipodTime && !ipodVolNotice) {
        ipodTime.textContent = timeStr;
      }
      if (compTime) {
        compTime.textContent = timeStr;
      }
    }

    function pushIpodMode(nextMode, nextTitle, nextSel, nextScope, nextFilter) {
      ipodHistory.push({
        mode: ipodMode,
        title: ipodTitle,
        sel: ipodSel,
        scope: ipodScopeAlbumId,
        filter: ipodPlaylistFilter
      });
      if (ipodHistory.length > 8) ipodHistory = ipodHistory.slice(ipodHistory.length - 8);
      ipodMode = nextMode;
      ipodTitle = nextTitle || 'iPod';
      ipodSel = nextSel || 0;
      ipodScopeAlbumId = typeof nextScope === 'undefined' ? ipodScopeAlbumId : nextScope;
      if (typeof nextFilter !== 'undefined') ipodPlaylistFilter = nextFilter;
    }

    function ipodMenuBack() {
      var prev = ipodHistory.pop();
      if (prev) {
        ipodMode = prev.mode;
        ipodTitle = prev.title;
        ipodSel = prev.sel;
        ipodScopeAlbumId = prev.scope;
        ipodPlaylistFilter = prev.filter || 'all';
      } else if (ipodMode === 'now') {
        ipodMode = 'menu';
        ipodTitle = 'iPod';
        ipodSel = 0;
      }
    }

    function flashIpodVolume(nextVol) {
      var isFaNow = getLang() === 'fa';
      var pct = Math.round(nextVol * 100);
      ipodVolNotice = isFaNow ? ('صدا ' + fmtPct(pct, true)) : ('Volume ' + pct + '%');
      var tEl = document.getElementById('sg-ipod-time');
      if (tEl) tEl.textContent = ipodVolNotice;
      if (ipodVolTimer) window.clearTimeout(ipodVolTimer);
      ipodVolTimer = window.setTimeout(function () {
        ipodVolNotice = '';
        var el = document.getElementById('sg-ipod-time');
        if (el) {
          var isFa2 = getLang() === 'fa';
          el.textContent = fmtDigits(fmtTime(progressSec), isFa2) + ' / ' + fmtDigits(fmtTime(durationSec), isFa2);
        }
      }, 1200);
    }

    function getIpodItems(isFa, selectedAlbum) {
      var studioAlbums = albums.filter(function (a) { return a.releaseKind === 'album'; });
      var eps = albums.filter(function (a) { return a.releaseKind === 'ep'; });
      var singlesAlg = albums.find(function (a) { return a.releaseKind === 'single'; });
      var singlesCount = singlesAlg && singlesAlg.tracks ? singlesAlg.tracks.length : 0;

      if (ipodMode === 'menu') {
        return [
          { id: 'playlists', label: isFa ? 'پلی‌لیست‌ها' : 'Playlists', chev: true, act: 'playlists' },
          { id: 'artists', label: isFa ? 'هنرمند' : 'Artists', chev: true, act: 'artists' },
          { id: 'songs', label: isFa ? 'همه قطعات' : 'Songs', chev: true, act: 'songs' },
          { id: 'settings', label: isFa ? 'تنظیمات' : 'Settings', chev: true, act: 'settings' }
        ];
      }
      if (ipodMode === 'playlists') {
        return [
          { id: 'pl-all', label: isFa ? 'همه قطعات' : 'All Songs', chev: true, act: 'pl-all' },
          { id: 'pl-album', label: isFa ? ('آلبوم‌ها (' + fmtDigits(studioAlbums.length, true) + ')') : ('Studio Albums (' + studioAlbums.length + ')'), chev: true, act: 'pl-album' },
          { id: 'pl-ep', label: isFa ? ('مینی‌آلبوم‌ها (' + fmtDigits(eps.length, true) + ')') : ('EPs (' + eps.length + ')'), chev: true, act: 'pl-ep' },
          { id: 'pl-single', label: isFa ? ('تک‌آهنگ‌ها (' + fmtDigits(singlesCount, true) + ')') : ('Singles (' + singlesCount + ')'), chev: true, act: 'pl-single' }
        ];
      }
      if (ipodMode === 'artists') {
        return [
          { id: 'artist-sg', label: isFa ? 'سبحان گنجی' : 'Sobhan Ganji', chev: true, act: 'artist-sg' }
        ];
      }
      if (ipodMode === 'albums') {
        var list = ipodPlaylistFilter === 'all'
          ? albums
          : albums.filter(function (a) { return a.releaseKind === ipodPlaylistFilter; });
        return list.map(function (alb) {
          return { id: alb.id, label: isFa ? alb.title : (alb.titleEn || alb.title), chev: true, act: 'album', albumId: alb.id };
        });
      }
      if (ipodMode === 'songs') {
        var scoped = ipodScopeAlbumId ? albums.find(function (a) { return a.id === ipodScopeAlbumId; }) : null;
        var pairs = scoped
          ? scoped.tracks.map(function (tr) { return { album: scoped, track: tr }; })
          : allTracks;
        return pairs.map(function (p) {
          return {
            id: p.track.id,
            label: isFa ? p.track.title : (p.track.titleEn || p.track.title),
            chev: false,
            act: 'song',
            albumId: p.album.id,
            trackId: p.track.id
          };
        });
      }
      if (ipodMode === 'settings') {
        return [
          { id: 'set-shuffle', label: isFa ? ('پخش تصادفی: ' + (shuffleMode ? 'روشن' : 'خاموش')) : ('Shuffle: ' + (shuffleMode ? 'On' : 'Off')), chev: false, act: 'set-shuffle' },
          { id: 'set-about', label: isFa ? 'درباره' : 'About', chev: true, act: 'about' }
        ];
      }
      if (ipodMode === 'about') {
        return [
          { id: 'ab-artist', label: isFa ? 'سبحان گنجی' : 'Sobhan Ganji', chev: false, act: 'noop' },
          { id: 'ab-count', label: isFa ? (fmtDigits(allTracks.length, true) + ' قطعه') : (allTracks.length + ' songs'), chev: false, act: 'noop' }
        ];
      }
      return [];
    }

    function executeIpodItem(item, selectedAlbum) {
      if (!item || item.act === 'noop') return;
      var isFa = getLang() === 'fa';
      if (item.act === 'playlists') { pushIpodMode('playlists', isFa ? 'پلی‌لیست‌ها' : 'Playlists', 0, null, 'all'); render(); return; }
      if (item.act === 'artists') { pushIpodMode('artists', isFa ? 'هنرمند' : 'Artists', 0, null, 'all'); render(); return; }
      if (item.act === 'artist-sg') {
        var curAlbIdx = Math.max(0, albums.findIndex(function (a) { return a.id === selectedAlbum.id; }));
        pushIpodMode('albums', isFa ? 'سبحان گنجی' : 'Sobhan Ganji', curAlbIdx, null, 'all');
        render();
        return;
      }
      if (item.act === 'songs') { pushIpodMode('songs', isFa ? 'همه قطعات' : 'Songs', 0, null, 'all'); render(); return; }
      if (item.act === 'settings') { pushIpodMode('settings', isFa ? 'تنظیمات' : 'Settings', 0); render(); return; }
      if (item.act === 'about') { pushIpodMode('about', isFa ? 'درباره' : 'About', 0); render(); return; }
      if (item.act === 'pl-all') { pushIpodMode('songs', isFa ? 'همه قطعات' : 'All Songs', 0, null, 'all'); render(); return; }
      if (item.act === 'pl-album') { pushIpodMode('albums', isFa ? 'آلبوم‌ها' : 'Albums', 0, null, 'album'); render(); return; }
      if (item.act === 'pl-ep') { pushIpodMode('albums', isFa ? 'مینی‌آلبوم‌ها' : 'EPs', 0, null, 'ep'); render(); return; }
      if (item.act === 'pl-single') {
        var sgAlb = albums.find(function (a) { return a.releaseKind === 'single'; });
        if (sgAlb) {
          selectedAlbumId = sgAlb.id;
          pushIpodMode('songs', isFa ? sgAlb.title : (sgAlb.titleEn || sgAlb.title), 0, sgAlb.id, 'single');
        }
        render();
        return;
      }
      if (item.act === 'album') {
        selectedAlbumId = item.albumId;
        var foundAlb = albums.find(function (a) { return a.id === item.albumId; });
        var albLabel = foundAlb ? (isFa ? foundAlb.title : (foundAlb.titleEn || foundAlb.title)) : 'Album';
        pushIpodMode('songs', albLabel, 0, item.albumId, ipodPlaylistFilter);
        render();
        return;
      }
      if (item.act === 'song') {
        selectedAlbumId = item.albumId;
        var pair = allTracks.find(function (p) { return p.track.id === item.trackId; });
        if (pair) {
          pausePodcastAudio();
          ytAutoplay = false;
          if (pair.track.youtubeVideoId) ytTrackId = pair.track.id;
          activeTrackId = pair.track.id;
          progressSec = 0;
          if (pair.track.sampleAudioUrl) {
            startCurrentTrackAudio();
            spotifyEmbedSrc = toSpotifyEmbedUrl(pair.track.spotifyUrl || pair.album.spotifyUrl);
          } else if (pair.track.youtubeVideoId || pair.album.youtubePlaylistId) {
            openYoutubeForTrack(pair.track, pair.album, true);
          } else {
            pauseAudio();
            openSpotifyForTrack(pair.track, pair.album);
          }
        }
        pushIpodMode('now', isFa ? 'در حال پخش' : 'Now Playing', 0, ipodScopeAlbumId, ipodPlaylistFilter);
        render();
        return;
      }
      if (item.act === 'set-shuffle') { shuffleMode = !shuffleMode; render(); }
    }

    audioEl.addEventListener('loadedmetadata', function () {
      if (audioEl.duration && !isNaN(audioEl.duration)) {
        durationSec = Math.round(audioEl.duration);
        updateScrubberDom();
      }
    });

    audioEl.addEventListener('timeupdate', function () {
      if (audioEl.duration && !isNaN(audioEl.duration)) {
        durationSec = Math.round(audioEl.duration);
        progressSec = Math.floor(audioEl.currentTime);
        updateScrubberDom();
      }
    });

    audioEl.addEventListener('ended', function () {
      isPlaying = false;
      progressSec = 0;
      stepTrack(1);
    });

    var brokenIds = {};
    var failStreak = 0;
    var shuffleBag = [];
    var shuffleHistory = [];

    audioEl.addEventListener('playing', function () { failStreak = 0; });

    audioEl.addEventListener('error', function () {
      if (!audioEl.getAttribute('src') || !audioEl.error) return;
      if (activeTrackId) brokenIds[activeTrackId] = true;
      failStreak++;
      if (failStreak > playableTracks.length) {
        isPlaying = false;
        render();
        return;
      }
      stepTrack(1);
    });

    function startCurrentTrackAudio(quietAutoplay) {
      pausePodcastAudio();
      var pair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
      var sampleUrl = assetUrl(pair && pair.track && pair.track.sampleAudioUrl);
      if (!sampleUrl) {
        audioEl.pause();
        audioEl.removeAttribute('src');
        audioEl.load();
        isPlaying = false;
        progressSec = 0;
        return;
      }
      if (audioEl.getAttribute('src') !== sampleUrl) {
        audioEl.pause();
        audioEl.src = sampleUrl;
        audioEl.load();
      }
      audioEl.volume = isMuted ? 0 : volume;
      isPlaying = true;
      audioEl.play().catch(function () {
        isPlaying = false;
        render();
      });
    }

    function pauseAudio() {
      audioEl.pause();
      isPlaying = false;
    }

    function livePlayable() {
      return playableTracks.filter(function (item) { return !brokenIds[item.track.id]; });
    }

    function pickShuffle(live) {
      shuffleBag = shuffleBag.filter(function (it) { return !brokenIds[it.track.id]; });
      if (!shuffleBag.length) {
        shuffleBag = live.filter(function (it) { return it.track.id !== activeTrackId; });
        if (!shuffleBag.length) shuffleBag = live.slice();
        for (var i = shuffleBag.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = shuffleBag[i]; shuffleBag[i] = shuffleBag[j]; shuffleBag[j] = t;
        }
      }
      return shuffleBag.pop();
    }

    function stepTrack(dir) {
      var live = livePlayable();
      if (!live.length) {
        pauseAudio();
        render();
        return;
      }

      if (shuffleMode) {
        var nextPick = null;
        if (dir < 0 && shuffleHistory.length) {
          while (shuffleHistory.length) {
            var prev = shuffleHistory.pop();
            if (!brokenIds[prev.track.id]) { nextPick = prev; break; }
          }
        }
        if (!nextPick) {
          var cur = allTracks.find(function (p) { return p.track.id === activeTrackId; });
          if (cur && dir > 0 && !brokenIds[cur.track.id]) shuffleHistory.push(cur);
          nextPick = pickShuffle(live);
        }
        if (nextPick) {
          selectedAlbumId = nextPick.album.id;
          activeTrackId = nextPick.track.id;
        }
      } else {
        var alb = albums.find(function (a) { return a.id === selectedAlbumId; }) || albums[0];
        var albLive = alb && alb.tracks ? alb.tracks.filter(function (t) { return t.sampleAudioUrl && !brokenIds[t.id]; }) : [];
        if (albLive.length > 0) {
          var idx = alb.tracks.findIndex(function (t) { return t.id === activeTrackId; });
          for (var offset = 1; offset <= alb.tracks.length; offset++) {
            var nextIdx = (((idx === -1 ? 0 : idx) + dir * offset) % alb.tracks.length + alb.tracks.length) % alb.tracks.length;
            var cand = alb.tracks[nextIdx];
            if (cand.sampleAudioUrl && !brokenIds[cand.id]) {
              activeTrackId = cand.id;
              break;
            }
          }
        } else if (alb && alb.tracks && alb.tracks.length) {
          var curIdx = alb.tracks.findIndex(function (t) { return t.id === activeTrackId; });
          var targetIdx = (((curIdx === -1 ? 0 : curIdx) + dir) % alb.tracks.length + alb.tracks.length) % alb.tracks.length;
          var targetTr = alb.tracks[targetIdx];
          activeTrackId = targetTr.id;
          pauseAudio();
          openSpotifyForTrack(targetTr, alb);
          render();
          return;
        }
      }
      progressSec = 0;
      startCurrentTrackAudio();
      render();
    }

    function renderCatalogTiles(labelFa, labelEn, items, selectedAlbum, isFa) {
      if (!items.length) return '';
      var tiles = items
        .map(function (al) {
          var isSel = activeMode === 'music' && al.id === selectedAlbum.id;
          var art = assetUrl(al.artworkUrl || './assets/listen_page.jpg');
          var alTitle = isFa ? al.title : al.titleEn || al.title;
          var playableCount = al.tracks.filter(function (t) { return Boolean(t.sampleAudioUrl); }).length;
          var poetsSummary = al.poets && al.poets.length
            ? (isFa ? 'شاعر: ' + al.poets.slice(0, 2).join('، ') + (al.poets.length > 2 ? ' و…' : '') : 'Poets: ' + al.poets.length)
            : '';
          return (
            '<button type="button" class="album-tile' + (isSel ? ' is-selected' : '') + '" data-album-id="' + esc(al.id) + '">' +
            '<div class="album-tile-cover-wrap">' +
            '<img src="' + esc(art) + '" alt="' + esc(alTitle) + '" class="album-tile-cover" loading="lazy" />' +
            '<span class="album-tile-play">' + (isSel && isPlaying ? '⏸' : '▶') + '</span>' +
            '</div>' +
            '<div style="min-width:0;">' +
            '<div style="font-size:13px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(alTitle) + '</div>' +
            '<div class="font-mono-tabular" style="font-size:11px;color:#888;margin-top:2px;">' +
            fmtDigits(al.tracks.length, isFa) + (isFa ? ' قطعه' : ' tracks') +
            (playableCount > 0 ? ' · ' + fmtDigits(playableCount, isFa) + (isFa ? ' پخش مستقیم' : ' playable') : ' · ' + (isFa ? 'اسپاتیفای' : 'Spotify')) +
            '</div>' +
            (poetsSummary ? '<div style="font-size:11px;color:#999;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(poetsSummary) + '</div>' : '') +
            '</div></button>'
          );
        })
        .join('');
      return (
        '<div>' +
        '<h4 class="listen-catalog-group-title">' + (isFa ? labelFa : labelEn) + '</h4>' +
        '<div class="listen-bottom-grid">' + tiles + '</div>' +
        '</div>'
      );
    }

    function renderPodcastDeskHtml(isFa) {
      var podInfo = getActivePodEpisode();
      if (!podInfo || !podInfo.show) return '';
      var activeShow = podInfo.show;
      var activeEps = podInfo.episodes;
      var activeEp = podInfo.episode;

      var showTabsHtml = podcasts.map(function (show, idx) {
        var isSel = show.id === activeShow.id;
        var showEps = getPodEpisodes(show);
        var countOrEmbedLabel = show.embedUrl
          ? (isFa ? 'فید زنده Acast' : 'Acast Live Feed')
          : (fmtDigits(showEps.length, isFa) + (isFa ? ' اپیزود' : ' episodes'));
        return (
          '<button type="button" class="podcast-show-tab' + (isSel ? ' is-selected' : '') + '" data-pod-show="' + esc(show.id) + '">' +
          '<img src="' + esc(assetUrl(show.coverUrl)) + '" alt="' + esc(isFa ? show.title : show.titleEn) + '" referrerpolicy="no-referrer" class="podcast-show-cover" />' +
          '<div style="min-width:0;flex:1;">' +
          '<div class="font-mono-tabular" style="font-size:11px;color:#999;">' +
          fmtDigits(String(idx + 1).padStart(2, '0'), isFa) + ' · ' + countOrEmbedLabel +
          '</div>' +
          '<div style="font-size:16px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + esc(isFa ? show.title : show.titleEn) + '</div>' +
          '<div style="font-size:11px;color:#999;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + esc(isFa ? show.tagline : show.taglineEn) + '</div>' +
          '</div></button>'
        );
      }).join('');

      var deckBodyHtml = '';
      if (activeShow.embedUrl) {
        deckBodyHtml =
          '<iframe title="' + esc(isFa ? activeShow.title : activeShow.titleEn) + '" src="' + esc(activeShow.embedUrl) + '" frameborder="0" width="100%" height="630px" allow="autoplay; clipboard-write; encrypted-media" style="width:100%;height:630px;border:1px solid #d4d4db;border-radius:12px;display:block;background:#0c0c10;" loading="lazy"></iframe>';
      } else if (activeEp) {
        if (activeEp.youtubeId) {
          deckBodyHtml =
            '<div class="cinema-iframe-wrap" style="border:1px solid #d4d4db;border-radius:12px;overflow:hidden;">' +
            '<iframe title="' + esc(activeEp.title) + '" class="cinema-iframe" src="https://www.youtube.com/embed/' + esc(activeEp.youtubeId) + '?rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>' +
            '</div>' +
            '<div>' +
            '<div class="font-mono-tabular" style="font-size:12px;color:#52525b;margin-bottom:6px;">' +
            esc(isFa ? activeShow.title : activeShow.titleEn) +
            (activeEp.pubDate ? ' · ' + esc(fmtDigits(activeEp.pubDate, isFa)) : '') +
            ' · YouTube Episode</div>' +
            '<h3 style="margin:0 0 8px;font-size:20px;font-weight:900;color:#18181b;line-height:1.45;">' + esc(isFa ? activeEp.title : activeEp.titleEn || activeEp.title) + '</h3>' +
            ((activeEp.description || activeEp.descriptionEn)
              ? '<p style="margin:0;font-size:13px;color:#3f3f46;line-height:1.75;">' + esc(isFa ? activeEp.description : activeEp.descriptionEn || activeEp.description) + '</p>'
              : '') +
            '</div>';
        } else if (activeEp.audioUrl) {
          var durVal = podDurationSec > 0 ? fmtTime(podDurationSec) : (activeEp.duration || '—');
          var progressPct = podDurationSec > 0 ? Math.min(100, (podProgressSec / podDurationSec) * 100) : 0;
          deckBodyHtml =
            '<div class="pod-ep-header" style="display:flex;align-items:flex-start;gap:16px;">' +
            '<img class="pod-active-cover" src="' + esc(assetUrl(activeEp.thumbnailUrl || activeShow.coverUrl)) + '" alt="' + esc(activeShow.title) + '" referrerpolicy="no-referrer" style="width:88px;height:88px;object-fit:cover;border:1px solid #d4d4db;border-radius:8px;flex-shrink:0;" />' +
            '<div style="min-width:0;flex:1;">' +
            '<div class="font-mono-tabular" style="font-size:12px;color:#52525b;margin-bottom:4px;">' +
            esc(isFa ? activeShow.title : activeShow.titleEn) +
            (activeEp.pubDate ? ' · ' + esc(fmtDigits(activeEp.pubDate, isFa)) : '') +
            ' · ' + esc(fmtDigits(durVal, isFa)) +
            '</div>' +
            '<h3 style="margin:0 0 6px;font-size:20px;font-weight:900;color:#18181b;line-height:1.45;">' + esc(isFa ? activeEp.title : activeEp.titleEn || activeEp.title) + '</h3>' +
            ((activeEp.description || activeEp.descriptionEn)
              ? '<p style="margin:0;font-size:13px;color:#3f3f46;line-height:1.7;">' + esc(isFa ? activeEp.description : activeEp.descriptionEn || activeEp.description) + '</p>'
              : '') +
            '</div></div>' +

            '<div id="sg-pod-scrub" dir="ltr" role="slider" tabindex="0" class="radio-dial-glass">' +
            '<div class="radio-dial-scale font-mono-tabular"><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span></div>' +
            '<div class="radio-dial-track"><div id="sg-pod-bar-fill" class="radio-dial-fill" style="width:' + progressPct + '%;"></div></div>' +
            '<div class="font-mono-tabular" style="margin-top:8px;display:flex;justify-content:space-between;font-size:11px;color:#3f3f46;">' +
            '<span id="sg-pod-cur">' + fmtDigits(fmtTime(podProgressSec), isFa) + '</span>' +
            '<span id="sg-pod-freq" style="color:#e7010e;font-weight:800;">FM ' + (88 + (progressPct / 100) * 20).toFixed(1) + ' MHz</span>' +
            '<span id="sg-pod-dur">' + fmtDigits(durVal, isFa) + '</span>' +
            '</div></div>' +

            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
            '<button type="button" id="sg-pod-play" class="btn btn-red" style="height:42px;padding:0 18px;border-radius:999px;">' +
            (podIsLoading ? (isFa ? 'در حال بارگذاری…' : 'Loading…') : (podIsPlaying ? (isFa ? '⏸ توقف' : '⏸ Pause') : (isFa ? '▶ پخش اپیزود' : '▶ Play Episode'))) +
            '</button>' +
            '<button type="button" id="sg-pod-rw" class="btn radio-btn-light font-mono-tabular" style="height:42px;">↺ ' + fmtDigits('15', isFa) + 's</button>' +
            '<button type="button" id="sg-pod-ff" class="btn radio-btn-light font-mono-tabular" style="height:42px;">↻ ' + fmtDigits('30', isFa) + 's</button>' +
            '<button type="button" id="sg-pod-rate" class="btn radio-btn-light font-mono-tabular" style="height:42px;">' + fmtDigits(podRate, isFa) + '×</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
            '<div class="radio-knob-shell">' +
            '<button type="button" id="sg-pod-mute" class="btn" style="padding:4px 8px;border:none;background:transparent;color:#18181b;">' + (podMuted || podVolume === 0 ? '🔇' : '🔊') + '</button>' +
            '<input type="range" id="sg-pod-vol" dir="ltr" min="0" max="1" step="0.05" value="' + (podMuted ? 0 : podVolume) + '" class="scrubber" style="width:82px;" />' +
            '</div><span class="radio-hw-dial" aria-hidden="true"></span></div></div>' +

            (podAudioError
              ? '<div style="border:1px solid #fecaca;background:#fef2f2;border-radius:12px;padding:12px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12px;">' +
                '<span style="color:#991b1b;">' + (isFa ? 'فایل صوتی این اپیزود روی سرور مبدا در دسترس نیست؛ می‌توانید از صفحه اصلی بشنوید.' : 'Remote stream temporarily unavailable on host; open source episode page directly.') + '</span>' +
                (activeEp.link ? '<a href="' + esc(activeEp.link) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red" style="padding:6px 12px;font-size:11px;border-radius:999px;">' + (isFa ? 'شنیدن در مبدا ↗' : 'Open Source ↗') + '</a>' : '') +
                '</div>'
              : '') +

            (activeEp.telegramPost
              ? '<div><button type="button" id="sg-pod-tg-toggle" style="background:none;border:none;color:#e7010e;font-size:12px;font-weight:700;cursor:pointer;padding:0;">' +
                (podShowTgEmbed ? (isFa ? 'بستن کارت تلگرام صداستان' : 'Hide Telegram Card') : (isFa ? 'نمایش پست اصلی در تلگرام صداستان' : 'Show Telegram Post')) +
                '</button>' +
                (podShowTgEmbed
                  ? '<div style="margin-top:10px;border:1px solid #d4d4db;border-radius:12px;background:#ffffff;overflow:hidden;"><iframe title="' + esc(activeEp.title) + '" src="https://t.me/' + esc(activeEp.telegramPost) + '?embed=1" style="width:100%;min-height:260px;border:0;" loading="lazy"></iframe></div>'
                  : '') +
                '</div>'
              : '');
        } else {
          deckBodyHtml =
            '<div class="pod-ep-header" style="display:flex;align-items:flex-start;gap:16px;">' +
            '<img src="' + esc(assetUrl(activeShow.coverUrl)) + '" alt="' + esc(activeShow.title) + '" referrerpolicy="no-referrer" style="width:76px;height:76px;object-fit:cover;border:1px solid #d4d4db;border-radius:8px;flex-shrink:0;" />' +
            '<div style="min-width:0;flex:1;">' +
            '<div class="font-mono-tabular" style="font-size:12px;color:#52525b;margin-bottom:4px;">' +
            esc(isFa ? activeShow.title : activeShow.titleEn) +
            (activeEp.pubDate ? ' · ' + esc(fmtDigits(activeEp.pubDate, isFa)) : '') +
            '</div>' +
            '<h3 style="margin:0 0 8px;font-size:20px;font-weight:900;color:#18181b;line-height:1.45;">' + esc(isFa ? activeEp.title : activeEp.titleEn || activeEp.title) + '</h3>' +
            ((activeEp.description || activeEp.descriptionEn)
              ? '<p style="margin:0;font-size:13px;color:#3f3f46;line-height:1.8;white-space:pre-line;">' + esc(isFa ? activeEp.description : activeEp.descriptionEn || activeEp.description) + '</p>'
              : '') +
            '</div></div>' +
            (activeEp.telegramPost
              ? '<div style="border:1px solid #d4d4db;border-radius:12px;background:#ffffff;overflow:hidden;"><iframe title="' + esc(activeEp.title) + '" src="https://t.me/' + esc(activeEp.telegramPost) + '?embed=1" style="width:100%;min-height:300px;border:0;" loading="lazy"></iframe></div>'
              : '');
        }

        deckBodyHtml +=
          '<div style="padding-top:16px;border-top:1px solid #e2e2e7;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
          '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="sg-pod-prev" class="btn radio-btn-light" ' + (activeEps.length <= 1 ? 'disabled style="opacity:0.4;"' : '') + '>' + (isFa ? '→ اپیزود قبلی' : '← Previous') + '</button>' +
          '<button type="button" id="sg-pod-next" class="btn radio-btn-light" ' + (activeEps.length <= 1 ? 'disabled style="opacity:0.4;"' : '') + '>' + (isFa ? 'اپیزود بعدی ←' : 'Next →') + '</button>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
          shareButtonHtml({
            url: buildShareUrl('listen/podcasts/', { show: activeShow.id, ep: activeEp.id }),
            title: (isFa ? activeShow.title : activeShow.titleEn) + ' — ' + (isFa ? activeEp.title : activeEp.titleEn || activeEp.title),
            isFa: isFa,
            variant: 'kindle',
            label: isFa ? 'اشتراک‌گذاری اپیزود' : 'Share Episode'
          }) +
          (activeEp.link
            ? '<a href="' + esc(activeEp.link) + '" target="_blank" rel="noopener noreferrer" class="btn radio-btn-light">' + (isFa ? 'باز کردن در منبع اصلی ↗' : 'Open Episode ↗') + '</a>'
            : '') +
          '</div>' +
          '</div>';
      }

      var qPod = podSearchQuery.trim().toLowerCase();
      var visibleEps = qPod
        ? activeEps.filter(function (ep) {
            return (ep.title + ' ' + (ep.titleEn || '') + ' ' + (ep.description || '')).toLowerCase().indexOf(qPod) !== -1;
          })
        : activeEps;

      var queueRowsHtml = visibleEps.map(function (ep) {
        var idx = activeEps.findIndex(function (x) { return x.id === ep.id; });
        var isEpSel = activeEp && ep.id === activeEp.id;
        var kindLabel = ep.youtubeId
          ? (isFa ? 'ویدیو یوتیوب' : 'YouTube Video')
          : ep.audioUrl
          ? (isFa ? 'فایل صوتی' : 'Audio')
          : (isFa ? 'پست صداستان' : 'SedaSetan Post');
        return (
          '<div role="button" tabindex="0" class="podcast-ep-row' + (isEpSel ? ' is-selected' : '') + '" data-pod-ep="' + esc(ep.id) + '">' +
          (ep.thumbnailUrl
            ? '<img src="' + esc(assetUrl(ep.thumbnailUrl)) + '" alt="' + esc(ep.title) + '" referrerpolicy="no-referrer" class="podcast-ep-thumb" />'
            : '<span class="podcast-ep-index font-mono-tabular">' + (isEpSel && ep.audioUrl ? '▶' : fmtDigits(String(idx + 1).padStart(2, '0'), isFa)) + '</span>') +
          '<div style="min-width:0;flex:1;">' +
          '<div style="font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(isFa ? ep.title : ep.titleEn || ep.title) + '</div>' +
          '<div class="font-mono-tabular" style="font-size:11px;color:#888;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
          kindLabel +
          (ep.pubDate ? ' · ' + fmtDigits(ep.pubDate, isFa) : '') +
          (ep.duration ? ' · ' + fmtDigits(ep.duration, isFa) : '') +
          '</div></div>' +
          shareButtonHtml({
            url: buildShareUrl('listen/podcasts/', { show: activeShow.id, ep: ep.id }),
            title: (isFa ? activeShow.title : activeShow.titleEn) + ' — ' + (isFa ? ep.title : ep.titleEn || ep.title),
            isFa: isFa,
            label: isFa ? 'اشتراک‌گذاری اپیزود' : 'Share Episode',
            iconOnly: true,
            variant: 'icon'
          }) +
          '</div>'
        );
      }).join('');

      var rightBottomHtml = activeShow.embedUrl
        ? '<div style="padding:18px;display:flex;flex-direction:column;gap:14px;">' +
          '<div style="display:flex;align-items:flex-start;gap:14px;">' +
          '<img src="' + esc(assetUrl(activeShow.coverUrl)) + '" alt="' + esc(isFa ? activeShow.title : activeShow.titleEn) + '" referrerpolicy="no-referrer" style="width:76px;height:76px;object-fit:cover;border:1px solid #2c2c34;flex-shrink:0;" />' +
          '<div style="min-width:0;">' +
          '<div class="font-mono-tabular" style="font-size:11px;font-weight:700;color:#e7010e;margin-bottom:4px;">' + (isFa ? 'پخش‌کننده زنده Acast' : 'ACAST LIVE EMBED') + '</div>' +
          '<p style="margin:0;font-size:13px;color:#d4d4d8;line-height:1.7;">' + esc(isFa ? activeShow.tagline : activeShow.taglineEn) + '</p>' +
          '</div></div>' +
          '<div style="border:1px solid #222229;background:#09090c;padding:14px;font-size:12px;color:#a4a4ae;line-height:1.75;">' +
          (isFa
            ? 'تمامی اپیزودهای پادکست صداستان به‌ترتیب از جدیدترین به قدیمی‌ترین در پلیر مقابل قابل مرور و پخش مستقیم هستند.'
            : 'All SedaSetan podcast episodes are listed in reverse chronological order inside the embedded Acast player.') +
          '</div></div>'
        : '<div class="podcast-ep-list">' +
          '<div style="padding:8px 14px;background:#09090c;border-bottom:1px solid #1c1c23;display:flex;justify-content:space-between;font-size:11px;color:#888;" class="font-mono-tabular">' +
          '<span>' + (isFa ? 'فهرست پخش' : 'PLAYLIST') + '</span>' +
          '<span>' + fmtDigits(podInfo.index + 1, isFa) + ' / ' + fmtDigits(activeEps.length, isFa) + '</span>' +
          '</div>' +
          (activeEps.length > 15
            ? '<div style="padding:10px;background:#0a0a0e;border-bottom:1px solid #1c1c23;"><input type="search" id="sg-pod-search" value="' + esc(podSearchQuery) + '" placeholder="' + (isFa ? 'جستجو در اپیزودها و اشعار…' : 'Filter episodes…') + '" style="width:100%;padding:7px 10px;background:#121218;border:1px solid #2a2a34;color:#fff;font-size:12px;outline:none;" /></div>'
            : '') +
          queueRowsHtml +
          '</div>';

      var topPct = podDurationSec > 0 ? Math.min(100, (podProgressSec / podDurationSec) * 100) : 0;
      var topMhz = (88 + (topPct / 100) * 20).toFixed(1);
      var ganjoorFeedUrl = 'https://3obhan.github.io/feeds/ganjoor.xml';
      var showRssHref = activeShow.id === 'ganjoor' ? ganjoorFeedUrl : activeShow.rssUrl;

      return (
        '<div id="sg-podcast-desk">' +
        '<div class="podcast-show-strip">' + showTabsHtml + '</div>' +
        '<div class="podcast-desk-grid">' +
        '<div class="radio-shell-wrap">' +
        '<div class="radio-handle-bar" aria-hidden="true"></div>' +
        '<div class="radio-cabinet">' +
        '<div class="radio-faceplate">' +
        '<div class="radio-top-strip">' +
        '<span style="display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:900;color:#18181b;">' +
        '<span class="radio-led' + (podIsPlaying ? ' is-on' : '') + '" aria-hidden="true"></span>' +
        esc(isFa ? 'رادیو پادکست · ' + activeShow.title : 'RADIO RECEIVER · ' + activeShow.titleEn) +
        '</span>' +
        '<div style="display:flex;align-items:center;gap:12px;font-size:12px;">' +
        shareButtonHtml({
          url: activeShow.embedUrl || !activeEp
            ? buildShareUrl('listen/podcasts/', { show: activeShow.id })
            : buildShareUrl('listen/podcasts/', { show: activeShow.id, ep: activeEp.id }),
          title: activeEp && !activeShow.embedUrl
            ? (isFa ? activeShow.title : activeShow.titleEn) + ' — ' + (isFa ? activeEp.title : activeEp.titleEn || activeEp.title)
            : (isFa ? activeShow.title : activeShow.titleEn),
          isFa: isFa,
          variant: 'kindle',
          label: activeShow.embedUrl ? (isFa ? 'اشتراک‌گذاری پادکست' : 'Share Show') : (isFa ? 'اشتراک‌گذاری اپیزود' : 'Share Episode')
        }) +
        '<a href="' + esc(showRssHref) + '" target="_blank" rel="noopener noreferrer" style="color:#3f3f46;text-decoration:none;font-weight:700;" class="font-mono-tabular">RSS ↗</a>' +
        '<button type="button" id="sg-switch-to-music" class="btn radio-btn-light" style="padding:5px 10px;font-size:11px;">' + (isFa ? 'پلیر موسیقی' : 'Music Player') + '</button>' +
        '</div></div>' +
        '<div class="radio-speaker-bar' + (podIsPlaying ? ' is-playing' : '') + '" aria-hidden="true">' +
        '<span id="sg-pod-top-freq" class="radio-badge font-mono-tabular" dir="ltr">' + (podIsPlaying ? 'ON AIR' : 'STANDBY') + ' · ' + topMhz + ' MHz</span>' +
        '</div>' +
        '<div class="podcast-deck-body"' + (activeShow.embedUrl ? ' style="padding:14px;background:#f4f4f6;"' : '') + '>' + deckBodyHtml + '</div>' +
        '</div></div>' +
        '<div class="radio-feet" aria-hidden="true"><span class="radio-foot"></span><span class="radio-foot"></span></div>' +
        '</div>' +

        '<div class="podcast-deck-card">' +
        '<div style="padding:18px;border-bottom:1px solid #222229;">' +
        '<h4 style="margin:0 0 6px;font-size:18px;font-weight:900;color:#fff;">' + esc(isFa ? activeShow.title : activeShow.titleEn) + '</h4>' +
        '<p style="margin:0 0 12px;font-size:12px;color:#a4a4ae;line-height:1.7;">' + esc(isFa ? activeShow.description : activeShow.descriptionEn) + '</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<a href="' + esc(activeShow.channelUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red" style="padding:6px 12px;font-size:11px;">' + esc(isFa ? activeShow.channelLabel : activeShow.channelLabelEn) + ' ↗</a>' +
        '<a href="' + esc(showRssHref) + '" target="_blank" rel="noopener noreferrer" class="btn" style="padding:6px 12px;font-size:11px;">' + (activeShow.id === 'sedastan' ? 'Anchor RSS ↗' : activeShow.id === 'ganjoor' ? (isFa ? 'فید RSS پادگیرها ↗' : 'Podcast RSS ↗') : 'RSS Feed ↗') + '</a>' +
        (activeShow.id === 'ganjoor' ? '<a href="' + esc(activeShow.rssUrl) + '" target="_blank" rel="noopener noreferrer" class="btn" style="padding:6px 12px;font-size:11px;color:#aaa;">Ganjoor API ↗</a>' : '') +
        (activeShow.id === 'sedastan' ? '<a href="https://t.me/SedaSetan" target="_blank" rel="noopener noreferrer" class="btn" style="padding:6px 12px;font-size:11px;">' + (isFa ? 'تلگرام @SedaSetan ↗' : 'Telegram @SedaSetan ↗') + '</a>' : '') +
        shareButtonHtml({
          url: buildShareUrl('listen/podcasts/', { show: activeShow.id }),
          title: isFa ? activeShow.title : activeShow.titleEn,
          isFa: isFa,
          label: isFa ? 'اشتراک‌گذاری پادکست' : 'Share Show'
        }) +
        '</div></div>' +
        rightBottomHtml +
        '</div>' +
        '</div></div>'
      );
    }

    function render() {
      var lang = getLang();
      var isFa = lang === 'fa';
      var selectedAlbum = albums.find(function (a) { return a.id === selectedAlbumId; }) || albums[0];
      var foundPair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
      var trackBelongsToSelected = Boolean(foundPair && foundPair.album.id === selectedAlbum.id);
      var activeAlbum = trackBelongsToSelected || isPlaying ? (foundPair ? foundPair.album : selectedAlbum) : selectedAlbum;
      var activeTrack = trackBelongsToSelected || isPlaying ? (foundPair ? foundPair.track : selectedAlbum.tracks[0]) : selectedAlbum.tracks[0];

      var eps = albums.filter(function (a) { return a.releaseKind === 'ep'; });
      var studioAlbums = albums.filter(function (a) { return a.releaseKind === 'album'; });
      var singles = albums.filter(function (a) { return a.releaseKind === 'single'; });

      var filterTabs = [
        { id: 'all', labelFa: 'همه آثار', labelEn: 'All' },
        { id: 'album', labelFa: 'آلبوم‌ها (' + fmtDigits(studioAlbums.length, true) + ')', labelEn: 'Albums (' + studioAlbums.length + ')' },
        { id: 'ep', labelFa: 'مینی‌آلبوم‌ها (' + fmtDigits(eps.length, true) + ')', labelEn: 'EPs (' + eps.length + ')' },
        { id: 'single', labelFa: 'تک‌ترک‌ها (' + fmtDigits((singles[0] ? singles[0].tracks.length : 25), true) + ')', labelEn: 'Singles (' + (singles[0] ? singles[0].tracks.length : 25) + ')' },
        { id: 'podcasts', labelFa: 'پادکست‌ها (' + fmtDigits(podcasts.length, true) + ')', labelEn: 'Podcasts (' + podcasts.length + ')' },
      ];

      var filterBarHtml =
        '<div class="listen-filter-bar">' +
        '<div class="listen-filter-tabs">' +
        filterTabs
          .map(function (tab) {
            var isTabActive = catalogFilter === tab.id;
            return (
              '<button type="button" class="btn ' + (isTabActive ? 'btn-red' : '') + '" data-listen-filter="' + tab.id + '">' +
              esc(isFa ? tab.labelFa : tab.labelEn) +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        '<span class="font-mono-tabular" style="font-size:12px;color:#888;">' +
        (activeMode === 'podcasts'
          ? (isFa ? fmtDigits(podcasts.length, true) + ' پادکست فعال' : podcasts.length + ' Podcast Shows')
          : (isFa ? fmtDigits(allTracks.length, true) + ' قطعه · ' + fmtDigits(playableTracks.length, true) + ' پخش مستقیم' : allTracks.length + ' Tracks · ' + playableTracks.length + ' Playable')) +
        '</span></div>';

      var mainStageHtml = '';
      if (activeMode === 'podcasts') {
        var podSyncInfo = getActivePodEpisode();
        if (podSyncInfo && podSyncInfo.show) {
          if (pendingPodDeepLink && pendingPodSyncs > 0) {
            syncShareQuery({ show: pendingPodDeepLink.showId || podSyncInfo.show.id, ep: pendingPodDeepLink.epId });
          } else if (podSyncInfo.show.embedUrl || !podSyncInfo.episode) {
            syncShareQuery({ show: podSyncInfo.show.id });
          } else {
            syncShareQuery({ show: podSyncInfo.show.id, ep: podSyncInfo.episode.id });
          }
        }
        mainStageHtml = renderPodcastDeskHtml(isFa);
      } else {
        syncShareQuery({ album: selectedAlbum.id, track: activeTrack ? activeTrack.id : undefined });
        var ytInfo = getActiveYoutubeInfo(selectedAlbum, activeTrack);
        var trackChangedExternally = Boolean(activeTrack && activeTrack.id !== ipodLastTrackId);
        var justStartedPlaying = isPlaying && !ipodLastPlaying;
        if (activeTrack) ipodLastTrackId = activeTrack.id;
        ipodLastPlaying = isPlaying;
        if ((trackChangedExternally && isPlaying) || (justStartedPlaying && ipodMode !== 'now')) {
          ipodMode = 'now';
        }

        var ipodItems = getIpodItems(isFa, selectedAlbum);
        if (ipodItems.length > 0) {
          ipodSel = Math.max(0, Math.min(ipodSel, ipodItems.length - 1));
        } else {
          ipodSel = 0;
        }

        var displayTitle = ipodMode === 'menu' ? 'iPod' : (ipodMode === 'now' ? (isFa ? 'در حال پخش' : 'Now Playing') : ipodTitle);
        var ipodStatusGlyph = isPlaying ? '▶' : (ipodMode === 'now' ? '❚❚' : '');
        var ipodCover = activeTrack.artworkUrl || activeAlbum.artworkUrl || '';
        var ipodPct = durationSec > 0 && activeTrack.sampleAudioUrl ? Math.max(0, Math.min(100, (progressSec / durationSec) * 100)) : 0;
        var ipodTimeTxt = ipodVolNotice || (activeTrack.sampleAudioUrl
          ? (fmtDigits(fmtTime(progressSec), isFa) + ' / ' + fmtDigits(fmtTime(durationSec), isFa))
          : (activeTrack.youtubeVideoId ? (isFa ? 'یوتیوب' : 'YouTube') : 'Spotify'));
        var effVol = isMuted ? 0 : volume;
        var perPage = 7;
        var pageStart = Math.max(0, Math.min(ipodSel - 3, ipodItems.length - perPage));
        var visibleItems = ipodItems.slice(pageStart, pageStart + perPage);

        var ipodScreenBodyHtml = '';
        if (ipodMode === 'now') {
          ipodScreenBodyHtml =
            '<div class="ipod-classic-now" dir="' + (isFa ? 'rtl' : 'ltr') + '">' +
            (ipodCover
              ? '<img src="' + esc(assetUrl(ipodCover)) + '" alt="" referrerpolicy="no-referrer" class="ipod-classic-art" />'
              : '<div class="ipod-classic-art-fallback">SG</div>') +
            '<b class="ipod-classic-now-title" dir="auto">' + esc(isFa ? activeTrack.title : (activeTrack.titleEn || activeTrack.title)) + '</b>' +
            '<span class="ipod-classic-now-album" dir="auto">' + esc(isFa ? activeAlbum.title : (activeAlbum.titleEn || activeAlbum.title)) + '</span>' +
            '<div class="ipod-classic-progress" id="sg-ipod-progress" role="slider" aria-label="Playback progress" aria-valuenow="' + Math.round(ipodPct) + '" aria-valuemin="0" aria-valuemax="100" tabindex="0">' +
            '<i class="ipod-classic-progress-fill" id="sg-ipod-bar-fill" style="width:' + ipodPct.toFixed(1) + '%;"></i>' +
            '</div>' +
            '<div class="ipod-classic-time font-mono-tabular" id="sg-ipod-time" dir="ltr">' + esc(ipodTimeTxt) + '</div>' +
            '</div>';
        } else {
          ipodScreenBodyHtml =
            '<div class="ipod-classic-list" id="sg-ipod-list" dir="' + (isFa ? 'rtl' : 'ltr') + '">' +
            visibleItems.map(function (it, j) {
              var idx = pageStart + j;
              return (
                '<button type="button" class="ipod-classic-row' + (idx === ipodSel ? ' is-sel' : '') + '" data-ipod-idx="' + idx + '">' +
                '<span class="ipod-classic-row-label" dir="auto">' + esc(it.label) + '</span>' +
                '<span class="ipod-classic-row-chev" aria-hidden="true">' + (it.chev ? (isFa ? '‹' : '›') : '') + '</span>' +
                '</button>'
              );
            }).join('') +
            '</div>';
        }

        var companionBarHtml =
          '<div class="ipod-companion-bar">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:#999;">' +
          '<button type="button" id="sg-ipod-mute-btn" class="btn" style="padding:3px 7px;font-size:11px;border-color:transparent;background:transparent;color:' + (effVol === 0 ? '#e7010e' : '#bbb') + ';">' +
          (effVol === 0 ? '✕ ' : '♪ ') + '<span class="font-mono-tabular">' + fmtPct(effVol * 100, isFa) + '</span></button>' +
          '<span class="font-mono-tabular" id="sg-shuffle-time" dir="ltr" style="color:#888;unicode-bidi:isolate;">' + esc(activeTrack.sampleAudioUrl ? (fmtDigits(fmtTime(progressSec), isFa) + ' / ' + fmtDigits(fmtTime(durationSec), isFa)) : ipodTimeTxt) + '</span>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid #222229;padding-top:10px;">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          (activeTrack.lyrics
            ? '<button type="button" id="sg-toggle-lyrics" class="btn" style="padding:4px 8px;font-size:11px;color:#e7010e;">' + (showLyrics ? (isFa ? 'بستن متن' : 'Hide Notes') : (isFa ? 'توضیح قطعه' : 'Notes')) + '</button>'
            : '') +
          (activeTrack.youtubeVideoId
            ? '<button type="button" id="sg-now-youtube" class="btn" style="padding:4px 8px;font-size:11px;color:#ff4e45;border-color:rgba(255,0,0,0.45);">▶ ' + (isFa ? 'یوتیوب' : 'YouTube') + '</button>'
            : '') +
          (activeTrack.spotifyUrl
            ? '<a href="' + esc(activeTrack.spotifyUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-spotify" style="padding:4px 8px;font-size:11px;">Spotify ↗</a>'
            : '') +
          '</div>' +
          shareButtonHtml({
            url: buildShareUrl('listen/music/', { album: activeAlbum.id, track: activeTrack.id }),
            title: (isFa ? activeAlbum.title : activeAlbum.titleEn || activeAlbum.title) + ' — ' + (isFa ? activeTrack.title : activeTrack.titleEn || activeTrack.title),
            isFa: isFa,
            label: isFa ? 'اشتراک‌گذاری قطعه' : 'Share Track',
            iconOnly: true,
            variant: 'icon'
          }) +
          '</div>' +
          (showLyrics && activeTrack.lyrics
            ? '<div style="padding:10px;background:#09090b;border:1px solid #242429;font-size:12px;color:#d4d4d8;line-height:1.75;white-space:pre-line;max-height:160px;overflow-y:auto;">' + esc(isFa ? activeTrack.lyrics : (activeTrack.lyricsEn || activeTrack.lyrics)) + '</div>'
            : '') +
          '</div>';

        var leftHardwareColumnHtml =
          '<div class="shuffle-column">' +
          '<div class="shuffle-header" style="max-width:302px;">' +
          '<span class="font-mono-tabular" style="color:#888;">APPLE IPOD CLASSIC</span>' +
          '<button type="button" id="sg-shuffle-mode" class="btn ' + (shuffleMode ? 'btn-red' : '') + '">' +
          (shuffleMode ? (isFa ? 'پخش تصادفی روشن' : 'Shuffle On') : (isFa ? 'پخش ترتیبی' : 'In Order')) +
          '</button></div>' +
          '<div class="ipod-classic" id="sg-ipod-classic" tabindex="0" aria-label="Sobhan Ganji Classic iPod">' +
          '<div class="ipod-classic-screen">' +
          '<div class="ipod-classic-bar">' +
          '<span class="ipod-classic-status" aria-hidden="true">' + ipodStatusGlyph + '</span>' +
          '<span dir="auto">' + esc(displayTitle) + '</span>' +
          '<span class="ipod-classic-bat" aria-hidden="true">▰▰▰▱</span>' +
          '</div>' +
          ipodScreenBodyHtml +
          '</div>' +
          '<div class="ipod-classic-wheel">' +
          '<span class="ipod-classic-div" style="transform:rotate(45deg) translateX(var(--ipod-div-r, 89px))" aria-hidden="true"></span>' +
          '<span class="ipod-classic-div" style="transform:rotate(135deg) translateX(var(--ipod-div-r, 89px))" aria-hidden="true"></span>' +
          '<span class="ipod-classic-div" style="transform:rotate(225deg) translateX(var(--ipod-div-r, 89px))" aria-hidden="true"></span>' +
          '<span class="ipod-classic-div" style="transform:rotate(315deg) translateX(var(--ipod-div-r, 89px))" aria-hidden="true"></span>' +
          '<div class="ipod-classic-touch" id="sg-ipod-touch"></div>' +
          '<button type="button" id="sg-ipod-menu" class="ipod-classic-menu" aria-label="Menu">menu</button>' +
          '<button type="button" id="sg-prev-track" class="ipod-classic-prev" aria-label="Previous">|&#9664;&#9664;</button>' +
          '<button type="button" id="sg-next-track" class="ipod-classic-next" aria-label="Next">&#9654;&#9654;|</button>' +
          '<button type="button" id="sg-play-toggle" class="ipod-classic-play" aria-label="Play pause">&#9654;&#10073;&#10073;</button>' +
          '<button type="button" id="sg-ipod-center" class="ipod-classic-center" aria-label="Select"></button>' +
          '</div></div>' +
          companionBarHtml +
          '</div>';

        var tracksHtml = selectedAlbum.tracks
          .map(function (tr, i) {
            var isCur = tr.id === activeTrack.id;
            var hasAudio = Boolean(tr.sampleAudioUrl);
            var isYtCur = showYoutubeEmbed && ytInfo.track && ytInfo.track.id === tr.id;
            var poetLine = isFa ? (tr.poet || 'سبحان گنجی') : (tr.poetEn || tr.poet || 'Sobhan Ganji');
            return (
              '<div class="track-row' + (isCur ? ' is-active' : '') + '" data-track-row="' + esc(tr.id) + '" role="button" tabindex="0">' +
              '<div style="display:flex;align-items:center;gap:12px;min-width:180px;flex:1;">' +
              '<button type="button" class="btn ' + (isCur && isPlaying ? 'btn-red' : '') + '" data-play-track="' + esc(tr.id) + '" style="' + (hasAudio ? '' : 'opacity:0.45;') + '">' +
              (isCur && isPlaying ? '⏸' : '▶') +
              '</button>' +
              '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:13px;font-weight:800;color:#fff;line-height:1.5;">' +
              '<span class="font-mono-tabular" style="color:#777;font-weight:400;margin-inline-end:6px;">' + fmtDigits(String(i + 1).padStart(2, '0'), isFa) + '</span>' +
              '<bdi>' + esc(isFa ? tr.title : tr.titleEn || tr.title) + '</bdi></div>' +
              '<div style="font-size:11px;color:#999;line-height:1.5;">' + esc(isFa ? 'شعر: ' + poetLine : 'Poem: ' + poetLine) +
              (hasAudio ? '' : (tr.youtubeVideoId ? ' <span class="font-mono-tabular" style="color:#888;">· YouTube</span>' : ' <span class="font-mono-tabular" style="color:#666;">· ' + (isFa ? 'اسپاتیفای' : 'Spotify') + '</span>')) +
              '</div>' +
              '</div></div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
              (tr.youtubeVideoId
                ? '<button type="button" data-yt-track="' + esc(tr.id) + '" class="btn" style="padding:4px 8px;font-size:10px;' + (isYtCur ? 'background:#ff0000;border-color:#ff0000;color:#fff;' : 'border-color:rgba(255,0,0,0.5);color:#ff4e45;') + '">▶ ' + (isFa ? 'پخش کامل یوتیوب' : 'YouTube') + '</button>'
                : '') +
              (tr.spotifyUrl
                ? '<a href="' + esc(tr.spotifyUrl) + '" target="_blank" rel="noopener noreferrer" data-external-link="1" class="btn btn-spotify" style="padding:4px 8px;font-size:10px;">Spotify ↗</a>'
                : '') +
              '<span class="font-mono-tabular" dir="ltr" style="font-size:12px;color:#888;unicode-bidi:isolate;">' + esc(fmtDigits(tr.duration || '3:20', isFa)) + '</span>' +
              shareButtonHtml({
                url: buildShareUrl('listen/music/', { album: selectedAlbum.id, track: tr.id }),
                title: (isFa ? selectedAlbum.title : selectedAlbum.titleEn || selectedAlbum.title) + ' — ' + (isFa ? tr.title : tr.titleEn || tr.title),
                isFa: isFa,
                label: isFa ? 'اشتراک‌گذاری قطعه' : 'Share Track',
                iconOnly: true,
                variant: 'icon'
              }) +
              '</div></div>'
            );
          })
          .join('');

        var hasPlayableInSelected = selectedAlbum.tracks.some(function (t) { return Boolean(t.sampleAudioUrl); });
        var hasYoutubeInSelected = Boolean(selectedAlbum.youtubePlaylistId || selectedAlbum.tracks.some(function (t) { return Boolean(t.youtubeVideoId); }));
        var albumPoetsLine = selectedAlbum.poets && selectedAlbum.poets.length
          ? (isFa ? 'شاعران: ' + selectedAlbum.poets.join('، ') : 'Poets: ' + selectedAlbum.poets.join(', '))
          : '';

        var rightWorkspaceHtml =
          '<div style="display:flex;flex-direction:column;gap:20px;min-width:0;">' +
          '<div style="background:#111114;border:1px solid #26262e;padding:18px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">' +
          '<div style="display:flex;align-items:flex-start;gap:14px;min-width:180px;flex:1;">' +
          (selectedAlbum.artworkUrl
            ? '<img src="' + esc(assetUrl(selectedAlbum.artworkUrl)) + '" alt="" style="width:72px;height:72px;object-fit:cover;border:1px solid #333;flex-shrink:0;" />'
            : '') +
          '<div style="min-width:0;">' +
          '<div class="font-mono-tabular" style="font-size:11px;color:#888;">' + esc(fmtDigits(isFa ? selectedAlbum.year : (selectedAlbum.yearEn || selectedAlbum.year), isFa)) + ' · ' + fmtDigits(selectedAlbum.tracks.length, isFa) + (isFa ? ' ترک' : ' tracks') + '</div>' +
          '<div style="font-size:20px;font-weight:800;color:#fff;margin-top:2px;">' + esc(isFa ? selectedAlbum.title : selectedAlbum.titleEn || selectedAlbum.title) + '</div>' +
          '<div style="font-size:12px;color:#aaa;margin-top:4px;">' + esc(isFa ? selectedAlbum.description : selectedAlbum.descriptionEn || selectedAlbum.description) + '</div>' +
          (albumPoetsLine ? '<div style="font-size:11px;color:#ccc;margin-top:4px;">' + esc(albumPoetsLine) + '</div>' : '') +
          '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;flex-shrink:0;">' +
          (hasPlayableInSelected
            ? '<button type="button" id="sg-play-selected-album" class="btn btn-red">' + (trackBelongsToSelected && isPlaying ? (isFa ? '⏸ توقف' : '⏸ Pause') : (isFa ? '▶ پخش آلبوم' : '▶ Play Release')) + '</button>'
            : '<button type="button" id="sg-play-selected-spotify" class="btn btn-red">' + (isFa ? '▶ پخش در اسپاتیفای' : '▶ Play via Spotify') + '</button>') +
          (hasYoutubeInSelected
            ? '<button type="button" id="sg-play-selected-youtube" class="btn" style="background:#1c080a;border-color:rgba(255,0,0,0.7);color:#fff;">▶ ' + (isFa ? 'پخش کامل در یوتیوب' : 'Play Full on YouTube') + '</button>'
            : '') +
          '<a href="' + esc(selectedAlbum.spotifyUrl || links.spotifyUrl || '#') + '" target="_blank" rel="noopener noreferrer" class="btn btn-spotify">Spotify ↗</a>' +
          shareButtonHtml({
            url: buildShareUrl('listen/music/', { album: selectedAlbum.id }),
            title: isFa ? selectedAlbum.title : selectedAlbum.titleEn || selectedAlbum.title,
            isFa: isFa,
            label: isFa ? 'اشتراک‌گذاری آلبوم' : 'Share'
          }) +
          '</div></div>' +
          (showYoutubeEmbed && ytInfo.embedUrl
            ? '<div style="border:1px solid #26262e;background:#08080b;padding:14px 16px;display:flex;flex-direction:column;gap:12px;">' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">' +
              '<span style="color:#fff;font-weight:800;">▶ ' + esc(isFa ? 'پخش‌کننده یوتیوب — ' + (ytInfo.track ? ytInfo.track.title : selectedAlbum.title) : 'YouTube Player — ' + (ytInfo.track ? (ytInfo.track.titleEn || ytInfo.track.title) : selectedAlbum.titleEn)) + '</span>' +
              '<div style="display:flex;align-items:center;gap:10px;">' +
              '<a href="' + esc(ytInfo.watchUrl) + '" target="_blank" rel="noopener noreferrer" style="color:#ff4e45;font-size:11px;font-weight:700;text-decoration:none;">' + (isFa ? 'باز کردن در یوتیوب ↗' : 'Open on YouTube ↗') + '</a>' +
              '<button type="button" id="sg-close-youtube" class="btn" style="padding:4px 8px;font-size:11px;">' + (isFa ? 'بستن' : 'Close') + '</button>' +
              '</div></div>' +
              '<div class="cinema-iframe-wrap" style="max-height:340px;border:1px solid #222229;"><iframe title="YouTube Music Player" class="cinema-iframe" src="' + esc(ytInfo.embedUrl) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' +
              '</div>'
            : '') +
          (showSpotifyEmbed
            ? '<div style="border:1px solid #26262e;background:#0a0a0d;padding:14px 16px;display:flex;flex-direction:column;gap:10px;">' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">' +
              '<span style="color:#ccc;font-weight:700;">' + esc(isFa ? 'پخش‌کننده اسپاتیفای — ' + activeTrack.title : 'Spotify Player — ' + (activeTrack.titleEn || activeTrack.title)) + '</span>' +
              '<button type="button" id="sg-close-spotify" class="btn" style="padding:4px 8px;font-size:11px;">' + (isFa ? 'بستن' : 'Close') + '</button>' +
              '</div>' +
              '<iframe title="Spotify Player" style="border-radius:0;border:0;width:100%;height:152px;" src="' + esc(spotifyEmbedSrc || toSpotifyEmbedUrl(activeTrack.spotifyUrl || selectedAlbum.spotifyUrl)) + '" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>' +
              '</div>'
            : '') +
          '<div class="track-table">' + tracksHtml + '</div>' +
          '<div style="border:1px solid #26262e;background:#0d0d10;padding:18px;display:flex;flex-direction:column;gap:14px;">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">' +
          '<div>' +
          '<div style="font-size:15px;font-weight:800;color:#fff;">' + (isFa ? 'پخش مستقیم از سایت و یوتیوب رسمی' : 'Direct Site Audio & Official YouTube Releases') + '</div>' +
          '<div style="font-size:12px;color:#999;margin-top:4px;">' +
          (isFa
            ? 'تمامی ' + fmtDigits(playableTracks.length, true) + ' قطعه با فایل مستقیم سایت و پلی‌لیست‌های رسمی یوتیوب در همین صفحه بدون نیاز به لاگین قابل پخش هستند.'
            : 'All ' + playableTracks.length + ' tracks play directly via site audio and official YouTube release embeds right here without signing in.') +
          '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          (ytInfo.embedUrl
            ? '<button type="button" id="sg-toggle-youtube" class="btn" style="border-color:rgba(255,0,0,0.6);">' + (showYoutubeEmbed ? (isFa ? 'بستن پلیر یوتیوب' : 'Hide YouTube Player') : (isFa ? 'نمایش پلیر یوتیوب' : 'Show YouTube Player')) + '</button>'
            : '') +
          '<button type="button" id="sg-toggle-spotify" class="btn">' +
          (showSpotifyEmbed ? (isFa ? 'بستن پلیر اسپاتیفای' : 'Hide Spotify Player') : (isFa ? 'نمایش پلیر اسپاتیفای' : 'Load Spotify Player')) +
          '</button>' +
          '<a href="' + esc(links.youtubeReleases || 'https://www.youtube.com/@SobhanGanji/releases') + '" target="_blank" rel="noopener noreferrer" class="btn" style="background:#ff0000;border-color:#ff0000;color:#fff;">YouTube Releases ↗</a>' +
          '</div></div>' +
          '</div></div>';

        mainStageHtml = '<div class="split-grid-listen">' + leftHardwareColumnHtml + rightWorkspaceHtml + '</div>';
      }

      var bottomCatalogHtml = '<div class="listen-catalog-below">';
      bottomCatalogHtml +=
        '<div><p class="eyebrow" style="margin-bottom:4px;">' + (isFa ? 'کاتالوگ آثار و پادکست‌ها' : 'RELEASES & PODCASTS CATALOG') + '</p>' +
        '<h3 style="margin:0;font-size:20px;font-weight:800;color:#fff;">' +
        (isFa ? 'هر آلبوم، مینی‌آلبوم یا پادکست را انتخاب کنید تا در پلیر بالا پخش شود' : 'Select any release or podcast below to load and play above') +
        '</h3></div>';

      if (catalogFilter === 'all' || catalogFilter === 'album') {
        bottomCatalogHtml += renderCatalogTiles('آلبوم‌ها (' + fmtDigits(studioAlbums.length, true) + ')', 'Studio Albums (' + studioAlbums.length + ')', studioAlbums, selectedAlbum, isFa);
      }
      if (catalogFilter === 'all' || catalogFilter === 'ep') {
        bottomCatalogHtml += renderCatalogTiles('مینی‌آلبوم‌ها (' + fmtDigits(eps.length, true) + ')', 'EPs (' + eps.length + ')', eps, selectedAlbum, isFa);
      }
      if (catalogFilter === 'all' || catalogFilter === 'single' || catalogFilter === 'podcasts') {
        bottomCatalogHtml += '<div><h4 class="listen-catalog-group-title">' + (isFa ? 'تک‌ترک‌ها و پادکست‌ها' : 'Singles & Podcasts') + '</h4>';
        bottomCatalogHtml += '<div class="listen-spotlight-grid">';
        if (catalogFilter === 'all' || catalogFilter === 'single') {
          singles.forEach(function (sg) {
            var isSel = activeMode === 'music' && sg.id === selectedAlbum.id;
            bottomCatalogHtml +=
              '<button type="button" class="listen-spotlight-card' + (isSel ? ' is-selected' : '') + '" data-album-id="' + esc(sg.id) + '">' +
              '<img src="' + esc(assetUrl(sg.artworkUrl || './assets/listen_page.jpg')) + '" alt="" class="listen-spotlight-thumb" />' +
              '<div style="min-width:0;flex:1;">' +
              '<div class="font-mono-tabular" style="font-size:11px;color:#888;">' + fmtDigits(sg.tracks.length, isFa) + (isFa ? ' تک‌آهنگ' : ' singles') + '</div>' +
              '<div style="font-size:16px;font-weight:800;color:#fff;margin-top:2px;">' + esc(isFa ? sg.title : sg.titleEn || sg.title) + '</div>' +
              '<div style="font-size:12px;color:#999;margin-top:4px;">' + esc(isFa ? sg.description : sg.descriptionEn || sg.description) + '</div>' +
              '</div></button>';
          });
        }
        if (catalogFilter === 'all' || catalogFilter === 'podcasts') {
          podcasts.forEach(function (pod) {
            var isSelPod = activeMode === 'podcasts' && pod.id === selectedPodShowId;
            var podEps = getPodEpisodes(pod);
            var podMetaTxt = pod.embedUrl
              ? (isFa ? 'فید زنده Acast · پادکست' : 'Acast Live Feed · Podcast')
              : (fmtDigits(podEps.length, isFa) + (isFa ? ' اپیزود · پادکست' : ' episodes · Podcast'));
            bottomCatalogHtml +=
              '<button type="button" class="listen-spotlight-card' + (isSelPod ? ' is-selected' : '') + '" data-pod-show="' + esc(pod.id) + '">' +
              '<img src="' + esc(assetUrl(pod.coverUrl)) + '" alt="' + esc(isFa ? pod.title : pod.titleEn) + '" referrerpolicy="no-referrer" class="listen-spotlight-thumb" />' +
              '<div style="min-width:0;flex:1;">' +
              '<div class="font-mono-tabular" style="font-size:11px;color:#888;">' + podMetaTxt + '</div>' +
              '<div style="font-size:16px;font-weight:800;color:#fff;margin-top:2px;">' + esc(isFa ? pod.title : pod.titleEn) + '</div>' +
              '<div style="font-size:12px;color:#999;margin-top:4px;">' + esc(isFa ? pod.tagline : pod.taglineEn) + '</div>' +
              '</div></button>';
          });
        }
        bottomCatalogHtml += '</div></div>';
      }
      bottomCatalogHtml += '</div>';

      root.innerHTML =
        dedicatedBackStripHtml(isFa, 'listen', subPage) +
        '<section class="page-banner"><div class="container">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">' +
        '<div><p class="eyebrow">' + (isFa ? 'شنیدنی · پخش‌کننده آثار موسیقایی و پادکست‌ها' : 'LISTEN · MUSIC & PODCASTS PLAYER') + '</p>' +
        '<h1 class="page-title">' + (isFa ? 'موسیقی، دکلمه‌ها و پادکست‌ها' : 'MUSIC, POETRY & PODCASTS') + '</h1></div>' +
        '<div class="action-row">' +
        '<a href="' + esc(links.youtubeReleases || 'https://www.youtube.com/@SobhanGanji/releases') + '" target="_blank" rel="noopener noreferrer" class="btn" style="border-color:rgba(255,0,0,0.65);">▶ ' + (isFa ? 'آلبوم‌ها در یوتیوب ↗' : 'YouTube Releases ↗') + '</a>' +
        '<a href="' + esc(links.audiomackUrl || '#') + '" target="_blank" rel="noopener noreferrer" class="btn">Audiomack ↗</a>' +
        '<a href="' + esc(links.spotifyUrl || '#') + '" target="_blank" rel="noopener noreferrer" class="btn btn-spotify">Spotify ↗</a>' +
        '<a href="' + esc(links.appleMusic || '#') + '" target="_blank" rel="noopener noreferrer" class="btn">Apple Music ↗</a>' +
        '</div></div></div></section>' +
        '<section class="dark-stage" id="sg-listen-stage"><div class="container">' +
        filterBarHtml +
        mainStageHtml +
        bottomCatalogHtml +
        '</div></section>';

      // Bind top category filter tabs
      root.querySelectorAll('[data-listen-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var f = btn.getAttribute('data-listen-filter');
          catalogFilter = f;
          if (f === 'podcasts') {
            activeMode = 'podcasts';
            pauseAudio();
          } else {
            activeMode = 'music';
            pausePodcastAudio();
            if (f === 'album' && studioAlbums[0] && selectedAlbum.releaseKind !== 'album') {
              selectedAlbumId = studioAlbums[0].id;
            } else if (f === 'ep' && eps[0] && selectedAlbum.releaseKind !== 'ep') {
              selectedAlbumId = eps[0].id;
            } else if (f === 'single' && singles[0] && selectedAlbum.releaseKind !== 'single') {
              selectedAlbumId = singles[0].id;
            }
          }
          render();
        });
      });

      // Bind Classic White iPod controls (when activeMode === 'music')
      var shuffleBtn = document.getElementById('sg-shuffle-mode');
      if (shuffleBtn) {
        shuffleBtn.addEventListener('click', function () { shuffleMode = !shuffleMode; render(); });
      }
      var ipodMuteBtn = document.getElementById('sg-ipod-mute-btn');
      if (ipodMuteBtn) {
        ipodMuteBtn.addEventListener('click', function () {
          isMuted = !isMuted;
          audioEl.volume = isMuted ? 0 : volume;
          render();
        });
      }
      var handlePlayToggle = function () {
        var curPair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
        var albFirst = selectedAlbum.tracks.find(function (t) { return Boolean(t.sampleAudioUrl); });
        if (!albFirst) {
          var targetTr = (curPair && curPair.album.id === selectedAlbum.id ? curPair.track : selectedAlbum.tracks[0]);
          if (targetTr) {
            activeTrackId = targetTr.id;
            pauseAudio();
            openSpotifyForTrack(targetTr, selectedAlbum);
          }
          render();
          return;
        }
        if (isPlaying && curPair && curPair.album.id === selectedAlbum.id) {
          pauseAudio();
        } else {
          if (!curPair || !curPair.track.sampleAudioUrl || curPair.album.id !== selectedAlbum.id) {
            activeTrackId = albFirst.id;
            progressSec = 0;
          }
          startCurrentTrackAudio();
        }
        render();
      };
      var playToggleBtn = document.getElementById('sg-play-toggle');
      if (playToggleBtn) playToggleBtn.addEventListener('click', handlePlayToggle);
      var prevTrackBtn = document.getElementById('sg-prev-track');
      if (prevTrackBtn) prevTrackBtn.addEventListener('click', function () { stepTrack(-1); });
      var nextTrackBtn = document.getElementById('sg-next-track');
      if (nextTrackBtn) nextTrackBtn.addEventListener('click', function () { stepTrack(1); });
      var ipodMenuBtn = document.getElementById('sg-ipod-menu');
      if (ipodMenuBtn) {
        ipodMenuBtn.addEventListener('click', function () {
          ipodMenuBack();
          render();
        });
      }
      var ipodCenterBtn = document.getElementById('sg-ipod-center');
      if (ipodCenterBtn) {
        ipodCenterBtn.addEventListener('click', function () {
          if (ipodMode === 'now') {
            handlePlayToggle();
          } else {
            var curItems = getIpodItems(getLang() === 'fa', selectedAlbum);
            executeIpodItem(curItems[ipodSel], selectedAlbum);
          }
        });
      }
      var renderIpodListOnly = function () {
        var listDom = document.getElementById('sg-ipod-list');
        if (!listDom) return;
        var isFaNow = getLang() === 'fa';
        var curItems = getIpodItems(isFaNow, selectedAlbum);
        ipodSel = Math.max(0, Math.min(Math.max(0, curItems.length - 1), ipodSel));
        var perPage = 7;
        var pageStart = Math.max(0, Math.min(ipodSel - 3, curItems.length - perPage));
        var vis = curItems.slice(pageStart, pageStart + perPage);
        listDom.innerHTML = vis.map(function (it, j) {
          var idx = pageStart + j;
          return (
            '<button type="button" class="ipod-classic-row' + (idx === ipodSel ? ' is-sel' : '') + '" data-ipod-idx="' + idx + '">' +
            '<span class="ipod-classic-row-label" dir="auto">' + esc(it.label) + '</span>' +
            '<span class="ipod-classic-row-chev" aria-hidden="true">' + (it.chev ? (isFaNow ? '‹' : '›') : '') + '</span>' +
            '</button>'
          );
        }).join('');
        listDom.querySelectorAll('[data-ipod-idx]').forEach(function (rowBtn) {
          rowBtn.addEventListener('click', function () {
            var idx = Number(rowBtn.getAttribute('data-ipod-idx'));
            ipodSel = idx;
            executeIpodItem(curItems[idx], selectedAlbum);
          });
        });
      };

      var ipodStep = function (dir) {
        if (ipodMode === 'now') {
          isMuted = false;
          volume = Math.max(0, Math.min(1, volume + dir * 0.08));
          audioEl.volume = volume;
          flashIpodVolume(volume);
          return;
        }
        var curItems = getIpodItems(getLang() === 'fa', selectedAlbum);
        ipodSel = Math.max(0, Math.min(Math.max(0, curItems.length - 1), ipodSel + dir));
        renderIpodListOnly();
      };

      var ipodListEl = document.getElementById('sg-ipod-list');
      if (ipodListEl) {
        ipodListEl.querySelectorAll('[data-ipod-idx]').forEach(function (rowBtn) {
          rowBtn.addEventListener('click', function () {
            var idx = Number(rowBtn.getAttribute('data-ipod-idx'));
            ipodSel = idx;
            var curItems = getIpodItems(getLang() === 'fa', selectedAlbum);
            executeIpodItem(curItems[idx], selectedAlbum);
          });
        });
      }
      var ipodProgressEl = document.getElementById('sg-ipod-progress');
      if (ipodProgressEl) {
        ipodProgressEl.addEventListener('click', function (e) {
          var rect = ipodProgressEl.getBoundingClientRect();
          var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          progressSec = Math.floor(ratio * Math.max(1, durationSec));
          if (audioEl.duration && !isNaN(audioEl.duration)) {
            audioEl.currentTime = progressSec;
          }
          updateScrubberDom();
        });
      }
      var ipodClassicEl = document.getElementById('sg-ipod-classic');
      if (ipodClassicEl) {
        ipodClassicEl.addEventListener('wheel', function (e) {
          e.preventDefault();
          ipodStep(e.deltaY > 0 ? 1 : -1);
        }, { passive: false });
        ipodClassicEl.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            ipodStep(1);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            ipodStep(-1);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (ipodMode === 'now') handlePlayToggle();
            else {
              var curItems = getIpodItems(getLang() === 'fa', selectedAlbum);
              executeIpodItem(curItems[ipodSel], selectedAlbum);
            }
          } else if (e.key === 'Escape' || e.key === 'Backspace') {
            e.preventDefault();
            ipodMenuBack();
            render();
          } else if (e.key === ' ') {
            e.preventDefault();
            handlePlayToggle();
          }
        });
        var ipodTouchEl = document.getElementById('sg-ipod-touch');
        if (ipodTouchEl) {
          var lastTouchA = null;
          var touchAcc = 0;
          var touchAngle = function (ev) {
            var r = ipodTouchEl.getBoundingClientRect();
            return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2);
          };
          ipodTouchEl.addEventListener('pointerdown', function (ev) {
            if (ev.target && ev.target.id === 'sg-ipod-center') return;
            lastTouchA = touchAngle(ev);
            touchAcc = 0;
            if (ipodTouchEl.setPointerCapture) {
              try { ipodTouchEl.setPointerCapture(ev.pointerId); } catch (err) {}
            }
            ev.preventDefault();
          });
          ipodTouchEl.addEventListener('pointermove', function (ev) {
            if (lastTouchA === null) return;
            ev.preventDefault();
            var a2 = touchAngle(ev);
            var d = a2 - lastTouchA;
            if (d > Math.PI) d -= 2 * Math.PI;
            if (d < -Math.PI) d += 2 * Math.PI;
            lastTouchA = a2;
            touchAcc += d;
            while (Math.abs(touchAcc) > 0.32) {
              ipodStep(touchAcc > 0 ? 1 : -1);
              touchAcc -= (touchAcc > 0 ? 1 : -1) * 0.32;
            }
          });
          var endTouch = function () { lastTouchA = null; touchAcc = 0; };
          ipodTouchEl.addEventListener('pointerup', endTouch);
          ipodTouchEl.addEventListener('pointercancel', endTouch);
        }
      }

      var toggleLyricsBtn = document.getElementById('sg-toggle-lyrics');
      if (toggleLyricsBtn) {
        toggleLyricsBtn.addEventListener('click', function () {
          showLyrics = !showLyrics;
          render();
        });
      }

      var toggleSpotifyBtn = document.getElementById('sg-toggle-spotify');
      if (toggleSpotifyBtn) {
        toggleSpotifyBtn.addEventListener('click', function () {
          if (!showSpotifyEmbed) {
            var curPair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
            openSpotifyForTrack(curPair ? curPair.track : selectedAlbum.tracks[0], selectedAlbum);
          } else {
            showSpotifyEmbed = false;
          }
          render();
        });
      }

      var closeSpotifyBtn = document.getElementById('sg-close-spotify');
      if (closeSpotifyBtn) {
        closeSpotifyBtn.addEventListener('click', function () {
          showSpotifyEmbed = false;
          render();
        });
      }

      var closeYoutubeBtn = document.getElementById('sg-close-youtube');
      if (closeYoutubeBtn) {
        closeYoutubeBtn.addEventListener('click', function () {
          showYoutubeEmbed = false;
          ytAutoplay = false;
          render();
        });
      }

      var toggleYoutubeBtn = document.getElementById('sg-toggle-youtube');
      if (toggleYoutubeBtn) {
        toggleYoutubeBtn.addEventListener('click', function () {
          if (!showYoutubeEmbed) {
            showYoutubeEmbed = true;
            ytAutoplay = false;
          } else {
            showYoutubeEmbed = false;
            ytAutoplay = false;
          }
          render();
        });
      }

      var playSelectedYtBtn = document.getElementById('sg-play-selected-youtube');
      if (playSelectedYtBtn) {
        playSelectedYtBtn.addEventListener('click', function () {
          var ytCur = getActiveYoutubeInfo(selectedAlbum, activeTrack);
          openYoutubeForTrack(ytCur.track || selectedAlbum.tracks[0], selectedAlbum, true);
          render();
          scrollStageIfNeeded(false);
        });
      }

      var nowYoutubeBtn = document.getElementById('sg-now-youtube');
      if (nowYoutubeBtn) {
        nowYoutubeBtn.addEventListener('click', function () {
          openYoutubeForTrack(activeTrack, activeAlbum, true);
          render();
          scrollStageIfNeeded(false);
        });
      }

      var playSelectedBtn = document.getElementById('sg-play-selected-album');
      if (playSelectedBtn) {
        playSelectedBtn.addEventListener('click', function () {
          var curPair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
          if (isPlaying && curPair && curPair.album.id === selectedAlbum.id) {
            pauseAudio();
            render();
            return;
          }
          ytAutoplay = false;
          var firstPlayable = selectedAlbum.tracks.find(function (t) { return Boolean(t.sampleAudioUrl); });
          if (firstPlayable) {
            activeTrackId = firstPlayable.id;
            ytTrackId = firstPlayable.id;
            progressSec = 0;
            startCurrentTrackAudio();
            render();
          }
        });
      }

      var playSelectedSpotifyBtn = document.getElementById('sg-play-selected-spotify');
      if (playSelectedSpotifyBtn) {
        playSelectedSpotifyBtn.addEventListener('click', function () {
          var firstTr = selectedAlbum.tracks[0];
          if (firstTr) {
            activeTrackId = firstTr.id;
            pauseAudio();
            openSpotifyForTrack(firstTr, selectedAlbum);
            render();
          }
        });
      }

      // Bind Podcast Desk controls
      var switchToMusicBtn = document.getElementById('sg-switch-to-music');
      if (switchToMusicBtn) {
        switchToMusicBtn.addEventListener('click', function () {
          pausePodcastAudio();
          activeMode = 'music';
          catalogFilter = 'all';
          render();
        });
      }

      root.querySelectorAll('[data-pod-show]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = btn.getAttribute('data-pod-show');
          pauseAudio();
          activeMode = 'podcasts';
          if (selectedPodShowId !== sid) {
            selectedPodShowId = sid;
            podSearchQuery = '';
            loadPodcastEpisodeAudio(false);
          }
          render();
          scrollStageIfNeeded(true);
        });
      });

      var podSearchEl = document.getElementById('sg-pod-search');
      if (podSearchEl) {
        podSearchEl.addEventListener('input', function (e) {
          podSearchQuery = e.target.value || '';
          var cursorPos = podSearchEl.selectionStart;
          render();
          var nextInput = document.getElementById('sg-pod-search');
          if (nextInput) {
            nextInput.focus();
            if (typeof cursorPos === 'number') {
              nextInput.setSelectionRange(cursorPos, cursorPos);
            }
          }
        });
      }

      root.querySelectorAll('[data-pod-ep]').forEach(function (btn) {
        var selectPodEpFn = function () {
          var eid = btn.getAttribute('data-pod-ep');
          var show = getPodShow();
          if (!show) return;
          var eps = getPodEpisodes(show);
          var picked = eps.find(function (x) { return x.id === eid; });
          selectedPodEpByShow[show.id] = eid;
          loadPodcastEpisodeAudio(Boolean(picked && picked.audioUrl));
          render();
          scrollStageIfNeeded(false);
        };
        btn.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('[data-share-url]')) return;
          selectPodEpFn();
        });
        btn.addEventListener('keydown', function (e) {
          if (e.target && e.target.closest && e.target.closest('[data-share-url]')) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectPodEpFn();
          }
        });
      });

      var podPlayBtn = document.getElementById('sg-pod-play');
      if (podPlayBtn) {
        podPlayBtn.addEventListener('click', function () {
          var info = getActivePodEpisode();
          var ep = info && info.episode;
          if (!ep || !ep.audioUrl) return;
          pauseAudio();
          if (!podAudioEl.paused) {
            podAudioEl.pause();
            podIsPlaying = false;
            render();
          } else {
            podAudioError = false;
            podIsLoading = true;
            var podAudioSrc = assetUrl(ep.audioUrl);
            if (podAudioEl.getAttribute('src') !== podAudioSrc) {
              podAudioEl.src = podAudioSrc;
              podAudioEl.load();
            }
            podAudioEl.playbackRate = podRate;
            podAudioEl.volume = podMuted ? 0 : podVolume;
            render();
            podAudioEl.play().then(function () {
              podIsPlaying = true;
              podIsLoading = false;
              render();
            }).catch(function () {
              podIsPlaying = false;
              podIsLoading = false;
              podAudioError = true;
              render();
            });
          }
        });
      }

      var podRwBtn = document.getElementById('sg-pod-rw');
      if (podRwBtn) {
        podRwBtn.addEventListener('click', function () {
          if (!podAudioEl.duration) return;
          podAudioEl.currentTime = Math.max(0, podAudioEl.currentTime - 15);
          podProgressSec = Math.floor(podAudioEl.currentTime);
          updatePodScrubberDom();
        });
      }

      var podFfBtn = document.getElementById('sg-pod-ff');
      if (podFfBtn) {
        podFfBtn.addEventListener('click', function () {
          if (!podAudioEl.duration) return;
          podAudioEl.currentTime = Math.min(podAudioEl.duration, podAudioEl.currentTime + 30);
          podProgressSec = Math.floor(podAudioEl.currentTime);
          updatePodScrubberDom();
        });
      }

      var podRateBtn = document.getElementById('sg-pod-rate');
      if (podRateBtn) {
        podRateBtn.addEventListener('click', function () {
          var rates = [1, 1.25, 1.5, 2];
          var idx = rates.indexOf(podRate);
          podRate = rates[(idx + 1) % rates.length];
          podAudioEl.playbackRate = podRate;
          render();
        });
      }

      var podMuteBtn = document.getElementById('sg-pod-mute');
      if (podMuteBtn) {
        podMuteBtn.addEventListener('click', function () {
          podMuted = !podMuted;
          podAudioEl.volume = podMuted ? 0 : podVolume;
          render();
        });
      }

      var podVolEl = document.getElementById('sg-pod-vol');
      if (podVolEl) {
        podVolEl.addEventListener('input', function (e) {
          podMuted = false;
          podVolume = Number(e.target.value);
          podAudioEl.volume = podVolume;
        });
      }

      var podScrubEl = document.getElementById('sg-pod-scrub');
      if (podScrubEl) {
        podScrubEl.addEventListener('click', function (e) {
          if (!podAudioEl.duration) return;
          var rect = podScrubEl.getBoundingClientRect();
          var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          podAudioEl.currentTime = ratio * podAudioEl.duration;
          podProgressSec = Math.floor(podAudioEl.currentTime);
          updatePodScrubberDom();
        });
      }

      var podTgToggleBtn = document.getElementById('sg-pod-tg-toggle');
      if (podTgToggleBtn) {
        podTgToggleBtn.addEventListener('click', function () {
          podShowTgEmbed = !podShowTgEmbed;
          render();
        });
      }

      var podPrevBtn = document.getElementById('sg-pod-prev');
      if (podPrevBtn) {
        podPrevBtn.addEventListener('click', function () {
          var info = getActivePodEpisode();
          if (!info || info.episodes.length <= 1) return;
          var nextIdx = (info.index - 1 + info.episodes.length) % info.episodes.length;
          selectedPodEpByShow[info.show.id] = info.episodes[nextIdx].id;
          loadPodcastEpisodeAudio(podIsPlaying && Boolean(info.episodes[nextIdx].audioUrl));
          render();
        });
      }

      var podNextBtn = document.getElementById('sg-pod-next');
      if (podNextBtn) {
        podNextBtn.addEventListener('click', function () {
          var info = getActivePodEpisode();
          if (!info || info.episodes.length <= 1) return;
          var nextIdx = (info.index + 1) % info.episodes.length;
          selectedPodEpByShow[info.show.id] = info.episodes[nextIdx].id;
          loadPodcastEpisodeAudio(podIsPlaying && Boolean(info.episodes[nextIdx].audioUrl));
          render();
        });
      }

      // Bind Catalog album tiles & track rows
      root.querySelectorAll('[data-album-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var aid = btn.getAttribute('data-album-id');
          var targetAlb = albums.find(function (a) { return a.id === aid; });
          pausePodcastAudio();
          activeMode = 'music';
          if (catalogFilter === 'podcasts') catalogFilter = 'all';
          var curPair = allTracks.find(function (p) { return p.track.id === activeTrackId; });
          selectedAlbumId = aid;
          ytAutoplay = false;
          if (targetAlb && targetAlb.tracks && targetAlb.tracks.length) {
            var firstYt = targetAlb.tracks.find(function (t) { return Boolean(t.youtubeVideoId); }) || targetAlb.tracks[0];
            ytTrackId = firstYt ? firstYt.id : null;
            var firstPlayable = targetAlb.tracks.find(function (t) { return Boolean(t.sampleAudioUrl); });
            if (firstPlayable) {
              if (curPair && curPair.album.id === aid && curPair.track.sampleAudioUrl) {
                if (!isPlaying) {
                  startCurrentTrackAudio();
                }
              } else {
                activeTrackId = firstPlayable.id;
                progressSec = 0;
                startCurrentTrackAudio();
                spotifyEmbedSrc = toSpotifyEmbedUrl(firstPlayable.spotifyUrl || targetAlb.spotifyUrl);
              }
            } else if (firstYt && (firstYt.youtubeVideoId || targetAlb.youtubePlaylistId)) {
              activeTrackId = firstYt.id;
              openYoutubeForTrack(firstYt, targetAlb, true);
            } else {
              activeTrackId = targetAlb.tracks[0].id;
              progressSec = 0;
              pauseAudio();
              openSpotifyForTrack(targetAlb.tracks[0], targetAlb);
            }
          }
          render();
          scrollStageIfNeeded(true);
        });
      });

      function activateTrackFromList(tid, allowToggleIfActive) {
        pausePodcastAudio();
        ytAutoplay = false;
        var clickedPair = allTracks.find(function (p) { return p.track.id === tid; });
        if (clickedPair && clickedPair.track.youtubeVideoId) {
          ytTrackId = tid;
        }
        if (clickedPair && clickedPair.track.sampleAudioUrl) {
          if (activeTrackId === tid && isPlaying) {
            if (allowToggleIfActive) pauseAudio();
          } else if (activeTrackId === tid && !isPlaying) {
            startCurrentTrackAudio();
          } else {
            activeTrackId = tid;
            progressSec = 0;
            startCurrentTrackAudio();
            spotifyEmbedSrc = toSpotifyEmbedUrl(clickedPair.track.spotifyUrl || clickedPair.album.spotifyUrl);
          }
        } else if (clickedPair && (clickedPair.track.youtubeVideoId || clickedPair.album.youtubePlaylistId)) {
          activeTrackId = tid;
          openYoutubeForTrack(clickedPair.track, clickedPair.album, true);
        } else if (clickedPair) {
          activeTrackId = tid;
          progressSec = 0;
          pauseAudio();
          openSpotifyForTrack(clickedPair.track, clickedPair.album);
        }
        render();
        scrollStageIfNeeded(false);
      }

      root.querySelectorAll('[data-track-row]').forEach(function (row) {
        row.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('a[data-external-link],button[data-yt-track],[data-share-url]')) return;
          activateTrackFromList(row.getAttribute('data-track-row'), false);
        });
        row.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activateTrackFromList(row.getAttribute('data-track-row'), false);
          }
        });
      });

      root.querySelectorAll('[data-play-track]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          activateTrackFromList(btn.getAttribute('data-play-track'), true);
        });
      });

      root.querySelectorAll('[data-yt-track]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var tid = btn.getAttribute('data-yt-track');
          var pair = allTracks.find(function (p) { return p.track.id === tid; });
          if (pair) {
            openYoutubeForTrack(pair.track, pair.album, true);
            render();
            scrollStageIfNeeded(false);
          }
        });
      });
    }

    injectSharedChrome('listen', render);
    if (activeMode === 'music' && hasTrackDeepLink) {
      var dlPair = allTracks.find(function (p) { return p.track.id === initialTrackId; });
      if (dlPair) {
        if (dlPair.track.sampleAudioUrl) {
          startCurrentTrackAudio(true);
          spotifyEmbedSrc = toSpotifyEmbedUrl(dlPair.track.spotifyUrl || dlPair.album.spotifyUrl);
        } else if (dlPair.track.youtubeVideoId || dlPair.album.youtubePlaylistId) {
          ytTrackId = dlPair.track.id;
          ytAutoplay = true;
          showYoutubeEmbed = true;
        } else if (dlPair.track.spotifyUrl || dlPair.album.spotifyUrl) {
          openSpotifyForTrack(dlPair.track, dlPair.album);
        }
      }
    }
    render();
    if (activeMode === 'podcasts' && hasPodDeepLink) {
      focusDeepLinkedPodcast();
    } else if (activeMode === 'music' && (hasTrackDeepLink || hasAlbumDeepLink)) {
      window.setTimeout(function () {
        var stageEl = document.getElementById('sg-listen-stage');
        if (stageEl) stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (hasTrackDeepLink) {
          var rowEl = document.querySelector('[data-track-row="' + initialTrackId + '"]');
          if (rowEl && typeof rowEl.scrollIntoView === 'function') {
            rowEl.scrollIntoView({ behavior: 'auto', block: 'nearest' });
          }
        }
      }, 120);
    }
  }

  /* ==================== WATCH: HUB + DEDICATED FILMS / VIDEOS / DESIGNS SUB-PAGES ==================== */
  function initWatchPage() {
    var initMode = consumeUrlParams();
    var qWatch = getQueryParams();
    var subPage = getSubPage(initMode, ['films', 'videos', 'designs']);
    if (!subPage) {
      if (qWatch.film) subPage = 'films';
      else if (qWatch.playlist || qWatch.video) subPage = 'videos';
      else if (qWatch.portfolio || qWatch.page || qWatch.design) subPage = 'designs';
    }
    var root = document.getElementById('watch-root');
    var films = DATA.STORE_FILMS || [];
    var playlists = DATA.VIDEO_PLAYLISTS_DATA || [];
    var designs = DATA.DESIGN_WORKS_DATA || [];
    var links = DATA.STUDIO_LINKS || {};
    var activeFilmId = (qWatch.film && films.some(function (f) { return f.id === qWatch.film; }))
      ? qWatch.film
      : (films[0] ? films[0].id : '');
    var activePlaylistId = (function () {
      if (qWatch.playlist && playlists.some(function (p) { return p.id === qWatch.playlist; })) return qWatch.playlist;
      if (qWatch.video) {
        var foundPl = playlists.find(function (p) {
          return (p.videos || []).some(function (v) { return v.videoId === qWatch.video; });
        });
        if (foundPl) return foundPl.id;
      }
      return playlists[0] ? playlists[0].id : '';
    })();
    var activeVideoByPl = {};
    if (qWatch.video && activePlaylistId) {
      activeVideoByPl[activePlaylistId] = qWatch.video;
    }
    var videoSearch = '';

    var makePages = function (prefix, count) {
      var arr = [];
      for (var i = 1; i <= count; i++) {
        var num = i < 10 ? '0' + i : String(i);
        arr.push(prefix + num + '.jpg');
      }
      return arr;
    };

    var portfolios = [
      {
        key: 'logos',
        titleFa: 'پورتفولیو لوگوها و نشان‌ها',
        titleEn: 'Logos & Identity Portfolio',
        pages: makePages(assetUrl('./assets/portfolio-logos/page-'), 7)
      },
      {
        key: 'covers',
        titleFa: 'پورتفولیو کاورآرت‌ها و طراحی جلد',
        titleEn: 'Cover Art & Graphic Portfolio',
        pages: makePages(assetUrl('./assets/portfolio-covers/page-'), 12)
      }
    ];

    var initPgNum = qWatch.page ? Math.max(0, Number(qWatch.page) - 1) : 0;
    var pageIdxMap = {
      logos: (qWatch.portfolio === 'logos' && !isNaN(initPgNum)) ? Math.min(6, initPgNum) : 0,
      covers: (qWatch.portfolio === 'covers' && !isNaN(initPgNum)) ? Math.min(11, initPgNum) : 0
    };
    var viewModeMap = { logos: 'book', covers: 'book' };
    var lightbox = null;

    function render() {
      var lang = getLang();
      var isFa = lang === 'fa';
      var enterArrow = isFa ? '←' : '→';

      if (!subPage) {
        var watchPortals = [
          {
            href: pageUrl('watch/films/'),
            kicker: isFa ? fmtDigits(films.length, true) + ' فیلم کوتاه' : films.length + ' Short Films',
            title: isFa ? 'فیلم‌ها' : 'Films',
            desc: isFa
              ? 'تماشای مستقیم ' + fmtDigits(films.length, true) + ' فیلم کوتاه و تجربی سبحان گنجی بر پرده خصوصی سینما در داخل همین سایت.'
              : films.length + ' experimental and narrative short films screened directly inside the site’s private theater.',
            cta: isFa ? 'ورود به صفحه فیلم‌ها' : 'Open Films Page',
          },
          {
            href: pageUrl('watch/videos/'),
            kicker: isFa ? fmtDigits(playlists.length, true) + ' فهرست پخش' : playlists.length + ' Playlists',
            title: isFa ? 'ویدیوها' : 'Videos',
            desc: isFa
              ? 'مجموعه پلی‌لیست‌های رسمی موزیک‌ویدیوها، اجراها، مستندها و آثار تصویری در کانال یوتیوب.'
              : 'Curated YouTube video playlists featuring music videos, readings, and experimental visual works.',
            cta: isFa ? 'ورود به صفحه ویدیوها' : 'Open Videos Page',
          },
          {
            href: pageUrl('watch/designs/'),
            kicker: isFa ? 'لوگوها، آیکون‌ها و کاورآرت‌ها' : 'Portfolios & Identity',
            title: isFa ? 'طراحی‌ها' : 'Designs',
            desc: isFa
              ? 'نمایشگر درون‌صفحه‌ای پورتفولیو لوگوها، نشان‌ها، کاورآرت‌ها و طراحی‌های گرافیکی با قابلیت بزرگ‌نمایی.'
              : 'Inline 7-page logos & identity portfolio and 12-page cover art portfolio with gallery zoom mode.',
            cta: isFa ? 'ورود به صفحه طراحی‌ها' : 'Open Designs Page',
          },
        ];

        var watchPortalHtml = watchPortals
          .map(function (c) {
            return (
              '<a href="' + c.href + '" class="hub-portal-card">' +
              '<div>' +
              '<div class="font-mono-tabular" style="font-size:11px;color:#888;margin-bottom:14px;">' + esc(c.kicker) + '</div>' +
              '<h3 class="hub-portal-title">' + esc(c.title) + '</h3>' +
              '<p class="hub-portal-desc" style="margin-top:12px;">' + esc(c.desc) + '</p>' +
              '</div>' +
              '<div class="hub-portal-foot">' +
              '<span>' + esc(c.cta) + '</span>' +
              '<span class="hub-portal-arrow" aria-hidden="true">' + enterArrow + '</span>' +
              '</div></a>'
            );
          })
          .join('');

        root.innerHTML =
          dedicatedBackStripHtml(isFa, 'watch', '') +
          '<section class="page-banner"><div class="container"><div class="page-banner-inner">' +
          '<div class="page-banner-copy">' +
          '<div><p class="eyebrow">' + (isFa ? 'بخش دیدنی · تالار نمایش سینما' : 'WATCH · PRIVATE SCREENING ROOM') + '</p>' +
          '<h1 class="page-title">' + (isFa ? 'دیدنی — فیلم‌ها، ویدیوها و طراحی‌ها' : 'FILMS, VIDEOS & DESIGNS') + '</h1></div>' +
          '<p style="margin:0;font-size:13px;color:#a1a1aa;max-width:560px;line-height:1.75;">' +
          (isFa
            ? 'برای ورود به صفحه اختصاصی فیلم‌ها، ویدیوها یا طراحی‌ها، بخش مورد نظر را انتخاب کنید.'
            : 'Choose Films, Videos, or Designs below to open its dedicated standalone page.') +
          '</p>' +
          '<div class="action-row">' +
          '<a href="' + esc(links.youtubePlaylist || '#') + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">YouTube ↗</a>' +
          '</div></div>' +
          '<div class="page-banner-frame"><img src="' + esc(assetUrl('./assets/watch_page.jpg')) + '" alt="Sobhan Ganji Cinema" class="page-banner-img page-banner-img--watch" /></div>' +
          '</div></div></section>' +
          '<section class="hub-stage"><div class="container"><div class="hub-portal-grid-3">' +
          watchPortalHtml +
          '</div></div></section>';
        return;
      }

      var activeFilm = films.find(function (f) { return f.id === activeFilmId; }) || films[0];
      var embedUrl = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(activeFilm.youtubeId) + '?rel=0&modestbranding=1';
      var activePl = playlists.find(function (p) { return p.id === activePlaylistId; }) || playlists[0];
      var plVideos = (activePl && activePl.videos) ? activePl.videos : [];
      var wantedVidId = (activePl && activeVideoByPl[activePl.id]) || (plVideos[0] ? plVideos[0].videoId : '');
      var activeVidIdx = plVideos.findIndex(function (v) { return v.videoId === wantedVidId; });
      if (activeVidIdx < 0) activeVidIdx = 0;
      var activeVid = plVideos[activeVidIdx] || plVideos[0] || null;

      var bodyHtml = '';
      var buildVidCardsHtml = null;
      if (subPage === 'videos') {
        var plTabsHtml = playlists
          .map(function (pl) {
            var isAct = activePl && pl.id === activePl.id;
            var cnt = (pl.videos || []).length;
            return (
              '<button type="button" class="reel-card' + (isAct ? ' is-active' : '') + '" style="text-align:start;cursor:pointer;padding:18px;gap:8px;" data-vid-pl="' + esc(pl.id) + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;font-size:11px;color:' + (isAct ? '#e7010e' : '#888') + ';">' +
              '<span style="font-weight:800;">' + (isFa ? 'پلی‌لیست' : 'PLAYLIST') + '</span>' +
              '<span class="font-mono-tabular" style="color:#999;">' + fmtDigits(cnt, isFa) + (isFa ? ' ویدیو' : ' videos') + '</span>' +
              '</div>' +
              '<div style="font-size:17px;font-weight:800;color:#fff;">' + esc(isFa ? pl.title : pl.titleEn) + '</div>' +
              '<div style="font-size:12px;line-height:1.65;color:#aaa;">' + esc(isFa ? pl.description : pl.descriptionEn) + '</div>' +
              '</button>'
            );
          })
          .join('');

        var vidStageHtml = '';
        if (activePl && activeVid) {
          var vidEmbed =
            'https://www.youtube-nocookie.com/embed/' +
            encodeURIComponent(activeVid.videoId) +
            '?' +
            (activePl.playlistId ? 'list=' + encodeURIComponent(activePl.playlistId) + '&' : '') +
            'rel=0&modestbranding=1';
          var vidWatchUrl =
            'https://www.youtube.com/watch?v=' +
            encodeURIComponent(activeVid.videoId) +
            (activePl.playlistId ? '&list=' + encodeURIComponent(activePl.playlistId) : '');
          buildVidCardsHtml = function (searchText) {
            var qLower = String(searchText || '').trim().toLowerCase();
            var filteredVids = plVideos.filter(function (v) {
              return !qLower || String(v.title || '').toLowerCase().indexOf(qLower) !== -1;
            });
            return filteredVids
              .map(function (v) {
                var realIdx = plVideos.findIndex(function (x) { return x.videoId === v.videoId; });
                var isSel = v.videoId === activeVid.videoId;
                return (
                  '<button type="button" class="reel-card' + (isSel ? ' is-active' : '') + '" style="text-align:start;cursor:pointer;padding:14px;gap:8px;flex-direction:row;align-items:flex-start;justify-content:space-between;" data-watch-vid="' + esc(v.videoId) + '">' +
                  '<div style="min-width:0;flex:1;">' +
                  '<div class="font-mono-tabular" style="font-size:11px;color:#888;margin-bottom:4px;">' +
                  fmtDigits(realIdx + 1, isFa) +
                  (v.duration ? ' · <span dir="ltr">' + esc(fmtDigits(v.duration, isFa)) + '</span>' : '') +
                  '</div>' +
                  '<div style="font-size:13px;font-weight:700;color:#fff;line-height:1.5;">' + esc(v.title) + '</div>' +
                  '</div>' +
                  '<span style="width:28px;height:28px;border:1px solid ' + (isSel ? '#e7010e' : '#333') + ';background:' + (isSel ? '#e7010e' : 'transparent') + ';color:' + (isSel ? '#fff' : '#888') + ';display:flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;">▶</span>' +
                  '</button>'
                );
              })
              .join('');
          }
          var vidCardsHtml = buildVidCardsHtml(videoSearch);

          vidStageHtml =
            '<div class="cinema-screen-wrap" id="sg-video-stage">' +
            '<div class="cinema-top-mask">' +
            '<span style="font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(activeVid.title) + '</span>' +
            '<span class="font-mono-tabular" dir="ltr" style="color:#888;font-weight:400;flex-shrink:0;">' +
            (activeVid.duration ? esc(fmtDigits(activeVid.duration, isFa)) + ' · ' : '') +
            fmtDigits(activeVidIdx + 1, isFa) + ' / ' + fmtDigits(plVideos.length, isFa) +
            '</span></div>' +
            '<div class="cinema-iframe-wrap">' +
            '<iframe class="cinema-iframe" src="' + vidEmbed + '" title="' + esc(activeVid.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
            '</div>' +
            '<div class="cinema-bottom-deck">' +
            '<div style="max-width:680px;">' +
            '<div style="font-size:11px;font-weight:800;color:#e7010e;">' +
            esc(isFa ? activePl.title : activePl.titleEn) +
            (activeVid.duration ? ' · <span class="font-mono-tabular" dir="ltr">' + esc(fmtDigits(activeVid.duration, isFa)) + '</span>' : '') +
            '</div>' +
            '<h2 style="margin:4px 0 8px;font-size:22px;font-weight:800;color:#fff;">' + esc(activeVid.title) + '</h2>' +
            '<p style="margin:0;font-size:13px;line-height:1.7;color:#bbb;">' + esc(isFa ? activePl.description : activePl.descriptionEn) + '</p>' +
            '</div>' +
            '<div class="action-row" style="flex-wrap:wrap;">' +
            '<button type="button" class="btn" id="sg-vid-prev">' + (isFa ? 'قبلی' : 'Prev') + '</button>' +
            '<button type="button" class="btn" id="sg-vid-next">' + (isFa ? 'بعدی' : 'Next') + '</button>' +
            '<a href="' + esc(vidWatchUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'تماشا در یوتیوب ↗' : 'Watch on YouTube ↗') + '</a>' +
            '<a href="' + esc(activePl.youtubeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'پلی‌لیست کامل ↗' : 'Full Playlist ↗') + '</a>' +
            shareButtonHtml({
              url: buildShareUrl('watch/videos/', { playlist: activePl.id, video: activeVid.videoId }),
              title: activeVid.title,
              isFa: isFa,
              label: isFa ? 'اشتراک‌گذاری ویدیو' : 'Share Video'
            }) +
            '</div></div></div>' +
            '<div style="display:flex;flex-direction:column;gap:16px;">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">' +
            '<h3 style="margin:0;font-size:16px;font-weight:800;color:#fff;">' +
            esc(isFa ? 'ویدیوهای ' + activePl.title + ' (' + fmtDigits(plVideos.length, true) + ')' : activePl.titleEn + ' (' + plVideos.length + ')') +
            '</h3>' +
            (plVideos.length > 10
              ? '<input type="search" id="sg-vid-search" value="' + esc(videoSearch) + '" placeholder="' + esc(isFa ? 'جستجو در عنوان ویدیوها…' : 'Search videos…') + '" style="padding:8px 12px;background:#0e0e12;border:1px solid #2a2a34;color:#fff;font-size:12px;font-family:inherit;outline:none;" />'
              : '') +
            '</div>' +
            '<div class="reel-grid" id="sg-vid-list" style="max-height:560px;overflow-y:auto;">' + vidCardsHtml + '</div>' +
            '</div>';
        }

        bodyHtml =
          '<section class="cinema-stage"><div class="container" style="display:flex;flex-direction:column;gap:28px;">' +
          '<div class="reel-grid">' + plTabsHtml + '</div>' +
          vidStageHtml +
          '</div></section>';
      } else if (subPage === 'designs') {
        var portfolioHtml = portfolios
          .map(function (pf) {
            var idx = pageIdxMap[pf.key] || 0;
            var mode = viewModeMap[pf.key] || 'book';
            var total = pf.pages.length;
            var labelText = isFa ? pf.titleFa : pf.titleEn;

            var viewerBody = '';
            if (mode === 'grid') {
              viewerBody =
                '<div class="portfolio-grid">' +
                pf.pages
                  .map(function (src, pIdx) {
                    return (
                      '<button type="button" class="portfolio-grid-card" data-pf-zoom="' + pf.key + '" data-pf-page="' + pIdx + '">' +
                      '<img src="' + esc(src) + '" alt="' + esc(labelText) + ' - ' + (pIdx + 1) + '" loading="lazy" />' +
                      '<div style="padding-top:8px;display:flex;justify-content:space-between;font-size:11px;color:#999;">' +
                      '<span class="font-mono-tabular">' + (isFa ? 'صفحه ' + fmtDigits(pIdx + 1, true) : 'Page ' + (pIdx + 1)) + '</span>' +
                      '<span style="color:#e7010e;font-weight:700;">' + (isFa ? 'بزرگ‌نمایی' : 'Inspect') + '</span>' +
                      '</div></button>'
                    );
                  })
                  .join('') +
                '</div>';
            } else {
              var thumbs = pf.pages
                .map(function (src, pIdx) {
                  return (
                    '<button type="button" class="portfolio-thumb-btn ' + (pIdx === idx ? 'is-active' : '') + '" data-pf-jump="' + pf.key + '" data-pf-page="' + pIdx + '">' +
                    '<img src="' + esc(src) + '" alt="' + (pIdx + 1) + '" loading="lazy" />' +
                    '</button>'
                  );
                })
                .join('');
              viewerBody =
                '<div class="portfolio-stage portfolio-stage--studio">' +
                '<div class="studio-paper-frame">' +
                '<img src="' + esc(pf.pages[idx]) + '" alt="' + esc(labelText) + ' - ' + (idx + 1) + '" data-pf-zoom="' + pf.key + '" data-pf-page="' + idx + '" style="border:none;" />' +
                '</div></div>' +
                '<div class="portfolio-thumbs">' + thumbs + '</div>';
            }

            var ringsHtml = '';
            for (var rIdx = 0; rIdx < 10; rIdx++) ringsHtml += '<span class="studio-ring"></span>';

            return (
              '<div class="portfolio-reader studio-binder">' +
              '<div class="studio-binder-rings" aria-hidden="true">' + ringsHtml + '</div>' +
              '<div class="portfolio-reader-bar" style="background:#f7f7f9;border-bottom:1px solid #e2e2e8;">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;">' +
              '<span style="font-size:14px;font-weight:800;color:#18181b;">' + esc(labelText) + '</span>' +
              '<span class="font-mono-tabular" style="font-size:11px;color:#52525b;">' +
              (isFa ? 'صفحه ' + fmtDigits(idx + 1, true) + ' از ' + fmtDigits(total, true) : 'Page ' + (idx + 1) + ' / ' + total) +
              '</span></div>' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">' +
              '<button type="button" class="btn radio-btn-light" style="padding:6px 10px;font-size:11px;" data-pf-mode="' + pf.key + '">' +
              (mode === 'book' ? (isFa ? 'نمایش همه صفحات' : 'All Pages') : (isFa ? 'نمای تک‌صفحه' : 'Single Page')) +
              '</button>' +
              (mode === 'book'
                ? '<button type="button" class="btn radio-btn-light" style="padding:6px 10px;font-size:11px;" data-pf-step="' + pf.key + '" data-pf-dir="-1">' + (isFa ? 'قبلی' : 'Prev') + '</button>' +
                  '<button type="button" class="btn radio-btn-light" style="padding:6px 10px;font-size:11px;" data-pf-step="' + pf.key + '" data-pf-dir="1">' + (isFa ? 'بعدی' : 'Next') + '</button>' +
                  '<button type="button" class="btn btn-red" style="padding:6px 10px;font-size:11px;border-radius:999px;" data-pf-zoom="' + pf.key + '" data-pf-page="' + idx + '">' + (isFa ? 'بزرگ‌نمایی' : 'Zoom') + '</button>'
                : '') +
              shareButtonHtml({
                url: buildShareUrl('watch/designs/', { portfolio: pf.key, page: idx + 1 }),
                title: labelText + ' - ' + (idx + 1),
                isFa: isFa,
                variant: 'kindle',
                label: isFa ? 'اشتراک‌گذاری صفحه' : 'Share'
              }) +
              '</div></div>' +
              viewerBody +
              '</div>'
            );
          })
          .join('');

        bodyHtml =
          '<section class="cinema-stage"><div class="container">' +
          '<div class="studio-desk">' +
          '<div class="studio-ruler" aria-hidden="true">' +
          '<span>' + (isFa ? 'دفتر طراحی سبحان گنجی' : 'SG DESIGN STUDIO') + '</span>' +
          '<span dir="ltr">0 · 10 · 20 · 30 · 40 · 50 CM</span>' +
          '</div>' +
          '<div><div style="font-size:11px;font-weight:900;color:#e7010e;margin-bottom:4px;">' + (isFa ? 'میز طراحی، اتودها و کتابچه پورتفولیو' : 'DRAFTING DESK & INLINE PORTFOLIOS') + '</div>' +
          '<h2 style="margin:0;font-size:22px;font-weight:800;color:#18181b;">' + (isFa ? 'لوگوها، آیکون‌ها، کاورآرت‌ها و دیگر کارهای گرافیکی' : 'Logos, Icons, Cover Art & Graphic Design') + '</h2></div>' +
          portfolioHtml +
          '</div></div></section>';
      } else {
        var reelsHtml = films
          .map(function (f) {
            var activeCls = f.id === activeFilm.id ? ' is-active' : '';
            return (
              '<div class="reel-card' + activeCls + '">' +
              '<div>' +
              '<div style="font-size:11px;color:#888;font-weight:400;margin-bottom:6px;">' +
              esc(isFa ? f.type : f.typeEn || f.type) +
              (f.duration ? ' · <span class="font-mono-tabular" dir="ltr">' + esc(fmtDigits(f.duration, isFa)) + '</span>' : '') +
              '</div>' +
              '<h3 style="margin:0 0 8px;font-size:16px;font-weight:800;color:#fff;">' + esc(isFa ? f.title : f.titleEn || f.title) + '</h3>' +
              '<p style="margin:0;font-size:12px;line-height:1.7;color:#aaa;">' + esc(isFa ? f.synopsis : f.synopsisEn || f.synopsis) + '</p>' +
              '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" class="btn ' + (f.id === activeFilm.id ? 'btn-red' : '') + '" data-watch-reel="' + esc(f.id) + '">' +
              esc(isFa ? f.title : f.titleEn || f.title) +
              '</button>' +
              (f.youtubeUrl
                ? '<a href="' + esc(f.youtubeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">YouTube ↗</a>'
                : '') +
              '</div></div>'
            );
          })
          .join('');

        var activeFilmIdx = Math.max(0, films.findIndex(function (f) { return f.id === activeFilm.id; }));
        var tvChLabel = 'CH ' + String(activeFilmIdx + 1).padStart(2, '0') + ' / ' + String(films.length).padStart(2, '0');
        var tvDialDeg = Math.round((activeFilmIdx / Math.max(1, films.length)) * 360);

        bodyHtml =
          '<section class="cinema-stage"><div class="container" style="display:flex;flex-direction:column;gap:28px;">' +
          '<div class="tv-set-wrap cinema-screen-wrap">' +
          '<div class="tv-antenna" aria-hidden="true"><span class="tv-antenna-base"></span></div>' +
          '<div class="tv-cabinet">' +
          '<div class="tv-inner">' +
          '<div class="tv-bezel"><div class="tv-screen-glass">' +
          '<div class="tv-screen-bar">' +
          '<span style="font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(isFa ? activeFilm.title : activeFilm.titleEn || activeFilm.title) + '</span>' +
          '<span style="color:#888;font-weight:400;flex-shrink:0;">' +
          esc(isFa ? activeFilm.type : activeFilm.typeEn || activeFilm.type) +
          (activeFilm.duration ? ' · <span class="font-mono-tabular" dir="ltr">' + esc(fmtDigits(activeFilm.duration, isFa)) + '</span>' : '') +
          '</span></div>' +
          '<div class="cinema-iframe-wrap">' +
          '<iframe class="cinema-iframe" src="' + embedUrl + '" title="' + esc(activeFilm.titleEn || activeFilm.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
          '</div></div></div>' +
          '<div class="tv-side-panel">' +
          '<div style="width:100%;display:flex;align-items:center;justify-content:space-between;font-size:10px;color:#52525b;" class="font-mono-tabular">' +
          '<span style="display:inline-flex;align-items:center;gap:6px;font-weight:800;color:#18181b;"><span class="radio-led is-on" aria-hidden="true"></span>ON</span>' +
          '<span>SG · TV-16</span></div>' +
          '<div class="tv-ch-readout" dir="ltr">' + tvChLabel + '</div>' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;">' +
          '<button type="button" id="sg-tv-dial" class="tv-dial-btn" style="transform:rotate(' + tvDialDeg + 'deg);" title="' + (isFa ? 'تعویض کانال (فیلم بعدی)' : 'Next channel') + '" aria-label="' + (isFa ? 'کانال بعدی' : 'Next channel') + '"></button>' +
          '<div style="display:flex;gap:6px;">' +
          '<button type="button" id="sg-tv-prev" class="btn radio-btn-light" style="width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:12px;" aria-label="' + (isFa ? 'فیلم قبلی' : 'Previous film') + '">' + (isFa ? '→' : '←') + '</button>' +
          '<button type="button" id="sg-tv-next" class="btn radio-btn-light" style="width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:12px;" aria-label="' + (isFa ? 'فیلم بعدی' : 'Next film') + '">' + (isFa ? '←' : '→') + '</button>' +
          '</div></div>' +
          '<div class="tv-speaker-slots" aria-hidden="true"></div>' +
          '</div></div></div>' +
          '<div class="tv-feet" aria-hidden="true"><span class="tv-foot tv-foot--left"></span><span class="tv-foot tv-foot--right"></span></div>' +
          '</div>' +
          '<div class="cinema-bottom-deck" style="border:1px solid #222229;background:#0a0a0e;">' +
          '<div style="max-width:680px;">' +
          '<div style="font-size:11px;font-weight:800;color:#e7010e;">' +
          esc(isFa ? activeFilm.type : activeFilm.typeEn || activeFilm.type) +
          (activeFilm.year ? ' · ' + esc(activeFilm.year) : '') +
          (activeFilm.duration ? ' · <span class="font-mono-tabular" dir="ltr">' + esc(fmtDigits(activeFilm.duration, isFa)) + '</span>' : '') +
          '</div>' +
          '<h2 style="margin:4px 0 8px;font-size:24px;font-weight:800;color:#fff;">' + esc(isFa ? activeFilm.title : activeFilm.titleEn || activeFilm.title) + '</h2>' +
          '<p style="margin:0;font-size:13px;line-height:1.7;color:#bbb;">' + esc(isFa ? activeFilm.synopsis : activeFilm.synopsisEn || activeFilm.synopsis) + '</p>' +
          '</div>' +
          '<div class="action-row">' +
          (activeFilm.youtubeUrl
            ? '<a href="' + esc(activeFilm.youtubeUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'تماشا در یوتیوب رسمی ↗' : 'Watch on YouTube ↗') + '</a>'
            : '') +
          shareButtonHtml({
            url: buildShareUrl('watch/films/', { film: activeFilm.id }),
            title: isFa ? activeFilm.title : activeFilm.titleEn || activeFilm.title,
            isFa: isFa,
            label: isFa ? 'اشتراک‌گذاری لینک فیلم' : 'Share Film Link'
          }) +
          '</div></div>' +
          '<div class="reel-grid">' + reelsHtml + '</div>' +
          '</div></section>';
      }

      var lightboxHtml = '';
      if (lightbox) {
        var lbPf = portfolios.find(function (p) { return p.key === lightbox.key; });
        if (lbPf) {
          lightboxHtml =
            '<div class="portfolio-lightbox" id="sg-pf-lightbox">' +
            '<div class="portfolio-lightbox-bar">' +
            '<div style="display:flex;align-items:center;gap:12px;font-size:13px;font-weight:800;">' +
            '<span>' + esc(isFa ? lbPf.titleFa : lbPf.titleEn) + '</span>' +
            '<span class="font-mono-tabular" style="color:#999;font-weight:400;">' +
            (isFa ? 'صفحه ' + fmtDigits(lightbox.page + 1, true) + ' از ' + fmtDigits(lbPf.pages.length, true) : (lightbox.page + 1) + ' / ' + lbPf.pages.length) +
            '</span></div>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
            '<button type="button" class="btn" style="padding:6px 12px;" id="sg-lb-prev">' + (isFa ? 'قبلی' : 'Prev') + '</button>' +
            '<button type="button" class="btn" style="padding:6px 12px;" id="sg-lb-next">' + (isFa ? 'بعدی' : 'Next') + '</button>' +
            shareButtonHtml({
              url: buildShareUrl('watch/designs/', { portfolio: lbPf.key, page: lightbox.page + 1 }),
              title: (isFa ? lbPf.titleFa : lbPf.titleEn) + ' - ' + (lightbox.page + 1),
              isFa: isFa,
              label: isFa ? 'اشتراک‌گذاری' : 'Share'
            }) +
            '<button type="button" class="btn btn-red" style="padding:6px 12px;" id="sg-lb-close">' + (isFa ? 'بستن ×' : 'Close ×') + '</button>' +
            '</div></div>' +
            '<div class="portfolio-lightbox-body">' +
            '<img src="' + esc(lbPf.pages[lightbox.page]) + '" alt="' + (lightbox.page + 1) + '" />' +
            '</div></div>';
        }
      }

      var subBannerMap = {
        films: { eyebrow: isFa ? 'دیدنی · صفحه فیلم‌ها' : 'WATCH · FILMS PAGE', title: isFa ? 'فیلم‌ها' : 'FILMS' },
        videos: { eyebrow: isFa ? 'دیدنی · صفحه ویدیوها' : 'WATCH · VIDEOS PAGE', title: isFa ? 'ویدیوها' : 'VIDEOS' },
        designs: { eyebrow: isFa ? 'دیدنی · صفحه طراحی‌ها' : 'WATCH · DESIGNS PAGE', title: isFa ? 'طراحی‌ها' : 'DESIGNS' },
      };
      var curSubBanner = subBannerMap[subPage];

      if (subPage === 'films' && activeFilm) {
        syncShareQuery({ film: activeFilm.id });
      } else if (subPage === 'videos' && activePl) {
        syncShareQuery({ playlist: activePl.id, video: activeVid ? activeVid.videoId : '' });
      } else if (subPage === 'designs' && lightbox) {
        syncShareQuery({ portfolio: lightbox.key, page: lightbox.page + 1 });
      }

      root.innerHTML =
        dedicatedBackStripHtml(isFa, 'watch', subPage) +
        '<section class="page-banner"><div class="container">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">' +
        '<div><p class="eyebrow">' + curSubBanner.eyebrow + '</p>' +
        '<h1 class="page-title">' + curSubBanner.title + '</h1></div>' +
        '<div class="action-row">' +
        '<a href="' + esc(links.youtubePlaylist || '#') + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">YouTube ↗</a>' +
        '</div></div></div></section>' +
        bodyHtml +
        lightboxHtml;

      root.querySelectorAll('[data-watch-reel]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilmId = btn.getAttribute('data-watch-reel');
          render();
          var st = document.querySelector('.cinema-screen-wrap');
          if (st && typeof st.scrollIntoView === 'function') st.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });

      function stepTvChannel(delta) {
        if (!films.length) return;
        var cur = Math.max(0, films.findIndex(function (f) { return f.id === activeFilmId; }));
        var nxt = (cur + delta + films.length) % films.length;
        activeFilmId = films[nxt].id;
        render();
      }
      var tvDialBtn = document.getElementById('sg-tv-dial');
      if (tvDialBtn) tvDialBtn.addEventListener('click', function () { stepTvChannel(1); });
      var tvPrevBtn = document.getElementById('sg-tv-prev');
      if (tvPrevBtn) tvPrevBtn.addEventListener('click', function () { stepTvChannel(-1); });
      var tvNextBtn = document.getElementById('sg-tv-next');
      if (tvNextBtn) tvNextBtn.addEventListener('click', function () { stepTvChannel(1); });

      root.querySelectorAll('[data-vid-pl]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activePlaylistId = btn.getAttribute('data-vid-pl');
          videoSearch = '';
          render();
          var vs = document.getElementById('sg-video-stage');
          if (vs && typeof vs.scrollIntoView === 'function') vs.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });

      function bindVidCardClicks(scope) {
        (scope || root).querySelectorAll('[data-watch-vid]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (!activePl) return;
            activeVideoByPl[activePl.id] = btn.getAttribute('data-watch-vid');
            render();
            var vs = document.getElementById('sg-video-stage');
            if (vs && typeof vs.scrollIntoView === 'function') vs.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        });
      }
      bindVidCardClicks(root);

      var vidPrevBtn = document.getElementById('sg-vid-prev');
      if (vidPrevBtn && activePl && plVideos.length > 1) {
        vidPrevBtn.addEventListener('click', function () {
          var nextIdx = (activeVidIdx - 1 + plVideos.length) % plVideos.length;
          activeVideoByPl[activePl.id] = plVideos[nextIdx].videoId;
          render();
        });
      }
      var vidNextBtn = document.getElementById('sg-vid-next');
      if (vidNextBtn && activePl && plVideos.length > 1) {
        vidNextBtn.addEventListener('click', function () {
          var nextIdx = (activeVidIdx + 1) % plVideos.length;
          activeVideoByPl[activePl.id] = plVideos[nextIdx].videoId;
          render();
        });
      }
      var vidSearchInput = document.getElementById('sg-vid-search');
      if (vidSearchInput) {
        vidSearchInput.addEventListener('input', function () {
          videoSearch = vidSearchInput.value || '';
          var listEl = document.getElementById('sg-vid-list');
          if (listEl && typeof buildVidCardsHtml === 'function') {
            listEl.innerHTML = buildVidCardsHtml(videoSearch);
            bindVidCardClicks(listEl);
          }
        });
      }

      root.querySelectorAll('[data-pf-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-pf-mode');
          viewModeMap[key] = viewModeMap[key] === 'book' ? 'grid' : 'book';
          render();
        });
      });

      root.querySelectorAll('[data-pf-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-pf-step');
          var dir = Number(btn.getAttribute('data-pf-dir')) || 1;
          var pf = portfolios.find(function (p) { return p.key === key; });
          if (!pf) return;
          pageIdxMap[key] = (pageIdxMap[key] + dir + pf.pages.length) % pf.pages.length;
          render();
        });
      });

      root.querySelectorAll('[data-pf-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-pf-jump');
          var pg = Number(btn.getAttribute('data-pf-page')) || 0;
          pageIdxMap[key] = pg;
          render();
        });
      });

      root.querySelectorAll('[data-pf-zoom]').forEach(function (el) {
        el.addEventListener('click', function () {
          var key = el.getAttribute('data-pf-zoom');
          var pg = Number(el.getAttribute('data-pf-page')) || 0;
          lightbox = { key: key, page: pg };
          render();
        });
      });

      var lbBox = document.getElementById('sg-pf-lightbox');
      if (lbBox && lightbox) {
        var lbPfActive = portfolios.find(function (p) { return p.key === lightbox.key; });
        document.getElementById('sg-lb-close').addEventListener('click', function () {
          lightbox = null;
          render();
        });
        document.getElementById('sg-lb-prev').addEventListener('click', function () {
          if (!lbPfActive) return;
          lightbox.page = (lightbox.page - 1 + lbPfActive.pages.length) % lbPfActive.pages.length;
          render();
        });
        document.getElementById('sg-lb-next').addEventListener('click', function () {
          if (!lbPfActive) return;
          lightbox.page = (lightbox.page + 1) % lbPfActive.pages.length;
          render();
        });
        lbBox.addEventListener('click', function (e) {
          if (e.target === lbBox || e.target.classList.contains('portfolio-lightbox-body')) {
            lightbox = null;
            render();
          }
        });
      }
    }

    injectSharedChrome('watch', render);
    render();
    if (qWatch.film || qWatch.portfolio || qWatch.design || qWatch.playlist || qWatch.video) {
      window.setTimeout(function () {
        var target = document.getElementById('sg-video-stage') || document.querySelector('.cinema-screen-wrap') || document.querySelector('.portfolio-reader') || document.querySelector('.cinema-stage');
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }

  /* ==================== READ: HUB + DEDICATED BOOKS / POEMS / NOTES PAGES (NARROW SINGLE-PAGE KINDLE) ==================== */
  function initReadPage() {
    var initMode = consumeUrlParams();
    var qRead = getQueryParams();
    var subPage = getSubPage(initMode, ['books', 'poems', 'notes']);
    if (!subPage) {
      if (qRead.book) subPage = 'books';
      else if (qRead.poem || qRead.cat) subPage = 'poems';
      else if (qRead.note) subPage = 'notes';
    }
    var root = document.getElementById('read-root');
    var books = DATA.STORE_BOOKS || [];
    var enBooks = DATA.ENGLISH_BOOKS || [];
    var notes = DATA.NOTES_DATA || [];
    var categories = DATA.POETRY_CATEGORIES || [];
    if (qRead.book) {
      var inFa = books.some(function (b) { return b.id === qRead.book; });
      var inEn = enBooks.some(function (b) { return b.id === qRead.book; });
      if (inFa && !inEn) setLang('fa');
      else if (inEn && !inFa) setLang('en');
    }
    var bookCatFilter = 'all';
    var selectedBookId = (qRead.book && books.some(function (b) { return b.id === qRead.book; })) ? qRead.book : (books[0] ? books[0].id : '');
    var selectedEnBookId = (qRead.book && enBooks.some(function (b) { return b.id === qRead.book; })) ? qRead.book : (enBooks[0] ? enBooks[0].id : '');
    var initPoemObj = qRead.poem ? POEMS.find(function (p) { return p.id === qRead.poem; }) : null;
    var selectedCat = initPoemObj
      ? initPoemObj.category
      : (qRead.cat && categories.some(function (c) { return c.id === qRead.cat; }) ? qRead.cat : 'chekeh');
    var searchQ = '';
    var selectedPoemId = initPoemObj ? initPoemObj.id : (POEMS[0] ? POEMS[0].id : '');
    var selectedNoteId = (qRead.note && notes.some(function (n) { return n.id === qRead.note; })) ? qRead.note : (notes[0] ? notes[0].id : '');
    var fontSizeClass = 'font-md';

    var KINDLE_GAP = 56;
    var pageIdx = 0;
    var pageCount = 1;
    var pageStep = 0;
    var pageRtl = true;
    var pendingPos = 'start';
    var flashIn = false;
    var flipTimer = null;
    var flipPending = null;
    var kIdx = 0;
    var kCount = 1;
    var kindleNav = null;
    var suppressClickUntil = 0;
    var kindleGlobalsBound = false;

    function prefersReducedMotion() {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function setKindlePage(n) {
      var pg = root.querySelector('.kindle-pages');
      if (!pg) return;
      pageIdx = n;
      pg.style.transform = 'translateX(' + ((pageRtl ? 1 : -1) * n * pageStep) + 'px)';
      var isFaNow = getLang() === 'fa';
      var pctAll = Math.min(100, Math.round(((kIdx + (n + 1) / Math.max(1, pageCount)) / Math.max(1, kCount)) * 100));
      var st = root.querySelector('#sg-kindle-status');
      var fill = root.querySelector('#sg-kindle-fill');
      if (st) {
        st.textContent = (isFaNow ? 'صفحه ' : 'Page ') + fmtDigits(n + 1, isFaNow) + (isFaNow ? ' از ' : ' of ') + fmtDigits(pageCount, isFaNow) + ' · ' + fmtPct(pctAll, isFaNow);
      }
      if (fill) fill.style.width = pctAll + '%';
    }

    function layoutKindle(keepPos) {
      var vp = root.querySelector('.kindle-body');
      var pg = root.querySelector('.kindle-pages');
      if (!vp || !pg) return;
      var frac = keepPos && pageCount ? (flipPending != null ? flipPending : pageIdx) / pageCount : null;
      var cs = window.getComputedStyle(vp);
      var w = vp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      var h = vp.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      if (w < 40 || h < 40) return;
      pageRtl = pg.getAttribute('dir') === 'rtl';
      pageStep = w + KINDLE_GAP;
      pg.style.transform = 'none';
      pg.style.width = w + 'px';
      pg.style.height = h + 'px';
      pg.style.columnWidth = w + 'px';
      pg.style.columnGap = KINDLE_GAP + 'px';
      var rng = document.createRange();
      rng.selectNodeContents(pg);
      var rr = rng.getBoundingClientRect();
      var pr = pg.getBoundingClientRect();
      var extent = pageRtl ? (pr.right - rr.left) : (rr.right - pr.left);
      pageCount = Math.max(1, Math.ceil((extent - 2) / pageStep));
      var pos = keepPos ? frac : pendingPos;
      if (pos === 'end') pageIdx = pageCount - 1;
      else if (typeof pos === 'number') pageIdx = Math.max(0, Math.min(pageCount - 1, Math.floor(pos * pageCount)));
      else pageIdx = 0;
      pendingPos = 'start';
      setKindlePage(pageIdx);
      if (flashIn) {
        flashIn = false;
        var scr = root.querySelector('.kindle-screen');
        if (scr && !prefersReducedMotion()) {
          scr.classList.remove('is-flash-in');
          void scr.offsetWidth;
          scr.classList.add('is-flash-in');
        }
      }
    }

    function flipKindleTo(n) {
      var scr = root.querySelector('.kindle-screen');
      if (!scr || prefersReducedMotion()) {
        setKindlePage(n);
        return;
      }
      flipPending = n;
      clearTimeout(flipTimer);
      scr.classList.remove('is-flashing');
      void scr.offsetWidth;
      scr.classList.add('is-flashing');
      flipTimer = setTimeout(function () {
        flipPending = null;
        setKindlePage(n);
      }, 85);
    }

    function turnKindlePage(dir) {
      var cur = flipPending != null ? flipPending : pageIdx;
      var target = cur + dir;
      if (target >= 0 && target < pageCount) {
        flipKindleTo(target);
        return;
      }
      if (kindleNav) kindleNav.step(dir);
    }

    function bindKindleGlobals() {
      if (kindleGlobalsBound) return;
      kindleGlobalsBound = true;
      document.addEventListener('keydown', function (e) {
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        var d = 0;
        if (e.key === 'ArrowRight') d = pageRtl ? -1 : 1;
        else if (e.key === 'ArrowLeft') d = pageRtl ? 1 : -1;
        if (!d || !root.querySelector('.kindle-pages')) return;
        e.preventDefault();
        turnKindlePage(d);
      });
      var rzTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(rzTimer);
        rzTimer = setTimeout(function () { layoutKindle(true); }, 150);
      });
    }

    function getCounts() {
      var counts = { chekeh: 0, chameh: 0, chekameh: 0, chartakeh: 0, taraneh: 0 };
      POEMS.forEach(function (p) {
        if (counts[p.category] != null) counts[p.category] += 1;
      });
      return counts;
    }

    function getFilteredBooks(isFa) {
      if (!isFa) return enBooks;
      if (bookCatFilter === 'all') return books;
      return books.filter(function (b) { return b.bookCategory === bookCatFilter; });
    }

    function getFilteredPoems() {
      var q = searchQ.trim().toLowerCase();
      return POEMS.filter(function (p) {
        if (p.category !== selectedCat) return false;
        if (!q) return true;
        if ((p.title || '').toLowerCase().indexOf(q) !== -1) return true;
        return (p.verses || []).some(function (v) {
          return (v.text || '').toLowerCase().indexOf(q) !== -1;
        });
      });
    }

    function groupCouplets(poem) {
      var rows = [];
      var verses = poem.verses || [];
      var i = 0;
      while (i < verses.length) {
        var v = verses[i];
        if (!v.text || !v.text.trim()) {
          rows.push({ blank: true });
          i += 1;
          continue;
        }
        if (v.pos === 0 && i + 1 < verses.length && verses[i + 1].pos === 1) {
          rows.push({ left: v.text, right: verses[i + 1].text });
          i += 2;
          continue;
        }
        rows.push({ left: v.text });
        i += 1;
      }
      return rows;
    }

    function render() {
      var lang = getLang();
      var isFa = lang === 'fa';
      var enterArrow = isFa ? '←' : '→';

      if (!subPage) {
        var readPortals = [
          {
            href: pageUrl('read/books/'),
            kicker: isFa ? fmtDigits(books.length, true) + ' کتاب' : enBooks.length + ' Amazon Books',
            title: isFa ? 'کتاب‌ها' : 'Books',
            desc: isFa
              ? 'فهرست کامل آثار مکتوب فارسی در بخش‌های شعر، داستان و نقد ادبی همراه با گزیده متن در کیندل و لینک فروشگاه‌ها.'
              : 'Published English works by Sobhan Ganji on Amazon alongside reading excerpts and direct store pages.',
            cta: isFa ? 'ورود به صفحه کتاب‌ها' : 'Open Books Page',
          },
          {
            href: pageUrl('read/poems/'),
            kicker: isFa ? fmtDigits(POEMS.length || 201, true) + ' شعر' : (POEMS.length || 201) + ' Persian Poems',
            title: isFa ? 'شعرها' : 'Poetry Archive',
            desc: isFa
              ? 'آرشیو کامل شعرها در ۵ بخش چکه، چامه، چکامه، چارتکه و ترانه همراه با جست‌وجو و نمایش تک‌صفحه‌ای در کیندل.'
              : 'Complete 5-form Persian poetry archive (Chekeh, Chameh, Chekameh, Chartakeh, Taraneh) in a single-page Kindle view.',
            cta: isFa ? 'ورود به صفحه شعرها' : 'Open Poetry Page',
          },
          {
            href: pageUrl('read/notes/'),
            kicker: isFa ? fmtDigits(notes.length, true) + ' یادداشت' : notes.length + ' Persian Essays',
            title: isFa ? 'یادداشت‌ها' : 'Notes & Essays',
            desc: isFa
              ? 'مجموعه یادداشت‌ها، جستارهای انتقادی و نوشته‌های کوتاه ادبی سبحان گنجی برای مطالعه در کتاب‌خوان کیندل.'
              : 'Fifteen literary and critical notes in Persian, accessible in a dedicated single-page reader.',
            cta: isFa ? 'ورود به صفحه یادداشت‌ها' : 'Open Notes Page',
          },
        ];

        var readPortalHtml = readPortals
          .map(function (c) {
            return (
              '<a href="' + c.href + '" class="hub-portal-card">' +
              '<div>' +
              '<div class="font-mono-tabular" style="font-size:11px;color:#888;margin-bottom:14px;">' + esc(c.kicker) + '</div>' +
              '<h3 class="hub-portal-title">' + esc(c.title) + '</h3>' +
              '<p class="hub-portal-desc" style="margin-top:12px;">' + esc(c.desc) + '</p>' +
              '</div>' +
              '<div class="hub-portal-foot">' +
              '<span>' + esc(c.cta) + '</span>' +
              '<span class="hub-portal-arrow" aria-hidden="true">' + enterArrow + '</span>' +
              '</div></a>'
            );
          })
          .join('');

        root.innerHTML =
          dedicatedBackStripHtml(isFa, 'read', '') +
          '<section class="page-banner"><div class="container"><div class="page-banner-inner">' +
          '<div class="page-banner-copy">' +
          '<div><p class="eyebrow">' + (isFa ? 'بخش خواندنی · کتابخوان کیندل' : 'READ · BOOKS, POETRY & ESSAYS') + '</p>' +
          '<h1 class="page-title">' + (isFa ? 'کتاب‌ها، شعرها و یادداشت‌ها' : 'BOOKS, POETRY & NOTES') + '</h1></div>' +
          '<p style="margin:0;font-size:13px;color:#a1a1aa;max-width:560px;line-height:1.75;">' +
          (isFa
            ? 'برای ورود به صفحه اختصاصی هر بخش، یکی از سه بخش کتاب‌ها، شعرها یا یادداشت‌ها را انتخاب کنید.'
            : 'Select Books, Poetry, or Notes below to open its dedicated standalone reading page.') +
          '</p>' +
          (!isFa
            ? '<div class="action-row"><button type="button" id="sg-switch-fa-read" class="btn">Switch to Persian (FA) →</button></div>'
            : '') +
          '</div>' +
          '<div class="page-banner-frame"><img src="' + esc(assetUrl('./assets/read_page.jpg')) + '" alt="Sobhan Ganji Kindle Reader" class="page-banner-img page-banner-img--read" /></div>' +
          '</div></div></section>' +
          '<section class="hub-stage"><div class="container"><div class="hub-portal-grid-3">' +
          readPortalHtml +
          '</div></div></section>';

        var swBtnHub = document.getElementById('sg-switch-fa-read');
        if (swBtnHub) {
          swBtnHub.addEventListener('click', function () {
            setLang('fa');
            injectSharedChrome('read', render);
            render();
          });
        }
        return;
      }

      var counts = getCounts();
      var filteredBooks = getFilteredBooks(isFa);
      var filteredPoems = getFilteredPoems();
      var activePoem = filteredPoems.find(function (p) { return p.id === selectedPoemId; }) || filteredPoems[0] || POEMS[0];
      var activePoemIndex = Math.max(0, filteredPoems.findIndex(function (p) { return activePoem && p.id === activePoem.id; }));
      var activeId = isFa ? selectedBookId : selectedEnBookId;
      var selectedBook = filteredBooks.find(function (b) { return b.id === activeId; }) || filteredBooks[0] || {};
      var activeBookIndex = Math.max(0, filteredBooks.findIndex(function (b) { return b.id === selectedBook.id; }));
      var activeNote = notes.find(function (n) { return n.id === selectedNoteId; }) || notes[0];
      var activeNoteIndex = Math.max(0, notes.findIndex(function (n) { return activeNote && n.id === activeNote.id; }));

      var sidebarHtml = '';
      if (subPage === 'books') {
        var bCatBtns = '';
        if (isFa) {
          var bCats = [
            { id: 'all', fa: 'همه (' + fmtDigits(books.length, true) + ')' },
            { id: 'poetry', fa: 'شعر (' + fmtDigits(books.filter(function (b) { return b.bookCategory === 'poetry'; }).length, true) + ')' },
            { id: 'fiction', fa: 'داستانی (' + fmtDigits(books.filter(function (b) { return b.bookCategory === 'fiction'; }).length, true) + ')' },
            { id: 'nonfiction', fa: 'غیرداستانی (' + fmtDigits(books.filter(function (b) { return b.bookCategory === 'nonfiction'; }).length, true) + ')' },
          ];
          bCatBtns = '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + bCats
            .map(function (c) {
              return '<button type="button" class="btn ' + (bookCatFilter === c.id ? 'btn-red' : '') + '" data-book-cat="' + c.id + '">' + esc(c.fa) + '</button>';
            })
            .join('') + '</div>';
        }

        var bookListHtml = filteredBooks
          .map(function (b, idx) {
            var sel = b.id === selectedBook.id ? ' is-selected' : '';
            var metaLine = isFa ? fmtDigits(b.description || ((b.type || '') + ' - ' + (b.year || '')), true) : 'Amazon';
            var thumbHtml = b.coverUrl
              ? '<img class="read-list-thumb" src="' + esc(assetUrl(b.coverUrl)) + '" alt="" loading="lazy" draggable="false" />'
              : '<span class="read-list-thumb read-list-thumb--empty" aria-hidden="true"></span>';
            return (
              '<button type="button" class="read-list-item read-list-item--book' + sel + '" data-book-id="' + esc(b.id) + '">' +
              thumbHtml +
              '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:11px;color:#777;font-weight:400;" class="font-mono-tabular">' + fmtDigits(String(idx + 1).padStart(2, '0'), isFa) + ' · ' + esc(metaLine) + '</div>' +
              '<div style="font-size:13px;font-weight:800;">' + esc(isFa ? b.title : b.titleEn || b.title) + '</div>' +
              '</div></button>'
            );
          })
          .join('');

        var storeLinksHtml =
          (selectedBook.appleBooksUrl || selectedBook.amazonUrl || selectedBook.academiaUrl)
            ? '<div style="border-top:1px solid #26262e;padding-top:12px;display:flex;flex-wrap:wrap;gap:8px;">' +
              (selectedBook.appleBooksUrl
                ? '<a href="' + esc(selectedBook.appleBooksUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">Apple Books ↗</a>'
                : '') +
              (selectedBook.amazonUrl
                ? '<a href="' + esc(selectedBook.amazonUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">Amazon ↗</a>'
                : '') +
              (selectedBook.academiaUrl
                ? '<a href="' + esc(selectedBook.academiaUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">Academia.edu ↗</a>'
                : '') +
              shareButtonHtml({
                url: buildShareUrl('read/books/', { book: selectedBook.id, lang: lang }),
                title: isFa ? selectedBook.title : selectedBook.titleEn || selectedBook.title,
                isFa: isFa,
                label: isFa ? 'اشتراک‌گذاری کتاب' : 'Share Book'
              }) +
              '</div>'
            : '';

        sidebarHtml =
          '<div class="read-index-box">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">' +
          '<span>' + (isFa ? 'فهرست کتاب‌های فارسی' : 'English Books on Amazon') + '</span>' +
          '<span class="font-mono-tabular" style="color:#888;font-weight:400;">' + fmtDigits(filteredBooks.length, isFa) + (isFa ? ' کتاب' : ' titles') + '</span>' +
          '</div>' +
          bCatBtns +
          '<div class="read-list">' + bookListHtml + '</div>' +
          storeLinksHtml +
          '</div>';
      } else if (subPage === 'poems') {
        var catsHtml = categories
          .map(function (c) {
            var act = selectedCat === c.id ? ' btn-red' : '';
            return (
              '<button type="button" class="btn' + act + '" data-poem-cat="' + esc(c.id) + '">' +
              esc(c.title) + ' (' + fmtDigits(counts[c.id] || 0, true) + ')</button>'
            );
          })
          .join('');

        var listHtml = filteredPoems.length
          ? filteredPoems
              .map(function (p, idx) {
                var sel = activePoem && p.id === activePoem.id ? ' is-selected' : '';
                var firstLine = (p.verses.find(function (v) { return v.text && v.text.trim(); }) || {}).text || '';
                return (
                  '<button type="button" class="read-list-item' + sel + '" data-poem-id="' + esc(p.id) + '">' +
                  '<div style="min-width:0;">' +
                  '<div style="font-size:13px;font-weight:800;">' +
                  '<span class="font-mono-tabular" style="color:#777;font-weight:400;margin-inline-end:6px;">' + fmtDigits(String(idx + 1).padStart(2, '0'), true) + '</span>' +
                  esc(p.title) + '</div>' +
                  '<div style="font-size:11px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px;">' + esc(firstLine) + '</div>' +
                  '</div></button>'
                );
              })
              .join('')
          : '<div style="padding:24px;text-align:center;font-size:12px;color:#888;">شعری یافت نشد.</div>';

        sidebarHtml =
          '<div class="read-index-box">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">' +
          '<span>' + (isFa ? 'فهرست بخش‌های شعر' : 'Poetry Sections') + '</span>' +
          '<span class="font-mono-tabular" style="color:#888;font-weight:400;">' + fmtDigits(POEMS.length, isFa) + (isFa ? ' شعر' : ' poems') + '</span>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + catsHtml + '</div>' +
          '<input type="text" id="sg-poem-search" class="field-input" value="' + esc(searchQ) + '" placeholder="' + (isFa ? 'جستجو در عنوان یا مصراع...' : 'Search titles or lines...') + '" />' +
          '<div class="read-list">' + listHtml + '</div>' +
          '</div>';
      } else {
        var notesHtml = notes
          .map(function (n, idx) {
            var sel = activeNote && n.id === activeNote.id ? ' is-selected' : '';
            return (
              '<button type="button" class="read-list-item' + sel + '" data-note-id="' + esc(n.id) + '">' +
              '<div>' +
              '<div style="font-size:11px;color:#888;font-weight:400;" class="font-mono-tabular">' + fmtDigits(String(idx + 1).padStart(2, '0'), isFa) + ' · ' + esc(n.subtitle) + '</div>' +
              '<div style="font-size:14px;font-weight:800;">' + esc(n.title) + '</div>' +
              '</div></button>'
            );
          })
          .join('');
        sidebarHtml =
          '<div class="read-index-box">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">' +
          '<span>' + (isFa ? 'فهرست یادداشت‌ها' : 'Notes Index') + '</span>' +
          '<span class="font-mono-tabular" style="color:#888;font-weight:400;">' + fmtDigits(notes.length, isFa) + (isFa ? ' یادداشت' : ' notes') + '</span>' +
          '</div>' +
          '<div class="read-list">' + notesHtml + '</div>' +
          '</div>';
      }

      var kindleInnerHtml = '';
      var pct = 100;
      var kindleTopTitle = '';
      var kindleContentDir = subPage === 'books' ? (isFa ? 'rtl' : 'ltr') : 'rtl';
      if (subPage === 'books') {
        kIdx = activeBookIndex;
        kCount = filteredBooks.length;
        kindleTopTitle = isFa ? selectedBook.title : (selectedBook.titleEn || selectedBook.title);
        kindleNav = {
          step: function (dir) {
            if (!filteredBooks.length) return;
            var nextBook = filteredBooks[(activeBookIndex + dir + filteredBooks.length) % filteredBooks.length];
            if (isFa) selectedBookId = nextBook.id;
            else selectedEnBookId = nextBook.id;
            pendingPos = dir > 0 ? 'start' : 'end';
            flashIn = true;
            render();
          }
        };
      } else if (subPage === 'notes') {
        kIdx = activeNoteIndex;
        kCount = notes.length;
        kindleTopTitle = activeNote ? activeNote.title : '';
        kindleNav = {
          step: function (dir) {
            if (!notes.length) return;
            selectedNoteId = notes[(activeNoteIndex + dir + notes.length) % notes.length].id;
            pendingPos = dir > 0 ? 'start' : 'end';
            flashIn = true;
            render();
          }
        };
      } else {
        kIdx = activePoemIndex;
        kCount = filteredPoems.length;
        kindleTopTitle = activePoem ? activePoem.title : '';
        kindleNav = {
          step: function (dir) {
            if (!filteredPoems.length) return;
            selectedPoemId = filteredPoems[(activePoemIndex + dir + filteredPoems.length) % filteredPoems.length].id;
            pendingPos = dir > 0 ? 'start' : 'end';
            flashIn = true;
            render();
          }
        };
      }

      if (subPage === 'books') {
        pct = Math.round(((activeBookIndex + 1) / Math.max(1, filteredBooks.length)) * 100);
        var bookTitleTxt = isFa ? selectedBook.title : (selectedBook.titleEn || selectedBook.title);
        var coverCls = selectedBook.coverUrl ? '' : ' no-cover';
        kindleInnerHtml =
          '<div class="kindle-cover-page' + coverCls + '">' +
          (selectedBook.coverUrl
            ? '<img class="kindle-cover-img" src="' + esc(assetUrl(selectedBook.coverUrl)) + '" alt="' + esc(bookTitleTxt) + '" draggable="false" onerror="this.closest(\'.kindle-cover-page\').classList.add(\'cover-failed\')" />'
            : '') +
          '<div class="kindle-cover-fallback" dir="' + (isFa ? 'rtl' : 'ltr') + '">' +
          '<div class="kcf-title">' + esc(bookTitleTxt) + '</div>' +
          '<div class="kcf-author">' + (isFa ? 'سبحان گنجی' : 'Sobhan Ganji') + '</div>' +
          '</div>' +
          '</div>' +
          (selectedBook.excerpt
            ? '<blockquote dir="' + (isFa ? 'rtl' : 'ltr') + '" style="margin:0;padding:14px;background:rgba(0,0,0,0.04);border-inline-start:3px solid #e7010e;white-space:pre-line;">' + esc(selectedBook.excerpt) + '</blockquote>'
            : '');
      } else if (subPage === 'poems' && activePoem) {
        pct = filteredPoems.length ? Math.round(((activePoemIndex + 1) / filteredPoems.length) * 100) : 100;
        var coupletRows = groupCouplets(activePoem)
          .map(function (row) {
            if (row.blank) return '<div style="height:12px;"></div>';
            if (row.right) {
              return (
                '<div class="couplet-row">' +
                '<div>' + esc(row.left) + '</div>' +
                '<div class="couplet-b">' + esc(row.right) + '</div>' +
                '</div>'
              );
            }
            return '<div class="couplet-row"><div>' + esc(row.left) + '</div></div>';
          })
          .join('');

        kindleInnerHtml =
          '<div dir="rtl" style="margin-bottom:20px;border-bottom:1px solid #d9d0c0;padding-bottom:12px;">' +
          '<div style="font-size:11px;font-weight:500;color:#575148;">' + esc(activePoem.categoryLabelFa) + ' · ' + esc(fmtDigits(activePoem.poemNumber, isFa)) + '</div>' +
          '<h2 style="margin:4px 0 0;font-size:20px;font-weight:800;">' + esc(activePoem.title) + '</h2>' +
          '</div>' +
          '<div dir="rtl">' + coupletRows + '</div>';
      } else if (activeNote) {
        pct = Math.round(((activeNoteIndex + 1) / Math.max(1, notes.length)) * 100);
        kindleInnerHtml =
          '<div dir="rtl" style="border-bottom:1px solid #d9d0c0;padding-bottom:12px;margin-bottom:18px;">' +
          '<div style="font-size:11px;font-weight:800;color:#e7010e;">' + esc(activeNote.subtitle) + '</div>' +
          '<h2 style="margin:6px 0 6px;font-size:21px;font-weight:800;">' + esc(activeNote.title) + '</h2>' +
          '</div>' +
          '<p dir="rtl" style="margin:0;line-height:2;color:#575148;white-space:pre-line;">' +
          esc(activeNote.description || 'عنوان ثبت‌شده در بخش یادداشت‌ها. متن کامل یادداشت پس از بارگذاری در همین صفحه نمایش داده می‌شود.') +
          '</p>';
      }

      var readSubHeaderMap = {
        books: { eyebrow: isFa ? 'خواندنی · صفحه کتاب‌ها' : 'READ · BOOKS PAGE', title: isFa ? 'کتاب‌ها' : 'BOOKS' },
        poems: { eyebrow: isFa ? 'خواندنی · صفحه شعرها' : 'READ · POETRY PAGE', title: isFa ? 'شعرها' : 'POEMS' },
        notes: { eyebrow: isFa ? 'خواندنی · صفحه یادداشت‌ها' : 'READ · NOTES PAGE', title: isFa ? 'یادداشت‌ها' : 'NOTES' },
      };
      var curReadSub = readSubHeaderMap[subPage];

      var readShareUrl = subPage === 'books'
        ? buildShareUrl('read/books/', { book: selectedBook.id, lang: lang })
        : (subPage === 'poems' && activePoem)
        ? buildShareUrl('read/poems/', { cat: selectedCat, poem: activePoem.id })
        : (subPage === 'notes' && activeNote)
        ? buildShareUrl('read/notes/', { note: activeNote.id })
        : buildShareUrl('read/' + subPage + '/', {});

      if (subPage === 'books' && selectedBook.id) {
        syncShareQuery({ book: selectedBook.id, lang: lang });
      } else if (subPage === 'poems' && activePoem) {
        syncShareQuery({ cat: selectedCat, poem: activePoem.id });
      } else if (subPage === 'notes' && activeNote) {
        syncShareQuery({ note: activeNote.id });
      }

      root.innerHTML =
        dedicatedBackStripHtml(isFa, 'read', subPage) +
        '<section class="page-banner"><div class="container">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">' +
        '<div><p class="eyebrow">' + curReadSub.eyebrow + '</p>' +
        '<h1 class="page-title">' + curReadSub.title + '</h1></div>' +
        (!isFa && subPage === 'books'
          ? '<div class="action-row"><button type="button" id="sg-switch-fa-read" class="btn">کتاب‌های فارسی (FA) →</button></div>'
          : '') +
        '</div></div></section>' +

        '<section class="kindle-stage"><div class="container"><div class="split-grid-read">' +
        sidebarHtml +
        '<div>' +
        '<div class="kindle-chassis">' +
        '<div class="kindle-screen' + (subPage === 'books' ? ' is-books' : '') + '">' +
        '<div class="kindle-topbar">' +
        '<div class="kindle-topbar-title" dir="auto">' + esc(kindleTopTitle) + '</div>' +
        '<div class="kindle-topbar-tools">' +
        shareButtonHtml({
          url: readShareUrl,
          title: kindleTopTitle,
          isFa: isFa,
          variant: 'kindle',
          label: isFa ? 'اشتراک' : 'Share'
        }) +
        '</div></div>' +
        '<div class="kindle-body ' + fontSizeClass + (subPage === 'books' ? ' is-cover' : '') + '">' +
        '<div class="kindle-pages" dir="' + kindleContentDir + '">' + kindleInnerHtml + '</div>' +
        '<button type="button" class="kindle-zone kindle-zone-left" data-zone="left" tabindex="-1" aria-label="' + (isFa ? 'ورق زدن' : 'Turn page') + '"></button>' +
        '<button type="button" class="kindle-zone kindle-zone-right" data-zone="right" tabindex="-1" aria-label="' + (isFa ? 'ورق زدن' : 'Turn page') + '"></button>' +
        '</div>' +
        '<div class="kindle-progress-bar"><div class="kindle-progress-fill" id="sg-kindle-fill" style="width:' + pct + '%;"></div></div>' +
        '<div class="kindle-footer">' +
        '<button type="button" id="sg-kindle-prev" class="btn" style="background:#e5dfd2;color:#171717;border-color:#c9c1b2;">' + (isFa ? '‹ صفحه قبل' : '‹ Prev Page') + '</button>' +
        '<span id="sg-kindle-status" class="font-mono-tabular kindle-status"></span>' +
        '<button type="button" id="sg-kindle-next" class="btn" style="background:#e5dfd2;color:#171717;border-color:#c9c1b2;">' + (isFa ? 'صفحه بعد ›' : 'Next Page ›') + '</button>' +
        '</div>' +
        '<div class="kindle-flash" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="kindle-chin">kindle</div>' +
        '</div></div></div></div></section>';

      var switchFaBtn = document.getElementById('sg-switch-fa-read');
      if (switchFaBtn) {
        switchFaBtn.addEventListener('click', function () {
          setLang('fa');
          injectSharedChrome('read', render);
          render();
        });
      }
      document.getElementById('sg-kindle-prev').addEventListener('click', function () { turnKindlePage(-1); });
      document.getElementById('sg-kindle-next').addEventListener('click', function () { turnKindlePage(1); });

      root.querySelectorAll('.kindle-zone').forEach(function (z) {
        z.addEventListener('click', function () {
          if (Date.now() < suppressClickUntil) return;
          var left = z.getAttribute('data-zone') === 'left';
          turnKindlePage(left ? (pageRtl ? 1 : -1) : (pageRtl ? -1 : 1));
        });
      });

      var kBody = root.querySelector('.kindle-body');
      if (kBody) {
        var sx = 0, sy = 0, sActive = false;
        kBody.addEventListener('pointerdown', function (e) {
          sActive = true; sx = e.clientX; sy = e.clientY;
        });
        kBody.addEventListener('pointerup', function (e) {
          if (!sActive) return;
          sActive = false;
          var dx = e.clientX - sx, dy = e.clientY - sy;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            suppressClickUntil = Date.now() + 350;
            var forward = pageRtl ? dx > 0 : dx < 0;
            turnKindlePage(forward ? 1 : -1);
          }
        });
        kBody.addEventListener('pointercancel', function () { sActive = false; });
      }

      bindKindleGlobals();
      clearTimeout(flipTimer);
      flipPending = null;
      layoutKindle(false);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          if (root.querySelector('.kindle-pages')) layoutKindle(true);
        });
      }

      var searchEl = document.getElementById('sg-poem-search');
      if (searchEl) {
        searchEl.addEventListener('input', function (e) {
          searchQ = e.target.value;
          var pos = searchEl.selectionStart || searchQ.length;
          render();
          var again = document.getElementById('sg-poem-search');
          if (again) {
            again.focus();
            again.setSelectionRange(pos, pos);
          }
        });
      }

      root.querySelectorAll('[data-book-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          bookCatFilter = btn.getAttribute('data-book-cat');
          var nextList = getFilteredBooks(true);
          if (nextList[0]) selectedBookId = nextList[0].id;
          render();
        });
      });

      root.querySelectorAll('[data-poem-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedCat = btn.getAttribute('data-poem-cat');
          var first = POEMS.find(function (p) { return p.category === selectedCat; });
          if (first) selectedPoemId = first.id;
          render();
        });
      });

      root.querySelectorAll('[data-poem-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedPoemId = btn.getAttribute('data-poem-id');
          render();
        });
      });

      root.querySelectorAll('[data-note-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedNoteId = btn.getAttribute('data-note-id');
          render();
        });
      });

      root.querySelectorAll('[data-book-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var clickedId = btn.getAttribute('data-book-id');
          if (isFa) selectedBookId = clickedId;
          else selectedEnBookId = clickedId;
          render();
        });
      });
    }

    injectSharedChrome('read', render);
    render();
    if (qRead.book || qRead.poem || qRead.note) {
      window.setTimeout(function () {
        var selRow = document.querySelector('.read-list .read-list-item.is-selected');
        if (selRow && typeof selRow.scrollIntoView === 'function') {
          selRow.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
        var kindleEl = document.querySelector('.kindle-chassis');
        if (kindleEl && typeof kindleEl.scrollIntoView === 'function') {
          kindleEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }

  /* ==================== DO: HUB + DEDICATED MANTEC / MR JUDGE / VAJHE TASFIE SUB-PAGES ==================== */
  function initDoPage() {
    var initMode = consumeUrlParams();
    var subPage = getSubPage(initMode, ['mantec', 'mr-judge', 'xan', 'vajhe-tasfie']);
    var root = document.getElementById('do-root');
    var apps = DATA.HARDO_APPS || [];
    var services = DATA.HARDO_SERVICES || [];
    var glossary = DATA.VAJHE_TASFIE_GLOSSARY || [];

    function buildGlossaryRows(items, fa) {
      if (!items.length) {
        return (
          '<tr><td colspan="2" style="padding:24px 16px;text-align:center;font-size:12px;color:#888;background:#0e0e12;">' +
          (fa ? 'موردی با این جست‌وجو پیدا نشد.' : 'No matching entries found.') +
          '</td></tr>'
        );
      }
      return items
        .map(function (row, idx) {
          var bg = idx % 2 === 0 ? '#0d0d10' : '#131318';
          return (
            '<tr style="background:' + bg + ';border-bottom:1px solid #24242c;">' +
            '<td style="padding:10px 14px;font-weight:700;color:#fff;text-align:center;border-left:1px solid #24242c;white-space:nowrap;">' + esc(row.word) + '</td>' +
            '<td style="padding:10px 18px;color:#e2e2e7;text-align:center;line-height:1.75;">' + esc(row.compound) + '</td>' +
            '</tr>'
          );
        })
        .join('');
    }

    function render() {
      var lang = getLang();
      var isFa = lang === 'fa';
      var enterArrow = isFa ? '←' : '→';
      var mantecApp = apps[0] || {};
      var mrJudgeApp = apps[1] || {};
      var linksData = DATA.STUDIO_LINKS || {};
      var vajheUrl = linksData.vajheTasfieUrl || 'https://www.facebook.com/vajhetasfie/';
      var xanUrl = linksData.xanUrl || 'https://xan.base44.app/';

      if (!subPage) {
        var doCards = [
          {
            href: pageUrl('do/mantec/'),
            logo: assetUrl('./assets/Mantec_Logo.png'),
            logoBg: '#f7f7f5',
            logoCover: false,
            kicker: isFa ? 'ابزار ۰۱ · هر دو' : 'Tool 01 · Hardo',
            title: isFa ? mantecApp.name : mantecApp.nameEn,
            desc: isFa ? mantecApp.tagline : mantecApp.taglineEn,
            cta: isFa ? 'ورود به صفحه منطک' : 'Open Mantec Page',
          },
          {
            href: pageUrl('do/mr-judge/'),
            logo: assetUrl('./assets/Mr-Judge_Logo.png'),
            logoBg: '#f7f7f5',
            logoCover: false,
            kicker: isFa ? 'ابزار ۰۲ · هر دو' : 'Tool 02 · Hardo',
            title: isFa ? mrJudgeApp.name : mrJudgeApp.nameEn,
            desc: isFa ? mrJudgeApp.tagline : mrJudgeApp.taglineEn,
            cta: isFa ? 'ورود به صفحه آقای دادگر' : 'Open Mr Judge Page',
          },
          {
            href: pageUrl('do/xan/'),
            logo: assetUrl('./assets/Xan_Logo.png?v=20261231d'),
            logoBg: '#f7f7f5',
            logoCover: false,
            kicker: isFa ? 'سرویس ۰۳ · سفارش آنلاین' : 'Service 03 · Delivery',
            title: isFa ? 'خوان' : 'Xan',
            desc: isFa
              ? 'از خارج از ایران به تهران کباب تازه بفرست'
              : 'Send fresh Persian kebab to Tehran from abroad',
            cta: isFa ? 'ورود به صفحه خوان' : 'Open Xan Page',
          },
          {
            href: pageUrl('do/vajhe-tasfie/'),
            logo: assetUrl('./assets/Vajhe_Tasfie_Logo.jpg'),
            logoBg: '#fef100',
            logoCover: true,
            kicker: isFa ? 'صفحه ۰۴ · فیسبوک' : 'Page 04 · Archive',
            title: isFa ? 'وجه تصفیه' : 'Vajhe Tasfie',
            desc: isFa
              ? 'صفحه فیسبوک و واژه‌نامه ترکیب نهایی واژه در عصر صفت‌سالاری'
              : 'Official Facebook page & Era of Adjective-ocracy Persian Lexicon',
            cta: isFa ? 'ورود به صفحه وجه تصفیه' : 'Open Vajhe Tasfie Page',
          },
        ];

        var doPortalHtml = doCards
          .map(function (c) {
            var padStyle = c.logoCover ? 'padding:0;' : 'padding:6px;';
            var imgStyle = c.logoCover
              ? 'width:100%;height:100%;object-fit:cover;display:block;'
              : 'max-width:100%;max-height:100%;object-fit:contain;display:block;';
            return (
              '<a href="' + c.href + '" class="hub-portal-card--light">' +
              '<div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;">' +
              '<div style="width:56px;height:56px;border:2px solid #050505;' + padStyle + 'background:' + c.logoBg + ';display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
              '<img src="' + esc(c.logo) + '" alt="' + esc(c.title) + '" style="' + imgStyle + '" />' +
              '</div>' +
              '<span class="font-mono-tabular" style="font-size:11px;font-weight:700;color:#666;">' + esc(c.kicker) + '</span>' +
              '</div>' +
              '<h3 class="hub-portal-title">' + esc(c.title) + '</h3>' +
              '<p class="hub-portal-desc" style="margin-top:10px;">' + esc(c.desc) + '</p>' +
              '</div>' +
              '<div class="hub-portal-foot">' +
              '<span>' + esc(c.cta) + '</span>' +
              '<span class="hub-portal-arrow" aria-hidden="true">' + enterArrow + '</span>' +
              '</div></a>'
            );
          })
          .join('');

        var manifestoServicesHtml = services
          .map(function (s) {
            return (
              '<div class="manifesto-service-item">' +
              '<div class="font-mono-tabular" style="font-size:11px;color:#777;">' + esc(fmtDigits(s.number, isFa)) + '</div>' +
              '<h4 style="margin:6px 0;font-size:14px;font-weight:800;color:#050505;">' + esc(isFa ? s.title : s.titleEn) + '</h4>' +
              '<p style="margin:0;font-size:12px;color:#555;line-height:1.7;">' + esc(isFa ? s.description : s.descriptionEn) + '</p>' +
              '</div>'
            );
          })
          .join('');

        root.innerHTML =
          dedicatedBackStripHtml(isFa, 'do', '') +
          '<section class="page-banner"><div class="container"><div class="page-banner-inner">' +
          '<div class="page-banner-copy">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
          '<img src="' + esc(assetUrl('./assets/Hardo_Logo.png')) + '" alt="Hardo Logo" style="width:52px;height:52px;object-fit:contain;background:#fff;padding:6px;border:1px solid #333;flex-shrink:0;" />' +
          '<div><p class="eyebrow">' + (isFa ? 'بخش کردنی · معرفی محصولات و پروژه‌ها' : 'DO · HARDO PRODUCTS & PROJECTS') + '</p>' +
          '<h1 class="page-title">' + (isFa ? 'هر دو، خوان و وجه تصفیه' : 'HARDO, XAN & VAJHE TASFIE') + '</h1></div></div>' +
          '<div class="action-row">' +
          '<a href="' + esc(mantecApp.url || 'https://mantecapp.vercel.app') + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'سایت منطک (ورسل) ↗' : 'Mantec on Vercel ↗') + '</a>' +
          '<a href="' + esc(mrJudgeApp.url || 'https://mr-judge.vercel.app') + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'سایت آقای دادگر (ورسل) ↗' : 'Mr Judge on Vercel ↗') + '</a>' +
          '<a href="' + esc(xanUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'سایت خوان ↗' : 'Xan Website ↗') + '</a>' +
          '<a href="' + esc(vajheUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'وجه تصفیه (فیسبوک) ↗' : 'Vajhe Tasfie (Facebook) ↗') + '</a>' +
          '</div></div>' +
          '<div class="page-banner-frame"><img src="' + esc(assetUrl('./assets/do_page.jpg')) + '" alt="Hardo Company Brochure" class="page-banner-img page-banner-img--do" /></div>' +
          '</div></div></section>' +
          '<section class="hub-stage--light"><div class="container">' +
          '<div class="hub-portal-grid-4">' + doPortalHtml + '</div>' +
          '<div class="brochure-manifesto-card"><div class="manifesto-grid">' +
          '<div>' +
          '<h2 style="margin:0 0 12px;font-size:26px;font-weight:800;line-height:1.3;color:#050505;">' +
          (isFa ? 'ابزارهای تحلیل منطقی متن و داوری بی‌طرفانه اختلافات' : 'Logical text analysis and neutral dispute arbitration tools.') +
          '</h2>' +
          '<p style="margin:0;font-size:13px;color:#444;line-height:1.8;">' +
          (isFa ? 'فعالیت نرم‌افزاری شرکت «هر دو» بر ساخت دو ابزار تخصصی استوار است: «منطک» و «آقای دادگر».' : 'Hardo develops two reasoning applications: Mantec and Mr Judge.') +
          '</p></div>' +
          '<div class="manifesto-services-grid">' + manifestoServicesHtml + '</div>' +
          '</div></div>' +
          '</div></section>';
        return;
      }

      var subBannerMap = {
        mantec: {
          eyebrow: isFa ? 'کردنی · صفحه منطک' : 'DO · MANTEC',
          title: isFa ? mantecApp.name : mantecApp.nameEn,
          url: mantecApp.url || 'https://mantecapp.vercel.app',
          cta: isFa ? 'ورود به نسخه وب ↗' : 'Open Web App ↗',
        },
        'mr-judge': {
          eyebrow: isFa ? 'کردنی · صفحه آقای دادگر' : 'DO · MR JUDGE',
          title: isFa ? mrJudgeApp.name : mrJudgeApp.nameEn,
          url: mrJudgeApp.url || 'https://mr-judge.vercel.app',
          cta: isFa ? 'ورود به نسخه وب ↗' : 'Open Web App ↗',
        },
        xan: {
          eyebrow: isFa ? 'کردنی · صفحه خوان' : 'DO · XAN',
          title: isFa ? 'خوان' : 'XAN',
          url: xanUrl,
          cta: isFa ? 'باز کردن سایت خوان ↗' : 'Open Xan Website ↗',
        },
        'vajhe-tasfie': {
          eyebrow: isFa ? 'کردنی · صفحه وجه تصفیه' : 'DO · VAJHE TASFIE PAGE',
          title: isFa ? 'وجه تصفیه' : 'VAJHE TASFIE',
          url: vajheUrl,
          cta: isFa ? 'صفحه فیسبوک وجه تصفیه ↗' : 'Vajhe Tasfie (Facebook) ↗',
        },
      };
      var curDoBanner = subBannerMap[subPage];

      var folioHtml = '';
      if (subPage === 'mantec') {
        folioHtml =
          '<div class="brochure-card" id="brochure-mantec">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
          '<div class="app-logo-box"><img src="' + esc(assetUrl('./assets/Mantec_Logo.png')) + '" alt="' + esc(isFa ? mantecApp.name : mantecApp.nameEn) + '" /></div>' +
          '<div><div style="font-size:11px;color:#888;margin-bottom:4px;" class="font-mono-tabular">' + (isFa ? 'ابزار ۰۱ · تحلیلگر منطق متن' : 'Tool 01 · Logical Text Analyzer') + '</div>' +
          '<h2 style="margin:0;font-size:28px;font-weight:800;color:#fff;">' + esc(isFa ? mantecApp.name : mantecApp.nameEn) + '</h2>' +
          '<p style="margin:4px 0 0;font-size:13px;color:#e7010e;font-weight:700;">' + esc(isFa ? mantecApp.tagline : mantecApp.taglineEn) + '</p>' +
          '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<a href="' + esc(mantecApp.url || 'https://mantecapp.vercel.app') + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'نسخه وب منطک ↗' : 'Mantec Web App ↗') + '</a>' +
          (mantecApp.bazaarUrl
            ? '<a href="' + esc(mantecApp.bazaarUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'دانلود از کافه‌بازار ↗' : 'Cafe Bazaar ↗') + '</a>'
            : '') +
          (mantecApp.googlePlayUrl
            ? '<a href="' + esc(mantecApp.googlePlayUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'دانلود از گوگل پلی ↗' : 'Google Play ↗') + '</a>'
            : '') +
          '</div></div>' +
          '<p style="margin:0 0 20px;font-size:14px;line-height:1.9;color:#d4d4d8;">' + esc(isFa ? mantecApp.description : mantecApp.descriptionEn) + '</p>' +
          '<div class="brochure-grid-3">' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('01', isFa) + ' · ' + (isFa ? 'تشخیص خطاهای عقلی و تناقضات' : 'Logical Errors & Contradictions') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'بخش‌های دارای اشکال منطقی، خطای عقلانی یا تناقض مفهومی را در متن فارسی و انگلیسی مشخص می‌کند.' : 'Highlights logical errors and conceptual contradictions across Persian and English text.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('02', isFa) + ' · ' + (isFa ? 'شناسایی مغالطات با توضیح آموزشی' : 'Fallacy Detection & Explanations') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'نام دقیق مغالطه یا خطای استدلالی را همراه با توضیح روشن و آموزشی علت آن ارائه می‌دهد.' : 'Names each reasoning fallacy alongside a clear, educational explanation of why it fails.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('03', isFa) + ' · ' + (isFa ? 'سابقه بررسی‌ها و دانلود خروجی' : 'Saved History & Report Downloads') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'سابقهٔ بررسی‌هایتان اجمالاً در برنامه ذخیره می‌شود و خروجی هر تحلیل پس از خرید همیشه قابل دانلود است.' : 'Your analysis history is briefly saved in the app, and unlocked reports remain downloadable anytime.') + '</p></div>' +
          '</div></div>';
      } else if (subPage === 'mr-judge') {
        folioHtml =
          '<div class="brochure-card" id="brochure-mrjudge">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
          '<div class="app-logo-box"><img src="' + esc(assetUrl('./assets/Mr-Judge_Logo.png')) + '" alt="' + esc(isFa ? mrJudgeApp.name : mrJudgeApp.nameEn) + '" /></div>' +
          '<div><div style="font-size:11px;color:#888;margin-bottom:4px;" class="font-mono-tabular">' + (isFa ? 'ابزار ۰۲ · داوری منطقی اختلافات' : 'Tool 02 · Dispute Arbitration') + '</div>' +
          '<h2 style="margin:0;font-size:28px;font-weight:800;color:#fff;">' + esc(isFa ? mrJudgeApp.name : mrJudgeApp.nameEn) + '</h2>' +
          '<p style="margin:4px 0 0;font-size:13px;color:#e7010e;font-weight:700;">' + esc(isFa ? mrJudgeApp.tagline : mrJudgeApp.taglineEn) + '</p>' +
          '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<a href="' + esc(mrJudgeApp.url || 'https://mr-judge.vercel.app') + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'نسخه وب آقای دادگر ↗' : 'Mr Judge Web App ↗') + '</a>' +
          (mrJudgeApp.bazaarUrl
            ? '<a href="' + esc(mrJudgeApp.bazaarUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'دانلود از کافه‌بازار ↗' : 'Cafe Bazaar ↗') + '</a>'
            : '') +
          (mrJudgeApp.googlePlayUrl
            ? '<a href="' + esc(mrJudgeApp.googlePlayUrl) + '" target="_blank" rel="noopener noreferrer" class="btn">' + (isFa ? 'دانلود از گوگل پلی ↗' : 'Google Play ↗') + '</a>'
            : '') +
          '</div></div>' +
          '<p style="margin:0 0 20px;font-size:14px;line-height:1.9;color:#d4d4d8;">' + esc(isFa ? mrJudgeApp.description : mrJudgeApp.descriptionEn) + '</p>' +
          '<div class="brochure-grid-3">' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('01', isFa) + ' · ' + (isFa ? 'داوری منطقی اختلافات دوطرفه' : 'Neutral Two-Party Arbitration') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'بررسی منصفانه و منطقی اختلافات دوطرفه بر پایه واقعیات ثابت مشترک میان تمام فرهنگ‌ها.' : 'Resolves two-party disputes logically based on shared objective facts across cultures.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('02', isFa) + ' · ' + (isFa ? 'پشتیبانی از ۸ زبان و شهادت صوتی' : '8 Languages & Voice Testimony') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'تسلط بر ۸ زبان و امکان ثبت روایت و دریافت شهادت صوتی علاوه بر متن.' : 'Works across 8 languages and accepts voice testimony alongside written statements.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('03', isFa) + ' · ' + (isFa ? 'صدور دادنامه رسمی' : 'Official Ruling Decree') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'ارائه جمع‌بندی روشن داوری و صدور دادنامه رسمی برای ثبت نتیجه بررسی.' : 'Delivers a structured verdict summary and official ruling decree.') + '</p></div>' +
          '</div></div>';
      } else if (subPage === 'xan') {
        folioHtml =
          '<div class="brochure-card" id="brochure-xan">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
          '<div class="app-logo-box"><img src="' + esc(assetUrl('./assets/Xan_Logo.png?v=20261231d')) + '" alt="' + esc(isFa ? 'خوان' : 'Xan') + '" /></div>' +
          '<div><div style="font-size:11px;color:#888;margin-bottom:4px;" class="font-mono-tabular">' + (isFa ? 'سرویس ۰۳ · سفارش آنلاین غذا' : 'Service 03 · Online Food Delivery') + '</div>' +
          '<h2 style="margin:0;font-size:28px;font-weight:800;color:#fff;">' + (isFa ? 'خوان' : 'Xan') + '</h2>' +
          '<p style="margin:4px 0 0;font-size:13px;color:#e7010e;font-weight:700;">' + (isFa ? 'از خارج از ایران به تهران کباب تازه بفرست' : 'Send fresh Persian kebab to Tehran from abroad') + '</p>' +
          '</div></div>' +
          '<a href="' + esc(xanUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'ورود به سایت خوان ↗' : 'Open Xan Website ↗') + '</a>' +
          '</div>' +
          '<p style="margin:0 0 20px;font-size:14px;line-height:1.9;color:#d4d4d8;">' +
          (isFa
            ? 'با «خوان» می‌توانید از خارج از ایران برای عزیزانتان در تهران کباب تازه از رستوران نائب سفارش بدهید. مبلغ سفارش به‌صورت آنلاین و امن به دلار آمریکا با کارت بانکی پرداخت می‌شود و اطلاعات کارت شما ذخیره نمی‌شود. سفارش‌ها در تمام مناطق ۲۲‌گانه تهران، هر روز از ساعت ۱۱ صبح تا ۱۰ شب و معمولاً در کمتر از ۲ ساعت درب منزل تحویل داده می‌شوند.'
            : 'Xan lets you order fresh Persian kebab from Nayeb restaurant for your loved ones in Tehran while living outside Iran. Payments are processed securely online by bank card in USD (with automatic currency conversion and no stored card data). Orders are delivered across all 22 districts of Tehran every day from 11:00 AM to 10:00 PM, typically within 2 hours.') +
          '</p>' +
          '<div class="brochure-grid-3">' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('01', isFa) + ' · ' + (isFa ? 'سفارش از رستوران نائب' : 'Fresh Kebab from Nayeb') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'مشخصات گیرنده در تهران، تعداد پرس کباب و محل دقیق روی نقشه را ثبت کنید؛ هزینه ارسال در مبلغ هر پرس گنجانده شده است.' : 'Enter the recipient details in Tehran, serving count, and optional map pin; delivery is included in the per-serving price.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('02', isFa) + ' · ' + (isFa ? 'پرداخت امن ارزی' : 'Secure USD Card Payment') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'پرداخت آنلاین با کارت بانکی به دلار آمریکا و تبدیل خودکار ارز انجام می‌شود و اطلاعات کارت شما ذخیره نمی‌گردد.' : 'Pay securely online by bank card in USD with automatic currency conversion; card details are never stored.') + '</p></div>' +
          '<div style="border:1px solid #26262e;background:#121216;padding:14px;"><span style="color:#888;font-size:12px;font-weight:400;" class="font-mono-tabular">' + fmtDigits('03', isFa) + ' · ' + (isFa ? 'تحویل در ۲۲ منطقه تهران' : 'All 22 Tehran Districts') + '</span><p style="margin:6px 0 0;font-size:12px;color:#ccc;line-height:1.7;">' + (isFa ? 'تحویل هر روز از ساعت ۱۱ صبح تا ۱۰ شب، معمولاً در کمتر از ۲ ساعت پس از تایید پرداخت، همراه با پیگیری وضعیت سفارش.' : 'Daily delivery from 11:00 AM to 10:00 PM, usually in under 2 hours after payment confirmation, with order status tracking.') + '</p></div>' +
          '</div></div>';
      } else {
        folioHtml =
          '<div class="brochure-card" id="brochure-vajhetasfie">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
          '<div class="app-logo-box" style="background:#fef100;padding:0;overflow:hidden;"><img src="' + esc(assetUrl('./assets/Vajhe_Tasfie_Logo.jpg')) + '" alt="Vajhe Tasfie Logo" style="width:100%;height:100%;object-fit:cover;" /></div>' +
          '<div><div style="font-size:11px;color:#888;margin-bottom:4px;" class="font-mono-tabular">' + (isFa ? 'صفحه ۰۴ · صفحه فیسبوک' : 'Page 04 · Facebook Page') + '</div>' +
          '<h2 style="margin:0;font-size:28px;font-weight:800;color:#fff;">' + (isFa ? 'وجه تصفیه' : 'Vajhe Tasfie') + '</h2>' +
          '<p style="margin:4px 0 0;font-size:13px;color:#e7010e;font-weight:700;">' + (isFa ? 'صفحه رسمی «وجه تصفیه» در فیسبوک' : 'Official “Vajhe Tasfie” Page on Facebook') + '</p>' +
          '</div></div>' +
          '<a href="' + esc(vajheUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + (isFa ? 'باز کردن صفحه وجه تصفیه (فیسبوک) ↗' : 'Open Vajhe Tasfie (Facebook) ↗') + '</a>' +
          '</div>' +
          '<p style="margin:14px 0 0;font-size:14px;line-height:1.9;color:#d4d4d8;">' + (isFa ? 'برای مشاهده مطالب، نوشته‌ها و فعالیت‌های صفحه «وجه تصفیه» مستقیماً وارد صفحه فیسبوک شوید.' : 'Open the dedicated “Vajhe Tasfie” page directly on Facebook.') + '</p>' +
          '<div style="margin-top:22px;padding-top:20px;border-top:1px solid #222228;">' +
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">' +
          '<div>' +
          '<h3 style="margin:0;font-size:17px;font-weight:800;color:#fff;">' + (isFa ? 'جدول ترکیب نهایی واژه در عصر صفت‌سالاری' : 'Vajhe Tasfie Lexicon — Era of Adjective-ocracy (Persian Original)') + '</h3>' +
          '<div id="vajhe-count" class="font-mono-tabular" style="font-size:12px;color:#888;margin-top:4px;">' +
          (isFa ? fmtDigits(glossary.length, true) + ' از ' + fmtDigits(glossary.length, true) + ' واژه' : glossary.length + ' of ' + glossary.length + ' entries') +
          '</div></div>' +
          '<input id="vajhe-search-input" type="text" dir="rtl" placeholder="' + (isFa ? 'جست‌وجو در واژه‌ها...' : 'Search Persian entries...') + '" style="background:#121216;border:1px solid #2a2a34;color:#fff;padding:8px 12px;font-size:12px;" />' +
          '</div>' +
          '<div style="overflow-x:auto;border:1px solid #2b2b34;" dir="rtl">' +
          '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
          '<thead><tr style="background:#18181e;color:#fff;border-bottom:1px solid #34343f;">' +
          '<th style="padding:11px 14px;font-weight:700;text-align:center;border-left:1px solid #2b2b34;white-space:nowrap;width:130px;">واژهٔ امروزی</th>' +
          '<th style="padding:11px 18px;font-weight:700;text-align:center;">ترکیب نهایی واژه در عصر صفت‌سالاری</th>' +
          '</tr></thead>' +
          '<tbody id="vajhe-tbody">' + buildGlossaryRows(glossary, isFa) + '</tbody>' +
          '</table></div></div></div>';
      }

      root.innerHTML =
        dedicatedBackStripHtml(isFa, 'do', subPage) +
        '<section class="page-banner"><div class="container">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">' +
        '<div><p class="eyebrow">' + curDoBanner.eyebrow + '</p>' +
        '<h1 class="page-title">' + esc(curDoBanner.title) + '</h1></div>' +
        '<div class="action-row">' +
        shareButtonHtml({
          url: buildShareUrl('do/' + subPage + '/', {}),
          title: curDoBanner.title,
          isFa: isFa,
          label: isFa ? 'اشتراک‌گذاری صفحه' : 'Share Page'
        }) +
        '<a href="' + esc(curDoBanner.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-red">' + esc(curDoBanner.cta) + '</a>' +
        '</div></div></div></section>' +
        '<section class="brochure-stage"><div class="container">' +
        folioHtml +
        '</div></section>';

      var searchEl = document.getElementById('vajhe-search-input');
      var tbodyEl = document.getElementById('vajhe-tbody');
      var countEl = document.getElementById('vajhe-count');
      if (searchEl && tbodyEl && countEl) {
        searchEl.addEventListener('input', function () {
          var q = (searchEl.value || '').trim();
          var filtered = !q
            ? glossary
            : glossary.filter(function (row) {
                return row.word.indexOf(q) !== -1 || row.compound.indexOf(q) !== -1;
              });
          tbodyEl.innerHTML = buildGlossaryRows(filtered, isFa);
          countEl.textContent = isFa
            ? fmtDigits(filtered.length, true) + ' از ' + fmtDigits(glossary.length, true) + ' واژه'
            : filtered.length + ' of ' + glossary.length + ' entries';
        });
      }
    }

    injectSharedChrome('do', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body.getAttribute('data-page');
    if (page === 'home') {
      var qHome = getQueryParams();
      var targetSub = '';
      if (qHome.ep || qHome.show) targetSub = 'listen/podcasts/';
      else if (qHome.track || qHome.album) targetSub = 'listen/music/';
      else if (qHome.poem || qHome.cat) targetSub = 'read/poems/';
      else if (qHome.note) targetSub = 'read/notes/';
      else if (qHome.book) targetSub = 'read/books/';
      else if (qHome.film) targetSub = 'watch/films/';
      else if (qHome.playlist || qHome.video) targetSub = 'watch/videos/';
      else if (qHome.portfolio || qHome.design || qHome.page) targetSub = 'watch/designs/';
      if (targetSub) {
        window.location.replace(pageUrl(targetSub) + window.location.search + window.location.hash);
        return;
      }
      initHomePage();
    }
    else if (page === 'listen') initListenPage();
    else if (page === 'watch') initWatchPage();
    else if (page === 'read') initReadPage();
    else if (page === 'do') initDoPage();
    else if (page === 'item') {
      var qItem = getQueryParams();
      var itemPath = window.location.pathname || '';
      var podMatch = itemPath.match(/\/listen\/podcasts\/([^/]+)(?:\/(?:index\.html)?)?$/);
      var musMatch = itemPath.match(/\/listen\/music\/([^/]+)(?:\/(?:index\.html)?)?$/);
      var vidMatch = itemPath.match(/\/watch\/videos\/([^/]+)(?:\/(?:index\.html)?)?$/);
      function buildItemRedirect(targetFolder, extraKey, extraVal) {
        var sp = new URLSearchParams(window.location.search || '');
        sp.set(extraKey, extraVal);
        return pageUrl(targetFolder) + '?' + sp.toString() + window.location.hash;
      }
      if (podMatch && qItem.ep) {
        window.location.replace(
          buildItemRedirect('listen/podcasts/', 'show', decodeURIComponent(podMatch[1]))
        );
        return;
      }
      if (musMatch && qItem.track) {
        window.location.replace(
          buildItemRedirect('listen/music/', 'album', decodeURIComponent(musMatch[1]))
        );
        return;
      }
      if (vidMatch && qItem.video) {
        window.location.replace(
          buildItemRedirect('watch/videos/', 'playlist', decodeURIComponent(vidMatch[1]))
        );
        return;
      }
      var itemSection = document.body.getAttribute('data-section') || '';
      var defaultLang = document.body.getAttribute('data-default-lang');
      if (defaultLang && !qItem.lang && !localStorage.getItem(LANG_KEY)) {
        document.documentElement.lang = defaultLang;
        document.documentElement.dir = defaultLang === 'fa' ? 'rtl' : 'ltr';
        document.body.classList.toggle('lang-fa', defaultLang === 'fa');
        document.body.classList.toggle('lang-en', defaultLang !== 'fa');
      }
      injectSharedChrome(itemSection, function () {});
    }
  });
})();
