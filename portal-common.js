/* cg.ceosvg.in — Shared Portal Common JavaScript (portal-common.js · v4.39) */

/* 1. Service Worker Registration */

if (!window.__ceosvgSwInit) { window.__ceosvgSwInit = true;
(function(){
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
  window.addEventListener("load", function() {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function(){});
  });
})();
}

/* 2. Universal Automatic Last-Updated Date Engine */

if (!window.__ceosvgDateInit) { window.__ceosvgDateInit = true;
/* ==========================================================================
   UNIVERSAL AUTOMATIC LAST-UPDATED DATE ENGINE (TAMIL & ENGLISH)
   Automatically updates #portalLastUpdatedDate & .footer-last-updated across all pages
   ========================================================================== */
(function() {
  var TAMIL_MONTHS = [
    "ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்",
    "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"
  ];
  var ENGLISH_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function getCurrentPortalDateParts() {
    var now = new Date();
    try {
      var fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "numeric",
        year: "numeric"
      });
      var parts = fmt.formatToParts(now);
      var day = now.getDate(), month = now.getMonth(), year = now.getFullYear();
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === "day") day = parseInt(parts[i].value, 10);
        if (parts[i].type === "month") month = parseInt(parts[i].value, 10) - 1;
        if (parts[i].type === "year") year = parseInt(parts[i].value, 10);
      }
      return { day: day, month: month, year: year };
    } catch (e) {
      return { day: now.getDate(), month: now.getMonth(), year: now.getFullYear() };
    }
  }

  window.updatePortalLastUpdatedDate = function(langOverride) {
    var d = getCurrentPortalDateParts();
    var isEn = false;
    if (langOverride) {
      isEn = (langOverride === "en");
    } else {
      try {
        isEn = (localStorage.getItem("svgnext_lang") === "en") || (document.documentElement.lang === "en");
      } catch (e) {}
    }
    var formattedDate = isEn
      ? (d.day + " " + ENGLISH_MONTHS[d.month] + " " + d.year)
      : (d.day + " " + TAMIL_MONTHS[d.month] + " " + d.year);

    var dateNodes = document.querySelectorAll("#portalLastUpdatedDate, [data-auto-last-updated='date']");
    for (var i = 0; i < dateNodes.length; i++) {
      dateNodes[i].textContent = formattedDate;
      dateNodes[i].setAttribute("data-ta-date", d.day + " " + TAMIL_MONTHS[d.month] + " " + d.year);
      dateNodes[i].setAttribute("data-en-date", d.day + " " + ENGLISH_MONTHS[d.month] + " " + d.year);
    }

    var labelNodes = document.querySelectorAll(".auto-last-updated-label");
    for (var j = 0; j < labelNodes.length; j++) {
      labelNodes[j].textContent = isEn ? "Last Updated: " : "கடைசியாகப் புதுப்பிக்கப்பட்டது: ";
    }

    var badge = document.getElementById("footerAutoUpdatedBadge");
    if (badge && !badge.querySelector("#portalLastUpdatedDate")) {
      badge.innerHTML = '📅 <span class="auto-last-updated-label">' +
        (isEn ? 'Last Updated: ' : 'கடைசியாகப் புதுப்பிக்கப்பட்டது: ') +
        '</span><span id="portalLastUpdatedDate" data-auto-last-updated="date">' + formattedDate + '</span>';
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() { window.updatePortalLastUpdatedDate(); });
  } else {
    window.updatePortalLastUpdatedDate();
  }

  document.addEventListener("click", function(e) {
    var btn = e.target && e.target.closest ? e.target.closest("#btnBilingualToggle, .lang-switch-btn") : null;
    if (btn) {
      setTimeout(function() { window.updatePortalLastUpdatedDate(); }, 60);
    }
  });
})();
}

/* 3. Universal Intl 9-Button Accessibility Toolbar */

(function() {
  if (window.__hasUniversalIntl9BtnToolbar) return;
  window.__hasUniversalIntl9BtnToolbar = true;

  var currentFontStep = 0;
  window.adjustPortalFontSize = window.adjustPortalFontSize || function(delta) {
    if (delta === 0) currentFontStep = 0;
    else currentFontStep = Math.max(-2, Math.min(3, currentFontStep + delta));
    var scale = 100 + (currentFontStep * 6);
    document.documentElement.style.fontSize = scale + "%";
    var btnNormal = document.getElementById("btnFontNormal");
    if (btnNormal) btnNormal.classList.toggle("active", currentFontStep === 0);
    try { localStorage.setItem("svgnext_font_step", String(currentFontStep)); } catch(e) {}
  };

  window.toggleHighContrastMode = window.toggleHighContrastMode || function() {
    var isHC = document.body.classList.toggle("high-contrast-mode");
    var btn = document.getElementById("btnHighContrast");
    if (btn) btn.classList.toggle("active", isHC);
    try { localStorage.setItem("svgnext_hc", isHC ? "1" : "0"); } catch(e) {}
  };

  window.toggleReadableSpacing = window.toggleReadableSpacing || function() {
    var isRS = document.body.classList.toggle("readable-spacing-mode");
    var btn = document.getElementById("btnReadableSpacing");
    if (btn) btn.classList.toggle("active", isRS);
    try { localStorage.setItem("svgnext_rs", isRS ? "1" : "0"); } catch(e) {}
  };

  var audioSpeaking = false;
  window.togglePortalAudioGuide = window.togglePortalAudioGuide || function() {
    var btn = document.getElementById("btnAudioGuide");
    if (!("speechSynthesis" in window)) {
      alert("உங்கள் உலாவியில் குரல் வழிகாட்டி வசதி (Web Speech Synthesis) இல்லை.");
      return;
    }
    if (audioSpeaking) {
      window.speechSynthesis.cancel();
      audioSpeaking = false;
      if (btn) {
        btn.classList.remove("active");
        btn.innerHTML = "🔊";
        btn.title = "பக்கத்தின் சுருக்கத்தைக் குரல் வழியாகக் கேட்க (Audio Screen Reader)";
      }
      return;
    }
    var titleText = document.title || "உயர்கல்வி மற்றும் வேலைவாய்ப்பு வழிகாட்டி";
    var h1El = document.querySelector("h1, .banner-main-title, .banner-title-tamil");
    var descEl = document.querySelector(".banner-desc, h2, p");
    var text = titleText + ". " + (h1El ? h1El.innerText : "") + ". " + (descEl ? descEl.innerText : "");
    var utter = new SpeechSynthesisUtterance(text.slice(0, 480));
    utter.lang = window.isEnglishMode ? "en-IN" : "ta-IN";
    utter.rate = 0.95;
    utter.onend = function() {
      audioSpeaking = false;
      if (btn) {
        btn.classList.remove("active");
        btn.innerHTML = "🔊";
        btn.title = "பக்கத்தின் சுருக்கத்தைக் குரல் வழியாகக் கேட்க (Audio Screen Reader)";
      }
    };
    audioSpeaking = true;
    if (btn) {
      btn.classList.add("active");
      btn.innerHTML = "⏹️";
      btn.title = "குரல் வழிகாட்டியை நிறுத்து (Stop Audio Guide)";
    }
    window.speechSynthesis.speak(utter);
  };

  var PORTAL_THEMES = [
    { cls: "", labelTa: "வண்ணம்: Neo-Aurora", labelEn: "Theme: Neo-Aurora" },
    { cls: "theme-emerald-luxe", labelTa: "வண்ணம்: Royal Emerald", labelEn: "Theme: Royal Emerald" },
    { cls: "theme-sunset-velvet", labelTa: "வண்ணம்: Sunset Velvet", labelEn: "Theme: Sunset Velvet" },
    { cls: "theme-cyber-dark", labelTa: "வண்ணம்: Cyber Dark", labelEn: "Theme: Cyber Dark" }
  ];
  var currentThemeIndex = 0;

  function applyThemeByIndex(idx) {
    currentThemeIndex = ((idx % PORTAL_THEMES.length) + PORTAL_THEMES.length) % PORTAL_THEMES.length;
    PORTAL_THEMES.forEach(function(t) {
      if (t.cls) document.body.classList.remove(t.cls);
    });
    var chosen = PORTAL_THEMES[currentThemeIndex];
    if (chosen.cls) document.body.classList.add(chosen.cls);
    var btn = document.getElementById("btnThemePalette");
    if (btn) {
      btn.innerHTML = "🎨";
      btn.title = window.isEnglishMode ? chosen.labelEn : chosen.labelTa;
    }
    try { localStorage.setItem("svgnext_theme_idx", String(currentThemeIndex)); } catch(e) {}
  }

  window.cyclePortalColorTheme = window.cyclePortalColorTheme || function() {
    applyThemeByIndex(currentThemeIndex + 1);
  };

  function ensureSubpageSearchModal() {
    var existing = document.getElementById("univSubpageSearchBackdrop");
    if (existing) return existing;
    var backdrop = document.createElement("div");
    backdrop.id = "univSubpageSearchBackdrop";
    backdrop.className = "univ-search-modal-backdrop";
    backdrop.innerHTML = [
      '<div class="univ-search-modal" role="dialog" aria-label="குரல் வழித் தேடல்">',
      '  <div class="univ-search-modal-header">',
      '    <div class="univ-search-modal-title">🎤 குரல் வழி & உடனடிப் பக்கத் தேடல்</div>',
      '    <button type="button" class="univ-search-close-btn" id="univSearchCloseBtn">✕ மூடுக</button>',
      '  </div>',
      '  <div class="univ-search-input-wrap">',
      '    <input type="text" id="univSearchInput" class="univ-search-input" placeholder="இப்பக்கத்தில் தேடச் சொல்லை உள்ளிடவும் அல்லது பேசவும்..." />',
      '  </div>',
      '  <div id="univSearchResults" class="univ-search-results">இப்பக்கத்தில் உள்ள தலைப்புகள், அட்டவணைகள் மற்றும் விவரங்களைத் தேடலாம்...</div>',
      '</div>'
    ].join("");
    document.body.appendChild(backdrop);

    document.getElementById("univSearchCloseBtn").onclick = function() {
      backdrop.classList.remove("open");
    };
    backdrop.addEventListener("click", function(e) {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });

    var input = document.getElementById("univSearchInput");
    input.addEventListener("input", function() {
      runSubpageSearch(input.value);
    });
    return backdrop;
  }

  function runSubpageSearch(q) {
    var resBox = document.getElementById("univSearchResults");
    if (!resBox) return;
    var query = (q || "").trim().toLowerCase();
    if (!query) {
      resBox.innerHTML = "இப்பக்கத்தில் உள்ள தலைப்புகள், அட்டவணைகள் மற்றும் விவரங்களைத் தேடலாம்.";
      return;
    }
    var nodes = document.querySelectorAll("h1, h2, h3, h4, p, li, td, th, .resource-card, .card, .res-card");
    var hits = [];
    var seen = {};
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("#intlAccessibilityToolbar") || el.closest("#univSubpageSearchBackdrop")) continue;
      var txt = (el.innerText || "").trim().replace(/\s+/g, " ");
      if (txt.length > 8 && txt.toLowerCase().indexOf(query) !== -1 && !seen[txt.slice(0, 80)]) {
        seen[txt.slice(0, 80)] = true;
        hits.push({ el: el, text: txt.slice(0, 160) });
        if (hits.length >= 12) break;
      }
    }
    if (!hits.length) {
      resBox.innerHTML = '<div>இப்பக்கத்தில் முடிவுகள் இல்லை. <a href="index.html" style="color:#4f46e5;font-weight:700;">🏠 முதன்மை வழிகாட்டிப் பக்கத்தில் தேட இங்கே சொடுக்கவும் →</a></div>';
      return;
    }
    resBox.innerHTML = "";
    hits.forEach(function(h) {
      var div = document.createElement("div");
      div.className = "univ-search-hit";
      div.textContent = h.text;
      div.onclick = function() {
        document.getElementById("univSubpageSearchBackdrop").classList.remove("open");
        h.el.scrollIntoView({ behavior: "smooth", block: "center" });
        var origBg = h.el.style.backgroundColor;
        h.el.style.transition = "background-color 0.4s ease";
        h.el.style.backgroundColor = "#fef08a";
        setTimeout(function() { h.el.style.backgroundColor = origBg; }, 2200);
      };
      resBox.appendChild(div);
    });
  }

  window.openVoiceSearchDirectly = window.openVoiceSearchDirectly || function() {
    var pageSearchInput = document.getElementById("searchInput") || document.getElementById("portalUniversalSearchInput");
    var modal = ensureSubpageSearchModal();
    modal.classList.add("open");
    var univInput = document.getElementById("univSearchInput");
    if (univInput) univInput.focus();

    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    var vBtn = document.getElementById("btnVoiceQuickSearch");
    if (!SpeechRec) return;
    try {
      var rec = new SpeechRec();
      rec.lang = window.isEnglishMode ? "en-IN" : "ta-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      if (vBtn) vBtn.innerHTML = "🔴";
      rec.onresult = function(event) {
        var transcript = event.results[0][0].transcript || "";
        if (univInput) {
          univInput.value = transcript;
          runSubpageSearch(transcript);
        }
        if (pageSearchInput) {
          pageSearchInput.value = transcript;
          pageSearchInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };
      rec.onend = function() {
        if (vBtn) vBtn.innerHTML = "🎤";
      };
      rec.onerror = function() {
        if (vBtn) vBtn.innerHTML = "🎤";
      };
      rec.start();
    } catch(e) {}
  };

  window.isEnglishMode = false;
  var COMMON_TA_EN_PAIRS = [
    ["முகப்பு", "Home"],
    ["வழிகாட்டி முகப்பு", "Guidance Home"],
    ["தள வரைபடம்", "Sitemap"],
    ["முழு தள வரைபடம் (Sitemap)", "Complete Sitemap"],
    ["கல்வி வளங்கள்", "Educational Resources"],
    ["உயர்கல்வி வழிகாட்டி", "Higher Education Guide"],
    ["வேலைவாய்ப்பு", "Career & Employment"],
    ["கல்வி உதவித்தொகை", "Scholarships"],
    ["கல்விக் கடன்", "Education Loan"],
    ["நுழைவுத் தேர்வுகள்", "Entrance Exams"],
    ["கல்லூரிகள்", "Colleges"]
  ];

  window.toggleBilingualMode = window.toggleBilingualMode || function() {
    window.isEnglishMode = !window.isEnglishMode;
    var isEn = window.isEnglishMode;
    var btnLang = document.getElementById("btnBilingualToggle");
    if (btnLang) {
      btnLang.classList.toggle("active", isEn);
      btnLang.innerHTML = "🌐";
      btnLang.title = isEn ? "Language: English ⇄ தமிழ்" : "இருமொழி மாற்றி: தமிழ் ⇄ English";
    }
    var btnHC = document.getElementById("btnHighContrast");
    if (btnHC) btnHC.innerHTML = "🌓";
    var btnRS = document.getElementById("btnReadableSpacing");
    if (btnRS) btnRS.innerHTML = "📖";
    var btnAG = document.getElementById("btnAudioGuide");
    if (btnAG && !audioSpeaking) btnAG.innerHTML = "🔊";
    var btnVQ = document.getElementById("btnVoiceQuickSearch");
    if (btnVQ) btnVQ.innerHTML = "🎤";
    var btnTP = document.getElementById("btnThemePalette");
    if (btnTP) {
      var chosen = PORTAL_THEMES[currentThemeIndex];
      btnTP.innerHTML = "🎨";
      btnTP.title = isEn ? chosen.labelEn : chosen.labelTa;
    }

    var els = document.querySelectorAll("a, button, span.btn-text, .nav-btn");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest("#intlAccessibilityToolbar")) continue;
      if (el.children.length === 0) {
        var txt = (el.textContent || "").trim();
        COMMON_TA_EN_PAIRS.forEach(function(pair) {
          if (isEn && txt === pair[0]) {
            el.setAttribute("data-orig-ta", txt);
            el.textContent = pair[1];
          } else if (!isEn && el.getAttribute("data-orig-ta")) {
            el.textContent = el.getAttribute("data-orig-ta");
          }
        });
      }
    }
    try { localStorage.setItem("svgnext_lang_en", isEn ? "1" : "0"); } catch(e) {}
  };

  function restorePrefs() {
    try {
      var fs = parseInt(localStorage.getItem("svgnext_font_step") || "0", 10);
      if (fs) window.adjustPortalFontSize(fs);
      if (localStorage.getItem("svgnext_hc") === "1") window.toggleHighContrastMode();
      if (localStorage.getItem("svgnext_rs") === "1") window.toggleReadableSpacing();
      var ti = parseInt(localStorage.getItem("svgnext_theme_idx") || "0", 10);
      if (ti > 0) applyThemeByIndex(ti);
    } catch(e) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", restorePrefs);
  } else {
    restorePrefs();
  }
})();

/* 4. Sidebar Navigation Toggle */

if (typeof window.toggleSidebarMenu !== 'function') {
window.toggleSidebarMenu = function toggleSidebarMenu() {
  var sidebar = document.getElementById('desktopLeftSidebar');
  var backdrop = document.getElementById('sidebarBackdrop');
  if (sidebar) sidebar.classList.toggle('sidebar-open');
  if (backdrop) backdrop.classList.toggle('active');
}

function toggleAccordion(id) {
  var header = document.getElementById('acc-hdr-' + id);
  var content = document.getElementById('acc-cnt-' + id);
  if (header && content) {
    var isOpen = content.classList.contains('open');
    if (isOpen) {
      content.classList.remove('open');
      header.classList.remove('open');
    } else {
      content.classList.add('open');
      header.classList.add('open');
    }
  }
}

function toggleSubAccordion(id) {
  var header = document.getElementById('sub-hdr-' + id);
  var content = document.getElementById('sub-cnt-' + id);
  if (header && content) {
    var isOpen = content.classList.contains('open');
    if (isOpen) {
      content.classList.remove('open');
      header.classList.remove('open');
    } else {
      content.classList.add('open');
      header.classList.add('open');
    }
  }
}

document.addEventListener('DOMContentLoaded', function() {
  var rawPath = window.location.pathname;
  var currentPage = rawPath.substring(rawPath.lastIndexOf('/') + 1) || 'index.html';
  
  // Highlight active main button
  var mainBtns = document.querySelectorAll('.desktop-left-sidebar .sidebar-main-btn');
  mainBtns.forEach(function(btn) {
    var href = btn.getAttribute('href');
    if (href && href.split('#')[0] === currentPage) {
      btn.classList.add('active-page');
    }
  });

  // Highlight active sub-link and auto-expand parent accordion & nested sub-accordion
  var subLinks = document.querySelectorAll('.desktop-left-sidebar .sidebar-link');
  subLinks.forEach(function(l) {
    var href = l.getAttribute('href');
    if (href) {
      var baseHref = href.split('#')[0];
      if (baseHref === currentPage) {
        l.classList.add('active-page');
        
        // Open nested sub-accordion if inside one
        var parentNested = l.closest('.sidebar-nested-content');
        if (parentNested) {
          parentNested.classList.add('open');
          var subId = parentNested.id.replace('sub-cnt-', '');
          var subHdr = document.getElementById('sub-hdr-' + subId);
          if (subHdr) subHdr.classList.add('open');
        }

        // Open main accordion if inside one
        var parentContent = l.closest('.sidebar-accordion-content');
        if (parentContent) {
          parentContent.classList.add('open');
          var accId = parentContent.id.replace('acc-cnt-', '');
          var header = document.getElementById('acc-hdr-' + accId);
          if (header) header.classList.add('open');
        }
      }
    }
    l.addEventListener('click', function() {
      if (window.innerWidth <= 1024) toggleSidebarMenu();
    });
  });
});
}

/* 5. Creator Typewriter Animation & Back-To-Top */

if (!window.__ceosvgCreatorInit) { window.__ceosvgCreatorInit = true;
// Standardized Creator Typewriter Animation (Guaranteed Execution & Colors)
(function() {
  let hasTyped = false;
  const creatorSegments = [
    { text: "இணையதள வடிவமைப்பு: ", tag: "span", class: "creator-label" },
    { text: "கூ. பூவலிங்கம்", tag: "span", class: "creator-name-ta" },
    { text: ", பள்ளித் துணை ஆய்வாளர்  |  ", tag: "span", class: "creator-role" },
    { text: "K. Poovalingam", tag: "span", class: "creator-name-en" },
    { text: ", Deputy Inspector of Schools", tag: "span", class: "creator-role" }
  ];

  function runCreatorTypewriter() {
    if (hasTyped || window.__ceosvgCreatorTypedDone) return;
    window.__ceosvgCreatorTypedDone = true;
    const container = document.getElementById('creatorTypewriterTarget');
    const cursor = document.getElementById('creatorCursor');
    const phonePill = document.getElementById('footerPhonePill');
    if (!container) return;

    hasTyped = true;
    container.innerHTML = '';
    if (cursor) cursor.style.display = 'inline-block';
    if (phonePill) phonePill.style.display = 'none';

    let segIdx = 0;
    let charIdx = 0;
    let currentElem = null;

    function step() {
      if (segIdx >= creatorSegments.length) {
        if (cursor) {
          cursor.style.animation = 'none';
          cursor.style.opacity = '0';
          setTimeout(() => { if (cursor) cursor.remove(); }, 300);
        }
        if (phonePill) {
          phonePill.style.display = 'inline-flex';
          phonePill.style.opacity = '1';
        }
        return;
      }

      const seg = creatorSegments[segIdx];
      if (charIdx === 0) {
        currentElem = document.createElement(seg.tag);
        currentElem.className = seg.class;
        container.appendChild(currentElem);
      }

      currentElem.textContent += seg.text.charAt(charIdx);
      charIdx++;

      if (charIdx >= seg.text.length) {
        segIdx++;
        charIdx = 0;
      }

      setTimeout(step, 25);
    }

    step();
  }

  function initCreatorObserver() {
    const cardElem = document.querySelector('.creator-card');
    if (!cardElem) {
      setTimeout(runCreatorTypewriter, 500);
      return;
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            runCreatorTypewriter();
            observer.disconnect();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(cardElem);
      // Fallback timer: guarantees execution even if scroll event is missed
      setTimeout(runCreatorTypewriter, 3500);
    } else {
      setTimeout(runCreatorTypewriter, 500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCreatorObserver);
  } else {
    initCreatorObserver();
  }
})();


  // Floating Back to Top Button Controller
  (function() {
    function setupBackToTop() {
      const btt = document.getElementById('floatingBackToTop');
      if (!btt) return;
      function checkScroll() {
        const scrollPos = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
        if (scrollPos > 120) {
          btt.classList.add('visible');
        } else {
          btt.classList.remove('visible');
        }
      }
      window.addEventListener('scroll', checkScroll, { passive: true });
      checkScroll();
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupBackToTop);
    } else {
      setupBackToTop();
    }
  })();
}

/* 6. Floating Back-To-Top Button */

(function() {
  function initFloatingBtt() {
    var btt = document.getElementById('floatingBackToTop');
    if (!btt) return;
    function checkScroll() {
      var sy = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (sy > 100) {
        btt.classList.add('visible');
      } else {
        btt.classList.remove('visible');
      }
    }
    window.addEventListener('scroll', checkScroll, { passive: true });
    btt.addEventListener('click', function(e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    checkScroll();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFloatingBtt);
  } else {
    initFloatingBtt();
  }
})();
