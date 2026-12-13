// === Part 1: Core Navigation, Search, Audio, Glossary & Bookmarks ===
(function () {
      var activeSpeechState = null;
      var currentAudioCard = null;

      // Elements
      const toggleEngBtn = document.getElementById('toggleEngBtn');
      const engStatusText = document.getElementById('engStatusText');
      const printBtn = document.getElementById('printBtn');
      const searchInput = document.getElementById('searchInput');
      const searchCountBadge = document.getElementById('searchCountBadge');
      const searchPrevBtn = document.getElementById('searchPrevBtn');
      const searchNextBtn = document.getElementById('searchNextBtn');
      const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
      const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
      const sidebarBackdrop = document.getElementById('sidebarBackdrop');
      const toggleAllSubsectionsBtn = document.getElementById('toggleAllSubsectionsBtn');
      const chAccBtns = document.querySelectorAll('.ch-acc-btn');
      const chSubMenus = document.querySelectorAll('.ch-sub-menu');
      const navTabs = document.querySelectorAll('.nav-tab');
      const sections = document.querySelectorAll('.page-section');
      const contentsBanner = document.getElementById('contents-banner');
      const chBanners = {};
      for (let i = 1; i <= 19; i++) {
        chBanners['ch' + i] = document.getElementById('ch' + i + '-banner');
      }
      const unitFilterBtns = document.querySelectorAll('.unit-filter-btn');
      const tocUnitCards = document.querySelectorAll('.toc-unit-card');
      const jumpBtns = document.querySelectorAll('.jump-btn');
      const backToTopBtn = document.getElementById('backToTopBtn');

      let showEnglish = true;
      let allSubExpanded = false;
      let currentTarget = 'sec-contents';

      // -------------------------------------------------------------------
      // 1. Header Offset & Mobile Sidebar Controls
      // -------------------------------------------------------------------
      const topAppHeader = document.getElementById('topAppHeader');
      function syncHeaderOffset() {
        if (!topAppHeader) return;
        const h = topAppHeader.offsetHeight;
        document.documentElement.style.setProperty('--header-h', h + 'px');
      }
      syncHeaderOffset();
      window.addEventListener('resize', syncHeaderOffset);
      if (window.ResizeObserver && topAppHeader) {
        new ResizeObserver(syncHeaderOffset).observe(topAppHeader);
      }

      function openSidebar() {
        if (window.innerWidth < 1024) {
          document.body.classList.add('sidebar-open');
          if (sidebarBackdrop) sidebarBackdrop.classList.remove('hidden');
        } else {
          document.body.classList.remove('sidebar-collapsed');
        }
      }

      function closeSidebar() {
        if (window.innerWidth < 1024) {
          document.body.classList.remove('sidebar-open');
          if (sidebarBackdrop) sidebarBackdrop.classList.add('hidden');
        } else {
          document.body.classList.add('sidebar-collapsed');
        }
      }

      function toggleSidebar() {
        if (window.innerWidth < 1024) {
          const isOpen = document.body.classList.toggle('sidebar-open');
          if (sidebarBackdrop) sidebarBackdrop.classList.toggle('hidden', !isOpen);
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
      }

      if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          toggleSidebar();
        });
      }

      if (sidebarCloseBtn) {
        sidebarCloseBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          closeSidebar();
        });
      }

      if (sidebarBackdrop) {
        sidebarBackdrop.addEventListener('click', function () {
          closeSidebar();
        });
      }

      // -------------------------------------------------------------------
      // 2. Dark Mode & Root Font Scale
      // -------------------------------------------------------------------
      const darkModeBtn = document.getElementById('darkModeBtn');
      const darkModeIcon = document.getElementById('darkModeIcon');
      const fontScales = ['90', '100', '110', '120', '130'];
      let currentScaleIdx = 1;

      try {
        if (localStorage.getItem('ncert11_dark') === '1') {
          document.documentElement.classList.add('dark');
          if (darkModeIcon) darkModeIcon.textContent = '☀️ பகல்';
        }
        const savedScale = localStorage.getItem('ncert11_font_scale');
        if (savedScale && fontScales.indexOf(savedScale) !== -1) {
          currentScaleIdx = fontScales.indexOf(savedScale);
          document.documentElement.setAttribute('data-font-scale', savedScale);
          const resetBtn = document.getElementById('fontResetBtn');
          if (resetBtn) resetBtn.textContent = savedScale + '%';
        }
      } catch (e) {}

      if (darkModeBtn) {
        darkModeBtn.addEventListener('click', function () {
          const isDark = document.documentElement.classList.toggle('dark');
          if (darkModeIcon) darkModeIcon.textContent = isDark ? '☀️ பகல்' : '🌙 இரவு';
          try { localStorage.setItem('ncert11_dark', isDark ? '1' : '0'); } catch (e) {}
        });
      }

      function applyFontScale(idx) {
        currentScaleIdx = Math.max(0, Math.min(fontScales.length - 1, idx));
        const val = fontScales[currentScaleIdx];
        document.documentElement.setAttribute('data-font-scale', val);
        const resetBtn = document.getElementById('fontResetBtn');
        if (resetBtn) resetBtn.textContent = val + '%';
        try { localStorage.setItem('ncert11_font_scale', val); } catch (e) {}
      }

      const fontDecBtn = document.getElementById('fontDecBtn');
      const fontResetBtn = document.getElementById('fontResetBtn');
      const fontIncBtn = document.getElementById('fontIncBtn');
      if (fontDecBtn) fontDecBtn.addEventListener('click', function () { applyFontScale(currentScaleIdx - 1); });
      if (fontResetBtn) fontResetBtn.addEventListener('click', function () { applyFontScale(1); });
      if (fontIncBtn) fontIncBtn.addEventListener('click', function () { applyFontScale(currentScaleIdx + 1); });

      if (toggleEngBtn) {
        toggleEngBtn.addEventListener('click', function () {
          showEnglish = !showEnglish;
          document.body.classList.toggle('hide-english', !showEnglish);
          if (engStatusText) engStatusText.textContent = showEnglish ? 'காட்டு' : 'மறை';
        });
      }

      if (printBtn) {
        printBtn.addEventListener('click', function () {
          window.print();
        });
      }

      // -------------------------------------------------------------------
      // 3. Navigation System (Pages, Sections, Chapters, Prev/Next)
      // -------------------------------------------------------------------
      const chapterFirstSection = {
        "contents-all": "sec-contents",
        "ch1-all": "sec-ch1-unit1-mayr",
        "ch2-all": "sec-ch2-intro",
        "ch3-all": "sec-ch3-intro",
        "ch4-all": "sec-ch4-intro",
        "ch5-all": "sec-ch5-unit2-esau",
        "ch6-all": "sec-ch6-tissue-sys",
        "ch7-all": "sec-ch7-intro",
        "ch8-all": "sec-ch8-unit3-gnr",
        "ch9-all": "sec-ch9-chem-comp",
        "ch10-all": "sec-ch10-cycle",
        "ch11-all": "sec-ch11-unit4-calvin",
        "ch12-all": "sec-ch12-glycolysis",
        "ch13-all": "sec-ch13-growth-phases",
        "ch14-all": "sec-ch14-unit5-resp",
        "ch15-all": "sec-ch15-blood",
        "ch16-all": "sec-ch16-nephron",
        "ch17-all": "sec-ch17-muscle",
        "ch18-all": "sec-ch18-intro",
        "ch19-all": "sec-ch19-hypo-pit"
      };

      function styleNavTab(t, isActive) {
        if (t.classList.contains('ch-num-btn')) {
          t.classList.toggle('active-ch-num', isActive);
          return;
        }
        if (t.closest('#quickChapterGridBar')) {
          return;
        }
        const isSub = t.closest('.ch-sub-menu') !== null;
        const isTopFull = t.getAttribute('data-target') === 'contents-all';
        if (isSub) {
          t.className = isActive
            ? 'nav-tab w-full text-left px-2.5 py-1.5 rounded-md bg-amber-400 text-emerald-950 font-bold text-[11px] shadow-sm transition'
            : 'nav-tab w-full text-left px-2.5 py-1.5 rounded-md text-emerald-100 hover:bg-emerald-800 text-[11px] transition';
        } else if (isTopFull) {
          t.className = isActive
            ? 'nav-tab w-full text-left px-3 py-2 rounded-lg bg-amber-400 text-emerald-950 font-bold shadow-sm flex items-center justify-between gap-2 transition'
            : 'nav-tab w-full text-left px-3 py-2 rounded-lg text-emerald-100 hover:bg-emerald-800/80 font-medium flex items-center justify-between gap-2 transition';
        } else {
          t.className = isActive
            ? 'nav-tab w-full text-left px-2.5 py-2 rounded-lg bg-amber-400 text-emerald-950 font-bold flex items-center justify-between gap-1.5 transition'
            : 'nav-tab w-full text-left px-2.5 py-2 rounded-lg text-emerald-100 hover:bg-emerald-800/80 font-medium flex items-center justify-between gap-1.5 transition';
        }
      }

      function activateNavTarget(rawTarget, shouldScrollTop, toggleSubIfSame) {
        if (activeSpeechState && typeof stopCardAudio === 'function') {
          stopCardAudio(false);
        }
        let targetSecId = rawTarget;
        if (!targetSecId || targetSecId === 'all' || targetSecId === 'contents-all') {
          targetSecId = 'sec-contents';
        } else if (chapterFirstSection[targetSecId]) {
          targetSecId = chapterFirstSection[targetSecId];
        }
        const legacySecMap = {
          "sec-unit6": "sec-ch1-unit6",
          "sec-flower-stamen": "sec-ch1-flower-stamen",
          "sec-pistil-pollination": "sec-ch1-pistil-pollination",
          "sec-fert-embryo-seed": "sec-ch1-fert-embryo-seed",
          "sec-apomixis-summary-ex": "sec-ch1-summary-ex",
          "sec-male": "sec-ch2-male",
          "sec-female": "sec-ch2-female",
          "sec-gameto-menstrual": "sec-ch2-gameto-menstrual",
          "sec-fert-pregnancy": "sec-ch2-fert-pregnancy",
          "sec-summary-ex": "sec-ch2-summary-ex"
        };
        if (legacySecMap[targetSecId]) targetSecId = legacySecMap[targetSecId];


        const activeSecEl = document.getElementById(targetSecId) || document.getElementById('sec-contents');
        const activeSecId = activeSecEl ? activeSecEl.id : 'sec-contents';
        const activeCh = activeSecEl ? activeSecEl.getAttribute('data-chapter') : 'contents';
        const activeMainTarget = (activeCh === 'contents') ? 'contents-all' : (activeCh + '-all');

        const wasSameMain = (currentTarget === activeSecId && rawTarget && rawTarget.endsWith('-all'));
        currentTarget = activeSecId;

        // Highlight active tabs & buttons
        navTabs.forEach(function (t) {
          const dt = t.getAttribute('data-target');
          const chNum = t.getAttribute('data-ch-num');
          const isMatch = (dt === activeSecId) || (dt === activeMainTarget) || (chNum && chNum === activeCh);
          styleNavTab(t, isMatch);
        });

        // Populate active chapter sub-pills in quick header bar
        const subPillsBar = document.getElementById('activeChapterSubPills');
        if (subPillsBar) {
          if (activeCh === 'contents') {
            subPillsBar.classList.add('hidden');
            subPillsBar.innerHTML = '';
          } else {
            const sideSub = document.getElementById(activeCh + '-sub');
            if (sideSub) {
              subPillsBar.innerHTML = '';
              sideSub.querySelectorAll('.nav-tab').forEach(function (sb) {
                const sdt = sb.getAttribute('data-target');
                const pill = document.createElement('button');
                pill.type = 'button';
                const isSubActive = (sdt === activeSecId);
                pill.className = isSubActive
                  ? 'px-2.5 py-1 rounded-lg text-xs font-extrabold bg-teal-700 text-white shadow-sm transition'
                  : 'px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-teal-50 border border-slate-300 dark:border-slate-600 transition';
                pill.textContent = sb.textContent.trim();
                pill.addEventListener('click', function () {
                  activateNavTarget(sdt, true, false);
                });
                subPillsBar.appendChild(pill);
              });
              subPillsBar.classList.remove('hidden');
            }
          }
        }

        // Sidebar sub-menu visibility
        if (activeCh === 'contents') {
          chSubMenus.forEach(function (m) { m.classList.add('hidden'); });
        } else {
          const subMenu = document.getElementById(activeCh + '-sub');
          chSubMenus.forEach(function (m) {
            if (m !== subMenu) m.classList.add('hidden');
          });
          if (subMenu) {
            if (toggleSubIfSame && wasSameMain) {
              subMenu.classList.toggle('hidden');
            } else {
              subMenu.classList.remove('hidden');
            }
          }
        }

        // Show ONLY the active section
        sections.forEach(function (sec) {
          sec.style.display = (sec.id === activeSecId) ? 'block' : 'none';
        });

        // Show active banner
        if (contentsBanner) contentsBanner.style.display = (activeCh === 'contents') ? 'flex' : 'none';
        Object.keys(chBanners).forEach(function (k) {
          if (chBanners[k]) {
            chBanners[k].style.display = (activeCh === k) ? 'flex' : 'none';
          }
        });

        // Keep active sidebar item in view
        const activeSubBtn = document.querySelector('.nav-tab[data-target="' + activeSecId + '"]');
        if (activeSubBtn) {
          activeSubBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        // Update mobile bottom bar state
        const allSecList = Array.from(sections);
        const curSecIdx = allSecList.findIndex(function (s) { return s.id === activeSecId; });
        const mobPageNumEl = document.getElementById('mobCurrentPageNum');
        if (mobPageNumEl && curSecIdx !== -1) {
          const chLabel = (activeCh === 'contents') ? 'பொருளடக்கம்' : ('அத் ' + activeCh.replace('ch', ''));
          mobPageNumEl.textContent = chLabel + ' • ' + (curSecIdx + 1) + ' / ' + allSecList.length;
        }

        const mobPrevBtn = document.getElementById('mobPrevPageBtn');
        const mobNextBtn = document.getElementById('mobNextPageBtn');
        if (mobPrevBtn) {
          mobPrevBtn.disabled = (curSecIdx <= 0);
          mobPrevBtn.style.opacity = (curSecIdx <= 0) ? '0.45' : '1';
          mobPrevBtn.onclick = function () {
            if (curSecIdx > 0) activateNavTarget(allSecList[curSecIdx - 1].id, true, false);
          };
        }
        if (mobNextBtn) {
          mobNextBtn.disabled = (curSecIdx === -1 || curSecIdx >= allSecList.length - 1);
          mobNextBtn.style.opacity = (curSecIdx === -1 || curSecIdx >= allSecList.length - 1) ? '0.45' : '1';
          mobNextBtn.onclick = function () {
            if (curSecIdx !== -1 && curSecIdx < allSecList.length - 1) activateNavTarget(allSecList[curSecIdx + 1].id, true, false);
          };
        }

        if (shouldScrollTop !== false) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        // On mobile, close sidebar unless user tapped main chapter header to view sub-menu
        if (window.innerWidth < 1024 && !window.__keepSidebarOpenOnce) {
          closeSidebar();
        }
        window.__keepSidebarOpenOnce = false;

        try {
          const label = activeSubBtn ? activeSubBtn.textContent.trim() : activeSecId;
          localStorage.setItem('ncert11_last_pos', JSON.stringify({
            target: activeSecId,
            secId: activeSecId,
            scrollY: 0,
            label: label
          }));
        } catch (e) {}
      }

      // Initialize view with sec-contents
      window.__ncertActivateNavTarget = activateNavTarget;
      activateNavTarget('sec-contents', false, false);

      // Event Listeners for Nav Tabs
      navTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          const tTarget = tab.getAttribute('data-target') || '';
          const isSidebarMainChapterHeader = Boolean(
            window.innerWidth < 1024 &&
            tab.closest('#chapterSidebar') &&
            !tab.classList.contains('ch-num-btn') &&
            tTarget.endsWith('-all') &&
            tTarget !== 'contents-all'
          );
          window.__keepSidebarOpenOnce = isSidebarMainChapterHeader;
          activateNavTarget(tTarget, !isSidebarMainChapterHeader, true);
        });
      });

      // Jump buttons in sec-contents (Table of Contents)
      jumpBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const targetSecId = btn.getAttribute('data-jump-section');
          if (targetSecId) {
            activateNavTarget(targetSecId, true, false);
          }
        });
      });

      // Delegated Navigation Fallback (Guarantees every link/button always works)
      document.addEventListener('click', function (e) {
        // A. Jump buttons (Table of Contents cards)
        const jBtn = e.target.closest('.jump-btn, [data-jump-section]');
        if (jBtn) {
          const sec = jBtn.getAttribute('data-jump-section');
          if (sec) {
            e.preventDefault();
            activateNavTarget(sec, true, false);
            return;
          }
        }

        // B. Page step buttons (Prev / Next page)
        const pBtn = e.target.closest('.page-step-btn, [data-page-step]');
        if (pBtn) {
          const step = pBtn.getAttribute('data-page-step');
          if (step) {
            e.preventDefault();
            activateNavTarget(step, true, false);
            return;
          }
        }

        // C. Nav tabs (Chapter numbers, sidebar items)
        const nTab = e.target.closest('.nav-tab, [data-target]');
        if (nTab && !nTab.closest('.card-actions-wrapper') && !nTab.classList.contains('bookmark-toggle-btn') && !nTab.classList.contains('card-audio-btn')) {
          const tgt = nTab.getAttribute('data-target');
          if (tgt) {
            e.preventDefault();
            const isSidebarMainChapterHeader = Boolean(
              window.innerWidth < 1024 &&
              nTab.closest('#chapterSidebar') &&
              !nTab.classList.contains('ch-num-btn') &&
              tgt.endsWith('-all') &&
              tgt !== 'contents-all'
            );
            window.__keepSidebarOpenOnce = isSidebarMainChapterHeader;
            activateNavTarget(tgt, !isSidebarMainChapterHeader, true);
            return;
          }
        }
      });

      // Page Step buttons (Prev / Next page)
      document.querySelectorAll('.page-step-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const stepTarget = btn.getAttribute('data-page-step');
          if (stepTarget) activateNavTarget(stepTarget, true, false);
        });
      });

      // Mobile Bottom Bar Indicator Button opens Sidebar
      const mobMenuIndBtn = document.getElementById('mobMenuIndicatorBtn');
      if (mobMenuIndBtn) {
        mobMenuIndBtn.addEventListener('click', function () {
          toggleSidebar();
        });
      }

      // Unit Filter buttons
      unitFilterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const filter = btn.getAttribute('data-unit-filter');
          unitFilterBtns.forEach(function (b) {
            if (b.getAttribute('data-unit-filter') === filter) {
              b.className = 'unit-filter-btn px-3 py-1 rounded-lg text-xs font-bold bg-emerald-800 text-white shadow-sm transition';
            } else {
              b.className = 'unit-filter-btn px-3 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-emerald-900 dark:text-emerald-200 border border-emerald-300 hover:bg-emerald-100 transition';
            }
          });
          tocUnitCards.forEach(function (card) {
            card.style.display = (filter === 'all' || card.getAttribute('data-unit') === filter) ? 'block' : 'none';
          });
        });
      });

      // Chapter Accordion Toggle in Left Sidebar
      chAccBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          const subId = btn.getAttribute('data-ch-toggle');
          const subEl = document.getElementById(subId);
          if (subEl) {
            const isHidden = subEl.classList.toggle('hidden');
            btn.textContent = isHidden ? '▾' : '▴';
          }
        });
      });

      if (toggleAllSubsectionsBtn) {
        toggleAllSubsectionsBtn.addEventListener('click', function () {
          allSubExpanded = !allSubExpanded;
          chSubMenus.forEach(function (menu) {
            menu.classList.toggle('hidden', !allSubExpanded);
          });
          chAccBtns.forEach(function (btn) {
            btn.textContent = allSubExpanded ? '▴' : '▾';
          });
          toggleAllSubsectionsBtn.textContent = allSubExpanded ? 'உட்பிரிவுகள்: சுருக்கு' : 'உட்பிரிவுகள்: விரி';
        });
      }

      // Back to Top Button
      window.addEventListener('scroll', function () {
        if (backToTopBtn) {
          if (window.scrollY > 400) {
            backToTopBtn.classList.remove('hidden');
            backToTopBtn.classList.add('flex');
          } else {
            backToTopBtn.classList.add('hidden');
            backToTopBtn.classList.remove('flex');
          }
        }
      });

      if (backToTopBtn) {
        backToTopBtn.addEventListener('click', function () {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }

      // -------------------------------------------------------------------
      // 4. Feature 1: Direct Cloud Audio Reader (நேரடி ஆடியோ & பைலிங்குவல் வாசிப்பு - Hosted & Local)
      // -------------------------------------------------------------------
      // Note: activeSpeechState and currentAudioCard are declared at the top of the scope
      const btnAudioReader = document.getElementById('btnAudioReader');
      const btnAudioSpeed = document.getElementById('btnAudioSpeed');
      const audioSpeedLabel = document.getElementById('audioSpeedLabel');
      const selectionAudioPill = document.getElementById('selectionAudioPill');
      const btnPlaySelection = document.getElementById('btnPlaySelection');
      const btnCloseSelectionPill = document.getElementById('btnCloseSelectionPill');
      const selectionAudioIcon = document.getElementById('selectionAudioIcon');
      const selectionAudioText = document.getElementById('selectionAudioText');

      const audioSpeeds = [1.0, 1.25, 1.5, 0.9];
      let speechRate = 1.0; // Default 1.0x speed
      let directAudioPlayer = document.getElementById('directCloudAudioEl');
      let currentSelectionText = '';
      let isSelectionPlaying = false;

      if (directAudioPlayer) {
        directAudioPlayer.setAttribute('referrerpolicy', 'no-referrer');
        try { directAudioPlayer.referrerPolicy = 'no-referrer'; } catch (e) {}
      }

      try {
        const savedRate = localStorage.getItem('ncert11_audio_speed');
        if (savedRate && !isNaN(parseFloat(savedRate))) {
          speechRate = parseFloat(savedRate);
        }
      } catch (e) {}

      function getDirectAudioUrls(text) {
        const clean = encodeURIComponent(text.trim());
        return [
          'https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=tw-ob&q=' + clean,
          'https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=ta&client=gtx&q=' + clean,
          'https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=gtx&q=' + clean,
          'https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=dict-chrome-ex&q=' + clean
        ];
      }

      function syncSpeedUI() {
        if (audioSpeedLabel) {
          audioSpeedLabel.textContent = speechRate.toFixed(speechRate === 1.0 ? 1 : 2).replace('.00', '.0') + 'x';
        }
        if (directAudioPlayer) {
          try { directAudioPlayer.playbackRate = speechRate; } catch (e) {}
        }
      }

      if (btnAudioSpeed) {
        syncSpeedUI();
        btnAudioSpeed.addEventListener('click', function () {
          let idx = audioSpeeds.indexOf(speechRate);
          idx = (idx + 1) % audioSpeeds.length;
          speechRate = audioSpeeds[idx];
          syncSpeedUI();
          try { localStorage.setItem('ncert11_audio_speed', speechRate.toString()); } catch (e) {}
        });
      }

      function stopCardAudio(resetUIOnly) {
        if (directAudioPlayer) {
          try {
            directAudioPlayer.pause();
            directAudioPlayer.onended = null;
            directAudioPlayer.onerror = null;
            directAudioPlayer.removeAttribute('src');
          } catch (e) {}
        }
        if (!resetUIOnly && 'speechSynthesis' in window) {
          try { window.speechSynthesis.cancel(); } catch (e) {}
        }
        if (activeSpeechState && activeSpeechState.card && activeSpeechState.btn) {
          activeSpeechState.card.classList.remove('speaking-card', 'speaking-card-paused');
          activeSpeechState.btn.classList.remove('is-playing', 'is-paused');
          activeSpeechState.btn.className = 'card-audio-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 dark:bg-slate-800 text-emerald-950 dark:text-amber-300 border border-emerald-600/40 hover:bg-emerald-50 dark:hover:bg-slate-700 transition no-print shrink-0 flex items-center gap-1.5 cursor-pointer shadow-sm';
          activeSpeechState.btn.innerHTML = '<span class="audio-state-icon">🔊</span><span class="audio-state-text">வாசி</span>';
          activeSpeechState.btn.title = 'இப்பாடப்பகுதியை வாசிக்க (Read Lesson Aloud)';
        }
        if (isSelectionPlaying) {
          isSelectionPlaying = false;
          if (selectionAudioIcon) selectionAudioIcon.textContent = '🔊';
          if (selectionAudioText) selectionAudioText.textContent = 'தேர்வு செய்ததை வாசி';
        }
        activeSpeechState = null;
        currentAudioCard = null;

        // Sync top nav bar reader button
        const _arIcon = document.getElementById('audioReaderIcon');
        const _arLabel = document.getElementById('audioReaderLabel');
        const _arBtn = document.getElementById('btnAudioReader');
        if (_arIcon) _arIcon.textContent = '🔊';
        if (_arLabel) _arLabel.textContent = 'குரல் வாசிப்பு';
        if (_arBtn) {
          _arBtn.classList.remove('bg-amber-400', 'text-emerald-950', 'bg-emerald-600', 'text-white');
          _arBtn.classList.add('bg-emerald-800', 'text-amber-200');
        }
      }

      function extractCardSpeechText(card) {
        if (!card) return '';
        const clone = card.cloneNode(true);
        clone.querySelectorAll('.no-print, script, style, svg, img, button, .bookmark-toggle-btn, .card-audio-btn').forEach(function (el) {
          el.remove();
        });

        // Bilingual mode: retain both Tamil and English words, clean special symbols
        let text = (clone.innerText || clone.textContent || '')
          .replace(/\[\s*Image\s*[^\]]*\]/gi, '')
          .replace(/https?:\/\/\S+/g, '')
          .replace(/படம்\s*\d+[\.\d]*[a-z]*/gi, '')
          .replace(/&/g, ' மற்றும் ')
          .replace(/[•★⭐📌\<\>\|]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return text;
      }

      function splitTextIntoSpeechChunks(text, maxLen) {
        if (!text) return [];
        const limit = maxLen || 105;
        // Split by sentence terminators not between digits
        const rawParts = text.split(/(?<!\d)[.?!;\n।]+(?!\d)/);
        const chunks = [];
        let cur = '';
        for (let i = 0; i < rawParts.length; i++) {
          const part = rawParts[i].trim();
          if (!part) continue;
          if ((cur + ' ' + part).length <= limit) {
            cur = (cur ? (cur + ' ' + part) : part).trim();
          } else {
            if (cur) chunks.push(cur);
            if (part.length > limit) {
              const words = part.split(' ');
              let subCur = '';
              for (let j = 0; j < words.length; j++) {
                const w = words[j].trim();
                if (!w) continue;
                if ((subCur + ' ' + w).length <= limit) {
                  subCur = (subCur ? (subCur + ' ' + w) : w).trim();
                } else {
                  if (subCur) chunks.push(subCur);
                  subCur = w;
                }
              }
              cur = subCur;
            } else {
              cur = part;
            }
          }
        }
        if (cur.trim()) chunks.push(cur.trim());
        return chunks.filter(function (c) { return c.length > 0; });
      }

      function ensureDirectAudioElement() {
        if (!directAudioPlayer) {
          directAudioPlayer = document.getElementById('directCloudAudioEl');
        }
        if (!directAudioPlayer) {
          directAudioPlayer = document.createElement('audio');
          directAudioPlayer.id = 'directCloudAudioEl';
          directAudioPlayer.style.display = 'none';
          document.body.appendChild(directAudioPlayer);
        }
        directAudioPlayer.setAttribute('referrerpolicy', 'no-referrer');
        try { directAudioPlayer.referrerPolicy = 'no-referrer'; } catch (e) {}
        return directAudioPlayer;
      }

      function playNextDirectAudioChunk(endpointIdx) {
        if (!activeSpeechState || activeSpeechState.paused) return;
        if (activeSpeechState.index >= activeSpeechState.chunks.length) {
          stopCardAudio(true);
          return;
        }

        if (navigator.onLine === false && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(activeSpeechState.chunks[activeSpeechState.index]);
          u.lang = 'ta-IN';
          u.rate = speechRate;
          u.onend = function () {
            if (!activeSpeechState || activeSpeechState.paused) return;
            activeSpeechState.index++;
            playNextDirectAudioChunk(0);
          };
          u.onerror = function () { stopCardAudio(false); };
          window.speechSynthesis.speak(u);
          return;
        } else if (navigator.onLine === false) {
          stopCardAudio(false);
          window.__showBioToast('⚠️ இணைய இணைப்பு இல்லை. நேரடி குரல் வாசிப்பிற்கு இணைய இணைப்பு அவசியம்.');
          return;
        }

        const chunkText = activeSpeechState.chunks[activeSpeechState.index];
        const urls = getDirectAudioUrls(chunkText);
        const tryIdx = endpointIdx || 0;

        if (tryIdx >= urls.length) {
          // If all cloud endpoints failed for this chunk, advance to next chunk if possible
          activeSpeechState.index++;
          if (activeSpeechState.index < activeSpeechState.chunks.length) {
            playNextDirectAudioChunk(0);
          } else {
            stopCardAudio(true);
          }
          return;
        }

        const player = ensureDirectAudioElement();
        player.onended = null;
        player.onerror = null;
        player.src = urls[tryIdx];
        try { player.playbackRate = speechRate; } catch (e) {}

        player.onended = function () {
          if (!activeSpeechState || activeSpeechState.paused) return;
          activeSpeechState.index++;
          playNextDirectAudioChunk(0);
        };

        player.onerror = function () {
          if (!activeSpeechState || activeSpeechState.paused) return;
          if (navigator.onLine === false) {
            stopCardAudio(false);
            window.__showBioToast('⚠️ இணைய இணைப்பு துண்டிக்கப்பட்டது. குரல் வாசிப்பு நிறுத்தப்பட்டது.');
            return;
          }
          // Try next endpoint mirror automatically
          playNextDirectAudioChunk(tryIdx + 1);
        };

        // Pre-buffer next chunk using a referrer-less audio object
        if (tryIdx === 0 && activeSpeechState.index + 1 < activeSpeechState.chunks.length) {
          try {
            const nextUrls = getDirectAudioUrls(activeSpeechState.chunks[activeSpeechState.index + 1]);
            const prefetch = document.createElement('audio');
            prefetch.setAttribute('referrerpolicy', 'no-referrer');
            try { prefetch.referrerPolicy = 'no-referrer'; } catch (e) {}
            prefetch.preload = 'auto';
            prefetch.src = nextUrls[0];
          } catch (err) {}
        }

        const playPromise = player.play();
        if (playPromise !== undefined) {
          playPromise.catch(function (err) {
            if (!activeSpeechState || activeSpeechState.paused) return;
            if (navigator.onLine === false) {
              stopCardAudio(false);
              window.__showBioToast('⚠️ இணைய இணைப்பு இல்லை. நேரடி குரல் வாசிப்பிற்கு இணைய இணைப்பு அவசியம்.');
              return;
            }
            // Retry with next mirror
            if (tryIdx + 1 < urls.length) {
              playNextDirectAudioChunk(tryIdx + 1);
            } else {
              stopCardAudio(false);
            }
          });
        }
      }

      function toggleCardAudio(card, btn) {
        // 1. If currently active card
        if (activeSpeechState && activeSpeechState.card === card) {
          if (activeSpeechState.paused) {
            // Resume
            activeSpeechState.paused = false;
            card.classList.remove('speaking-card-paused');
            card.classList.add('speaking-card');
            btn.classList.remove('is-paused');
            btn.classList.add('is-playing');
            btn.className = 'card-audio-btn is-playing px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-600 text-white border border-emerald-700 shadow-md transition no-print shrink-0 flex items-center gap-1.5 cursor-pointer ring-2 ring-emerald-400';
            btn.innerHTML = '<span class="audio-state-icon animate-pulse">⏸️</span><span class="audio-state-text">இடைநிறுத்து</span>';
            btn.title = 'ஒலிப்பினை இடைநிறுத்த (Pause Reading)';

            const _ic = document.getElementById('audioReaderIcon'); if (_ic) _ic.textContent = '⏸️';
            const _lb = document.getElementById('audioReaderLabel'); if (_lb) _lb.textContent = 'இடைநிறுத்து';

            if (directAudioPlayer && directAudioPlayer.src) {
              try { directAudioPlayer.playbackRate = speechRate; } catch (e) {}
              directAudioPlayer.play().catch(function () { playNextDirectAudioChunk(0); });
            } else {
              playNextDirectAudioChunk(0);
            }
          } else {
            // Pause
            activeSpeechState.paused = true;
            if (directAudioPlayer) {
              try { directAudioPlayer.pause(); } catch (e) {}
            }
            card.classList.remove('speaking-card');
            card.classList.add('speaking-card-paused');
            btn.classList.remove('is-playing');
            btn.classList.add('is-paused');
            btn.className = 'card-audio-btn is-paused px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-400 text-emerald-950 border border-amber-600 shadow-sm transition no-print shrink-0 flex items-center gap-1.5 cursor-pointer';
            btn.innerHTML = '<span class="audio-state-icon">▶️</span><span class="audio-state-text">தொடர்க</span>';
            btn.title = 'வாசிப்பைத் தொடர (Resume Reading)';

            const _ic = document.getElementById('audioReaderIcon'); if (_ic) _ic.textContent = '▶️';
            const _lb = document.getElementById('audioReaderLabel'); if (_lb) _lb.textContent = 'தொடர்க';
          }
          return;
        }

        // 2. New card or fresh start
        stopCardAudio(false);

        if (navigator.onLine === false) {
          window.__showBioToast('⚠️ இணைய இணைப்பு இல்லை. நேரடி ஆடியோ குரல் வாசிப்பிற்கு இணைய இணைப்பு அவசியம்.');
          return;
        }

        const cardText = extractCardSpeechText(card);
        if (!cardText) {
          window.__showBioToast('இப்பாடப்பகுதியில் வாசிப்பதற்கான உரை கண்டறியப்படவில்லை.');
          return;
        }

        const chunks = splitTextIntoSpeechChunks(cardText, 105);
        if (chunks.length === 0) return;

        activeSpeechState = {
          card: card,
          btn: btn,
          chunks: chunks,
          index: 0,
          paused: false
        };
        currentAudioCard = card;

        card.classList.add('speaking-card');
        btn.classList.add('is-playing');
        btn.className = 'card-audio-btn is-playing px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-600 text-white border border-emerald-700 shadow-md transition no-print shrink-0 flex items-center gap-1.5 cursor-pointer ring-2 ring-emerald-400';
        btn.innerHTML = '<span class="audio-state-icon animate-pulse">⏸️</span><span class="audio-state-text">இடைநிறுத்து</span>';
        btn.title = 'ஒலிப்பினை இடைநிறுத்த (Pause Reading)';

        const _ic = document.getElementById('audioReaderIcon'); if (_ic) _ic.textContent = '⏹️';
        const _lb = document.getElementById('audioReaderLabel'); if (_lb) _lb.textContent = 'நிறுத்து';
        if (btnAudioReader) {
          btnAudioReader.classList.remove('bg-emerald-800', 'text-amber-200');
          btnAudioReader.classList.add('bg-amber-400', 'text-emerald-950');
        }

        playNextDirectAudioChunk(0);
      }

      if (btnAudioReader) {
        btnAudioReader.addEventListener('click', function () {
          if (activeSpeechState) {
            stopCardAudio(false);
          } else {
            const activeSec = document.getElementById(currentTarget) || document.querySelector('.page-section[style*="display: block"]');
            if (!activeSec) return;
            const firstCard = activeSec.classList.contains('page-card')
              ? activeSec
              : (activeSec.querySelector('.page-card:not([data-no-bookmark="1"])') || activeSec.querySelector('.page-card'));
            if (firstCard) {
              const audioBtn = firstCard.querySelector('.card-audio-btn');
              if (audioBtn) {
                firstCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                toggleCardAudio(firstCard, audioBtn);
              }
            }
          }
        });
      }

      // -------------------------------------------------------------------
      // Text Selection Reader (தேர்வு செய்த உரையை மட்டும் வாசிக்கும் வசதி)
      // -------------------------------------------------------------------
      function hideSelectionPill() {
        if (selectionAudioPill) selectionAudioPill.classList.add('hidden');
        if (isSelectionPlaying) {
          stopCardAudio(false);
          isSelectionPlaying = false;
          if (selectionAudioIcon) selectionAudioIcon.textContent = '🔊';
          if (selectionAudioText) selectionAudioText.textContent = 'தேர்வு செய்ததை வாசி';
        }
      }

      if (btnCloseSelectionPill) {
        btnCloseSelectionPill.addEventListener('click', function (e) {
          e.stopPropagation();
          hideSelectionPill();
        });
      }

      function checkTextSelection() {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) {
          if (!isSelectionPlaying && selectionAudioPill) {
            selectionAudioPill.classList.add('hidden');
          }
          return;
        }

        const txt = sel.toString().trim();
        if (txt.length < 3) {
          if (!isSelectionPlaying && selectionAudioPill) {
            selectionAudioPill.classList.add('hidden');
          }
          return;
        }

        currentSelectionText = txt;

        try {
          const range = sel.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) return;

          if (selectionAudioPill) {
            selectionAudioPill.classList.remove('hidden');
            selectionAudioPill.style.display = 'flex';
            const pillWidth = 220;
            let left = rect.left + (rect.width / 2) - (pillWidth / 2);
            left = Math.max(10, Math.min(window.innerWidth - pillWidth - 10, left));
            let top = rect.top - 48;
            if (top < 10) top = rect.bottom + 10;
            selectionAudioPill.style.left = left + 'px';
            selectionAudioPill.style.top = top + 'px';
          }
        } catch (e) {}
      }

      document.addEventListener('mouseup', function () {
        setTimeout(checkTextSelection, 100);
      });
      document.addEventListener('touchend', function () {
        setTimeout(checkTextSelection, 150);
      });

      if (btnPlaySelection) {
        btnPlaySelection.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!currentSelectionText) return;

          if (isSelectionPlaying) {
            if (activeSpeechState && activeSpeechState.paused) {
              // Resume
              activeSpeechState.paused = false;
              if (directAudioPlayer) {
                try { directAudioPlayer.playbackRate = speechRate; } catch (err) {}
                directAudioPlayer.play().catch(function () { playNextDirectAudioChunk(0); });
              }
              if (selectionAudioIcon) selectionAudioIcon.textContent = '⏸️';
              if (selectionAudioText) selectionAudioText.textContent = 'இடைநிறுத்து';
            } else {
              // Pause
              if (activeSpeechState) activeSpeechState.paused = true;
              if (directAudioPlayer) {
                try { directAudioPlayer.pause(); } catch (err) {}
              }
              if (selectionAudioIcon) selectionAudioIcon.textContent = '▶️';
              if (selectionAudioText) selectionAudioText.textContent = 'தொடர்க';
            }
            return;
          }

          // Start playing selection
          stopCardAudio(false);

          if (navigator.onLine === false) {
            window.__showBioToast('⚠️ இணைய இணைப்பு இல்லை. நேரடி ஆடியோ குரல் வாசிப்பிற்கு இணைய இணைப்பு அவசியம்.');
            return;
          }

          const cleaned = currentSelectionText
            .replace(/\[\s*Image\s*[^\]]*\]/gi, '')
            .replace(/https?:\/\/\S+/g, '')
            .replace(/&/g, ' மற்றும் ')
            .replace(/[•★⭐📌\<\>\|]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

          const chunks = splitTextIntoSpeechChunks(cleaned, 105);
          if (chunks.length === 0) return;

          isSelectionPlaying = true;
          if (selectionAudioIcon) selectionAudioIcon.textContent = '⏸️';
          if (selectionAudioText) selectionAudioText.textContent = 'இடைநிறுத்து';

          activeSpeechState = {
            card: null,
            btn: null,
            chunks: chunks,
            index: 0,
            paused: false,
            isSelection: true
          };

          playNextDirectAudioChunk(0);
        });
      }

      // -------------------------------------------------------------------
      // 5. Feature 2: Quick Revision Flashcards Modal (திருப்புதல் அட்டைகள்)
      // -------------------------------------------------------------------
      const btnOpenFlashcards = document.getElementById('btnOpenFlashcards');
      const closeFlashcardsBtn = document.getElementById('closeFlashcardsBtn');
      const flashcardsModal = document.getElementById('flashcardsModal');
      const fcFilterBtns = document.querySelectorAll('.fc-filter-btn');
      const flashcardItems = document.querySelectorAll('.flashcard-item');

      if (btnOpenFlashcards && flashcardsModal) {
        btnOpenFlashcards.addEventListener('click', function () {
          flashcardsModal.classList.remove('hidden');
        });
      }

      if (closeFlashcardsBtn && flashcardsModal) {
        closeFlashcardsBtn.addEventListener('click', function () {
          flashcardsModal.classList.add('hidden');
        });
      }

      if (flashcardsModal) {
        flashcardsModal.addEventListener('click', function (e) {
          if (e.target === flashcardsModal) flashcardsModal.classList.add('hidden');
        });
      }

      fcFilterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const filter = btn.getAttribute('data-fc-ch') || 'all';
          fcFilterBtns.forEach(function (b) {
            if (b === btn) {
              b.className = 'fc-filter-btn px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-800 text-white shadow-sm shrink-0';
            } else {
              b.className = 'fc-filter-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 shrink-0';
            }
          });
          flashcardItems.forEach(function (item) {
            const ch = item.getAttribute('data-fc-chapter');
            item.style.display = (filter === 'all' || ch === filter) ? 'flex' : 'none';
          });
        });
      });

      document.querySelectorAll('.fc-goto-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const target = btn.getAttribute('data-jump-section');
          if (target) {
            if (flashcardsModal) flashcardsModal.classList.add('hidden');
            activateNavTarget(target, true, false);
          }
        });
      });

      // -------------------------------------------------------------------
      // 6. Feature 3: Diagram Labels Study Mode (பட பாகங்கள்: காட்டு / மறை)
      // -------------------------------------------------------------------
      let diagramLabelsHidden = false;
      const btnToggleDiagramLabels = document.getElementById('btnToggleDiagramLabels');
      const diagLabelsStatusText = document.getElementById('diagLabelsStatusText');

      if (btnToggleDiagramLabels) {
        btnToggleDiagramLabels.addEventListener('click', function () {
          diagramLabelsHidden = !diagramLabelsHidden;
          document.body.classList.toggle('hide-diagram-labels', diagramLabelsHidden);
          if (diagLabelsStatusText) {
            diagLabelsStatusText.textContent = diagramLabelsHidden ? 'மறை (சுயபரிசோதனை)' : 'காட்டு';
          }
        });
      }

      // -------------------------------------------------------------------
      // 7. Feature 4: Bookmarks & Print Saved Bookmarks Notes
      // -------------------------------------------------------------------
      const openBookmarksBtn = document.getElementById('openBookmarksBtn');
      const closeBookmarksBtn = document.getElementById('closeBookmarksBtn');
      const printBookmarksBtn = document.getElementById('printBookmarksBtn');
      const bookmarksModal = document.getElementById('bookmarksModal');
      const bookmarksListContainer = document.getElementById('bookmarksListContainer');
      const bookmarkCountBadge = document.getElementById('bookmarkCountBadge');
      let savedBookmarks = {};

      try {
        const rawBm = localStorage.getItem('ncert11_bookmarks');
        if (rawBm) savedBookmarks = JSON.parse(rawBm) || {};
      } catch (e) {}

      function updateBookmarkBadge() {
        const count = Object.keys(savedBookmarks).length;
        if (bookmarkCountBadge) bookmarkCountBadge.textContent = count;
      }

      document.querySelectorAll('.page-card').forEach(function (card, idx) {
        if (card.getAttribute('data-no-bookmark') === '1') return;
        const cardId = card.id || ('page-card-' + idx);
        card.id = cardId;
        const headingEl = card.querySelector('h2, h3');
        const titleText = headingEl ? headingEl.textContent.trim().replace(/\s+/g, ' ') : ('பாடப்பகுதி #' + (idx + 1));
        const parentSec = card.closest('.page-section');
        const chCode = parentSec ? (parentSec.getAttribute('data-chapter') || '').toUpperCase() : 'BIO';

        // 1. Integrated Voice Audio Button
        const audioBtn = document.createElement('button');
        audioBtn.type = 'button';
        audioBtn.className = 'card-audio-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 dark:bg-slate-800 text-emerald-950 dark:text-amber-300 border border-emerald-600/40 hover:bg-emerald-50 dark:hover:bg-slate-700 transition no-print shrink-0 flex items-center gap-1.5 cursor-pointer shadow-sm';
        audioBtn.innerHTML = '<span class="audio-state-icon">🔊</span><span class="audio-state-text">வாசி</span>';
        audioBtn.title = 'இப்பாடப்பகுதியை வாசிக்க (Read Lesson Aloud)';

        audioBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          toggleCardAudio(card, audioBtn);
        });

        // 2. Bookmark Toggle Button
        const bmBtn = document.createElement('button');
        bmBtn.type = 'button';
        bmBtn.className = 'bookmark-toggle-btn px-2.5 py-1 rounded-lg text-xs font-bold border transition no-print shrink-0';

        function syncBmBtn() {
          const isSaved = Boolean(savedBookmarks[cardId]);
          card.classList.toggle('bookmarked-card', isSaved);
          bmBtn.textContent = isSaved ? '⭐ குறிக்கப்பட்டது' : '☆ குறி (Bookmark)';
          bmBtn.className = isSaved
            ? 'bookmark-toggle-btn px-2.5 py-1 rounded-lg text-xs font-extrabold bg-amber-400 text-emerald-950 border border-amber-600 shadow-sm transition no-print shrink-0'
            : 'bookmark-toggle-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 dark:bg-slate-800 text-emerald-950 dark:text-amber-300 border border-emerald-600/40 hover:bg-amber-100 transition no-print shrink-0';
        }
        syncBmBtn();

        bmBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (savedBookmarks[cardId]) {
            delete savedBookmarks[cardId];
          } else {
            savedBookmarks[cardId] = {
              id: cardId,
              title: titleText.slice(0, 120),
              ch: chCode,
              secId: parentSec ? parentSec.id : 'sec-contents'
            };
          }
          try { localStorage.setItem('ncert11_bookmarks', JSON.stringify(savedBookmarks)); } catch (e) {}
          syncBmBtn();
          updateBookmarkBadge();
        });

        // Action Buttons Wrapper
        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'card-actions-wrapper flex items-center gap-1.5 no-print shrink-0';
        actionsWrap.appendChild(audioBtn);
        actionsWrap.appendChild(bmBtn);

        const firstBar = card.firstElementChild;
        if (firstBar) {
          firstBar.appendChild(actionsWrap);
        }
      });
      updateBookmarkBadge();

      function renderBookmarksList() {
        if (!bookmarksListContainer) return;
        const keys = Object.keys(savedBookmarks);
        if (keys.length === 0) {
          bookmarksListContainer.innerHTML = '<div class="p-8 text-center text-slate-500">இதுவரை எந்தப் பாடப்பகுதியும் குறிக்கப்படவில்லை. எந்தவொரு பாட அட்டையின் வலது மேல் மூலையில் உள்ள <strong>"☆ குறி (Bookmark)"</strong> பொத்தானை அழுத்தி முக்கியப் பகுதிகளைச் சேமிக்கலாம்.</div>';
          return;
        }
        bookmarksListContainer.innerHTML = '';
        keys.forEach(function (k) {
          const item = savedBookmarks[k];
          const row = document.createElement('div');
          row.className = 'p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3';
          row.innerHTML = '<div><span class="px-2 py-0.5 rounded bg-emerald-900 text-amber-300 text-[10px] font-extrabold uppercase">' + item.ch + '</span><p class="font-bold text-slate-800 dark:text-slate-100 mt-1">' + item.title + '</p></div>';
          const actDiv = document.createElement('div');
          actDiv.className = 'flex items-center gap-2 shrink-0';
          const goBtn = document.createElement('button');
          goBtn.type = 'button';
          goBtn.className = 'px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold';
          goBtn.textContent = 'செல்க →';
          goBtn.addEventListener('click', function () {
            bookmarksModal.classList.add('hidden');
            activateNavTarget(item.secId || 'sec-contents', false, false);
            const targetCard = document.getElementById(item.id);
            if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          actDiv.appendChild(goBtn);
          row.appendChild(actDiv);
          bookmarksListContainer.appendChild(row);
        });
      }

      if (openBookmarksBtn && bookmarksModal) {
        openBookmarksBtn.addEventListener('click', function () {
          renderBookmarksList();
          bookmarksModal.classList.remove('hidden');
        });
      }
      if (closeBookmarksBtn && bookmarksModal) {
        closeBookmarksBtn.addEventListener('click', function () {
          bookmarksModal.classList.add('hidden');
        });
      }
      if (bookmarksModal) {
        bookmarksModal.addEventListener('click', function (e) {
          if (e.target === bookmarksModal) bookmarksModal.classList.add('hidden');
        });
      }

      // Print Only Bookmarked Cards
      if (printBookmarksBtn) {
        printBookmarksBtn.addEventListener('click', function () {
          const keys = Object.keys(savedBookmarks);
          if (keys.length === 0) {
            window.__showBioToast('அச்சிடுவதற்கு முன் ஏதேனும் பாடப்பகுதியைக் குறியிடவும் (Bookmark at least one topic).');
            return;
          }
          const printArea = document.getElementById('bookmarksPrintArea');
          if (!printArea) return;
          printArea.innerHTML = '<div style="padding: 24px; font-family: sans-serif;"><h1 style="font-size: 1.5rem; color: #065f46; margin-bottom: 12px; border-bottom: 2px solid #059669; padding-bottom: 8px;">12-ஆம் வகுப்பு உயிரியல் — முக்கியப் பாடக் குறிப்புகள் (Saved Notes)</h1></div>';
          keys.forEach(function (k) {
            const card = document.getElementById(k);
            if (card) {
              const clone = card.cloneNode(true);
              clone.querySelectorAll('.no-print, button').forEach(function (el) { el.remove(); });
              printArea.appendChild(clone);
            }
          });

          document.body.classList.add('printing-bookmarks');
          window.print();
          document.body.classList.remove('printing-bookmarks');
        });
      }

      // -------------------------------------------------------------------
      // 8. Search System with Next / Prev Match Jump
      // -------------------------------------------------------------------
      let matchedTerms = [];
      let currentMatchIdx = -1;

      function focusSearchMatch(idx) {
        if (!matchedTerms.length) return;
        matchedTerms.forEach(function (el) { el.classList.remove('search-match-active'); });
        currentMatchIdx = (idx + matchedTerms.length) % matchedTerms.length;
        const activeEl = matchedTerms[currentMatchIdx];
        activeEl.classList.add('search-match-active');
        const parentSec = activeEl.closest('.page-section');
        if (parentSec && parentSec.style.display === 'none') {
          activateNavTarget(parentSec.id, false, false);
        }
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (searchCountBadge) {
          searchCountBadge.textContent = (currentMatchIdx + 1) + ' / ' + matchedTerms.length;
        }
      }

      if (searchInput) {
        searchInput.addEventListener('input', function () {
          const query = searchInput.value.trim().toLowerCase();
          const terms = document.querySelectorAll('.bilingual-term');
          matchedTerms = [];
          currentMatchIdx = -1;

          terms.forEach(function (el) {
            el.classList.remove('search-match-active');
            const text = el.textContent.toLowerCase();
            if (query && text.includes(query)) {
              el.style.outline = '2px solid #f59e0b';
              el.style.backgroundColor = '#fef3c7';
              matchedTerms.push(el);
            } else {
              el.style.outline = '';
              el.style.backgroundColor = '';
            }
          });

          if (query.length > 0) {
            searchCountBadge.classList.remove('hidden');
            if (matchedTerms.length > 0) {
              if (searchPrevBtn) searchPrevBtn.classList.remove('hidden');
              if (searchNextBtn) searchNextBtn.classList.remove('hidden');
              focusSearchMatch(0);
            } else {
              searchCountBadge.textContent = '0 / 0';
              if (searchPrevBtn) searchPrevBtn.classList.add('hidden');
              if (searchNextBtn) searchNextBtn.classList.add('hidden');
            }
          } else {
            searchCountBadge.classList.add('hidden');
            if (searchPrevBtn) searchPrevBtn.classList.add('hidden');
            if (searchNextBtn) searchNextBtn.classList.add('hidden');
          }
        });

        searchInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && matchedTerms.length > 0) {
            e.preventDefault();
            focusSearchMatch(e.shiftKey ? currentMatchIdx - 1 : currentMatchIdx + 1);
          }
        });
      }

      if (searchPrevBtn) {
        searchPrevBtn.addEventListener('click', function () {
          focusSearchMatch(currentMatchIdx - 1);
        });
      }
      if (searchNextBtn) {
        searchNextBtn.addEventListener('click', function () {
          focusSearchMatch(currentMatchIdx + 1);
        });
      }

      // -------------------------------------------------------------------
      // 9. Full-Screen Image Lightbox / Zoom Viewer
      // -------------------------------------------------------------------
      const lightboxModal = document.getElementById('imageLightboxModal');
      const lightboxImg = document.getElementById('lightboxImg');
      const lightboxCaption = document.getElementById('lightboxCaption');
      const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
      const lightboxZoomIn = document.getElementById('lightboxZoomIn');
      const lightboxZoomOut = document.getElementById('lightboxZoomOut');
      const lightboxZoomReset = document.getElementById('lightboxZoomReset');
      let imgZoom = 1;

      function setLightboxZoom(z) {
        imgZoom = Math.max(0.5, Math.min(3.0, z));
        if (lightboxImg) lightboxImg.style.transform = 'scale(' + imgZoom + ')';
        if (lightboxZoomReset) lightboxZoomReset.textContent = Math.round(imgZoom * 100) + '%';
      }

      document.querySelectorAll('.page-card img').forEach(function (img) {
        img.addEventListener('click', function () {
          if (!lightboxModal || !lightboxImg) return;
          lightboxImg.src = img.src;
          const fig = img.closest('figure') || img.parentElement;
          const cap = fig ? fig.querySelector('figcaption, p.font-bold') : null;
          lightboxCaption.textContent = cap ? cap.textContent.trim() : (img.alt || 'படப் பெரிதாக்கி (Diagram Viewer)');
          setLightboxZoom(1);
          lightboxModal.classList.remove('hidden');
        });
      });

      if (lightboxZoomIn) lightboxZoomIn.addEventListener('click', function () { setLightboxZoom(imgZoom + 0.25); });
      if (lightboxZoomOut) lightboxZoomOut.addEventListener('click', function () { setLightboxZoom(imgZoom - 0.25); });
      if (lightboxZoomReset) lightboxZoomReset.addEventListener('click', function () { setLightboxZoom(1); });
      if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', function () { lightboxModal.classList.add('hidden'); });
      if (lightboxModal) {
        lightboxModal.addEventListener('click', function (e) {
          if (e.target === lightboxModal || e.target.id === 'lightboxCanvas') {
            lightboxModal.classList.add('hidden');
          }
        });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          if (lightboxModal) lightboxModal.classList.add('hidden');
          const gm = document.getElementById('glossaryModal');
          if (gm) gm.classList.add('hidden');
          if (bookmarksModal) bookmarksModal.classList.add('hidden');
          if (flashcardsModal) flashcardsModal.classList.add('hidden');
        }
      });

      // -------------------------------------------------------------------
      // 10. Self-Test Mode: Expand / Collapse All & Per-Question Exercise Answers
      // -------------------------------------------------------------------
      const toggleAllAnswersBtn = document.getElementById('toggleAllAnswersBtn');
      const answersStatusText = document.getElementById('answersStatusText');
      let answersVisible = true;
      const answerBlocks = [];
      const perQuestionControllers = [];

      document.querySelectorAll('[id$="summary-ex"] .bg-slate-50, [id$="summary-ex"] ol > li').forEach(function (card) {
        if (card.classList.contains('mcq-card') || card.getAttribute('data-q-init') === '1') return;
        const children = Array.from(card.children);
        if (children.length >= 2) {
          const qHeader = children[0];
          const ansChildren = children.slice(1).filter(function (el) {
            return el.tagName === 'DIV' || el.tagName === 'TABLE' || el.tagName === 'P' || el.tagName === 'UL' || el.tagName === 'OL';
          });
          if (ansChildren.length === 0) return;
          card.setAttribute('data-q-init', '1');
          ansChildren.forEach(function (el) {
            el.classList.add('exercise-answer-item');
            answerBlocks.push(el);
          });
          const toggleQBtn = document.createElement('button');
          toggleQBtn.type = 'button';
          toggleQBtn.className = 'mt-1 ml-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/70 text-emerald-900 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-300 dark:hover:bg-emerald-800 border border-emerald-300 dark:border-emerald-700 transition no-print';
          function syncQBtnLabel() {
            const isHidden = ansChildren[0].classList.contains('exercise-answer-hidden');
            toggleQBtn.textContent = isHidden ? '👁️ விடையைக் காட்டு' : '👁️ விடையை மறை';
          }
          syncQBtnLabel();
          toggleQBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            const willHide = !ansChildren[0].classList.contains('exercise-answer-hidden');
            ansChildren.forEach(function (el) {
              el.classList.toggle('exercise-answer-hidden', willHide);
            });
            syncQBtnLabel();
          });
          perQuestionControllers.push(syncQBtnLabel);
          qHeader.appendChild(document.createTextNode(' '));
          qHeader.appendChild(toggleQBtn);
        }
      });

      if (toggleAllAnswersBtn) {
        toggleAllAnswersBtn.addEventListener('click', function () {
          answersVisible = !answersVisible;
          answerBlocks.forEach(function (el) {
            el.classList.toggle('exercise-answer-hidden', !answersVisible);
          });
          perQuestionControllers.forEach(function (fn) { fn(); });
          if (answersStatusText) {
            answersStatusText.textContent = answersVisible ? 'காட்டு' : 'மறை (சுயபரிசோதனை)';
          }
        });
      }

      // -------------------------------------------------------------------
      // 11. Interactive NEET MCQ Quiz
      // -------------------------------------------------------------------
      const quizScores = {};
      const quizAnswered = {};

      document.querySelectorAll('.mcq-opt-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const ch = btn.getAttribute('data-quiz');
          const q = btn.getAttribute('data-q');
          const opt = parseInt(btn.getAttribute('data-opt'), 10);
          const ans = parseInt(btn.getAttribute('data-ans'), 10);
          const key = ch + '-' + q;
          if (quizAnswered[key]) return;
          quizAnswered[key] = true;

          if (!quizScores[ch]) quizScores[ch] = 0;
          const siblingBtns = document.querySelectorAll('.mcq-opt-btn[data-quiz="' + ch + '"][data-q="' + q + '"]');
          siblingBtns.forEach(function (sb) {
            const sbOpt = parseInt(sb.getAttribute('data-opt'), 10);
            if (sbOpt === ans) {
              sb.className = 'mcq-opt-btn w-full text-left px-3.5 py-2.5 rounded-lg border-2 border-emerald-600 bg-emerald-100 dark:bg-emerald-900/70 text-emerald-950 dark:text-emerald-100 text-xs sm:text-sm font-bold flex items-center gap-2';
            } else if (sbOpt === opt && opt !== ans) {
              sb.className = 'mcq-opt-btn w-full text-left px-3.5 py-2.5 rounded-lg border-2 border-rose-600 bg-rose-100 dark:bg-rose-900/70 text-rose-950 dark:text-rose-100 text-xs sm:text-sm font-bold flex items-center gap-2';
            }
          });

          if (opt === ans) quizScores[ch]++;
          const scoreBadge = document.getElementById('quiz-score-' + ch);
          if (scoreBadge) {
            scoreBadge.textContent = 'மதிப்பெண்: ' + quizScores[ch] + ' / 5';
          }
          const expEl = document.getElementById('mcq-exp-' + ch + '-' + q);
          if (expEl) expEl.classList.remove('hidden');
        });
      });

      document.querySelectorAll('.reset-quiz-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const ch = btn.getAttribute('data-reset-quiz');
          quizScores[ch] = 0;
          const scoreBadge = document.getElementById('quiz-score-' + ch);
          if (scoreBadge) scoreBadge.textContent = 'மதிப்பெண்: 0 / 5';
          for (let q = 0; q < 5; q++) {
            delete quizAnswered[ch + '-' + q];
            const expEl = document.getElementById('mcq-exp-' + ch + '-' + q);
            if (expEl) expEl.classList.add('hidden');
          }
          document.querySelectorAll('.mcq-opt-btn[data-quiz="' + ch + '"]').forEach(function (sb) {
            sb.className = 'mcq-opt-btn w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-xs sm:text-sm font-medium transition flex items-center gap-2';
          });
        });
      });

      // -------------------------------------------------------------------
      // 12. Bilingual Glossary Modal
      // -------------------------------------------------------------------
      const openGlossaryBtn = document.getElementById('openGlossaryBtn');
      const closeGlossaryBtn = document.getElementById('closeGlossaryBtn');
      const glossaryModal = document.getElementById('glossaryModal');
      const glossarySearchInput = document.getElementById('glossarySearchInput');
      const glossaryListContainer = document.getElementById('glossaryListContainer');
      const glossaryCountText = document.getElementById('glossaryCountText');
      let glossaryItems = [];

      function buildGlossaryIndex() {
        if (glossaryItems.length > 0) return;
        const seen = new Set();
        document.querySelectorAll('.bilingual-term').forEach(function (el, i) {
          const fullText = el.textContent.trim().replace(/\s+/g, ' ');
          if (fullText.length < 4 || fullText.length > 130) return;
          const key = fullText.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          if (!el.id) el.id = 'gloss-term-' + i;
          const parentSec = el.closest('.page-section');
          const ch = parentSec ? (parentSec.getAttribute('data-chapter') || '').toUpperCase() : 'BIO';
          glossaryItems.push({
            text: fullText,
            ch: ch,
            elId: el.id
          });
        });
        glossaryItems.sort(function (a, b) { return a.text.localeCompare(b.text, 'ta'); });
      }

      function renderGlossary(filterQuery) {
        buildGlossaryIndex();
        const q = (filterQuery || '').trim().toLowerCase();
        const filtered = q
          ? glossaryItems.filter(function (it) { return it.text.toLowerCase().includes(q) || it.ch.toLowerCase().includes(q); })
          : glossaryItems;

        if (glossaryCountText) glossaryCountText.textContent = filtered.length + ' கலைச்சொற்கள்';
        if (!glossaryListContainer) return;
        glossaryListContainer.innerHTML = '';

        filtered.slice(0, 300).forEach(function (it) {
          const itemBtn = document.createElement('button');
          itemBtn.type = 'button';
          itemBtn.className = 'text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 transition';
          itemBtn.innerHTML = '<span class="font-semibold text-slate-800 dark:text-slate-100 leading-snug">' + it.text + '</span><span class="px-2 py-0.5 rounded bg-emerald-900 text-amber-300 text-[10px] font-extrabold shrink-0">' + it.ch + ' →</span>';
          itemBtn.addEventListener('click', function () {
            glossaryModal.classList.add('hidden');
            const targetEl = document.getElementById(it.elId);
            const tSec = targetEl ? targetEl.closest('.page-section') : null;
            if (tSec) activateNavTarget(tSec.id, false, false);
            if (targetEl) {
              targetEl.classList.add('search-match-active');
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setTimeout(function () { targetEl.classList.remove('search-match-active'); }, 3500);
            }
          });
          glossaryListContainer.appendChild(itemBtn);
        });
      }

      if (openGlossaryBtn && glossaryModal) {
        openGlossaryBtn.addEventListener('click', function () {
          renderGlossary(glossarySearchInput ? glossarySearchInput.value : '');
          glossaryModal.classList.remove('hidden');
        });
      }
      if (closeGlossaryBtn && glossaryModal) {
        closeGlossaryBtn.addEventListener('click', function () {
          glossaryModal.classList.add('hidden');
        });
      }
      if (glossarySearchInput) {
        glossarySearchInput.addEventListener('input', function () {
          renderGlossary(glossarySearchInput.value);
        });
      }
    })();

// === Part 2: Creator Card Typewriter & Portal Enhancements ===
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
    if (hasTyped) return;
    const container = document.getElementById("creatorTypewriterTarget");
    const cursor = document.getElementById("creatorCursor");
    const phonePill = document.getElementById("footerPhonePill");
    if (!container) return;

    hasTyped = true;
    container.innerHTML = "";
    if (cursor) cursor.style.display = "inline-block";
    if (phonePill) phonePill.style.display = "none";

    let segIdx = 0;
    let charIdx = 0;
    let currentElem = null;

    function step() {
      if (segIdx >= creatorSegments.length) {
        if (cursor) {
          cursor.style.animation = "none";
          cursor.style.opacity = "0";
          setTimeout(() => { if (cursor) cursor.remove(); }, 300);
        }
        if (phonePill) {
          phonePill.style.display = "inline-flex";
          phonePill.style.opacity = "1";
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
    const cardElem = document.querySelector(".creator-card");
    if (!cardElem) {
      setTimeout(runCreatorTypewriter, 500);
      return;
    }

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            runCreatorTypewriter();
            observer.disconnect();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(cardElem);
      setTimeout(runCreatorTypewriter, 3500);
    } else {
      setTimeout(runCreatorTypewriter, 500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCreatorObserver);
  } else {
    initCreatorObserver();
  }
})();

// === Part 3: Study Tools, Themes, Notes, NEET Arena & Pomodoro ===
(function () {
    // Utility Toast Notification (No alert/confirm/prompt)
    var toastTimer = null;
    function showBioToast(msg) {
      var toast = document.getElementById('bioAppToast');
      var txt = document.getElementById('bioAppToastText');
      if (!toast || !txt) return;
      txt.textContent = msg;
      toast.classList.remove('hidden');
      toast.classList.add('flex');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.add('hidden');
        toast.classList.remove('flex');
      }, 2800);
    }
    window.__showBioToast = showBioToast;

    // ---------------------------------------------------------------------
    // 1. WEB AUDIO SYNTHESIZER FOR REALISTIC BOOK PAGE-TURN & POMODORO CHIME
    // ---------------------------------------------------------------------
    var flipSoundEnabled = true;
    try {
      if (localStorage.getItem('ncert11_flip_sound') === '0') flipSoundEnabled = false;
    } catch (e) {}

    var sharedAudioCtx = null;
    function getAudioCtx() {
      if (!sharedAudioCtx) {
        var AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) sharedAudioCtx = new AudioContextClass();
      }
      if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(function () {});
      }
      return sharedAudioCtx;
    }

    function playPageFlipSound() {
      if (!flipSoundEnabled) return;
      try {
        var ctx = getAudioCtx();
        if (!ctx) return;
        var duration = 0.19;
        var bufferSize = Math.floor(ctx.sampleRate * duration);
        var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < bufferSize; i++) {
          var env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.22;
        }
        var noise = ctx.createBufferSource();
        noise.buffer = buffer;

        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + duration);
        filter.Q.value = 1.4;

        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.01, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
      } catch (e) {}
    }

    function playPomodoroChime() {
      try {
        var ctx = getAudioCtx();
        if (!ctx) return;
        var notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (freq, idx) {
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          var startT = ctx.currentTime + idx * 0.16;
          g.gain.setValueAtTime(0.001, startT);
          g.gain.linearRampToValueAtTime(0.18, startT + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, startT + 0.45);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(startT);
          osc.stop(startT + 0.46);
        });
      } catch (e) {}
    }

    // ---------------------------------------------------------------------
    // ---------------------------------------------------------------------
    // 2. PAGE NAVIGATION, NATIVE FULLSCREEN & FOCUS MODE
    // ---------------------------------------------------------------------
    var allSections = Array.from(document.querySelectorAll('.page-section'));
    var btnHeaderFullscreen = document.getElementById('btnHeaderFullscreen');
    var btnFocusMode = document.getElementById('btnFocusMode');
    var fbFirstPageBtn = document.getElementById('fbFirstPageBtn');
    var fbPrevPageBtn = document.getElementById('fbPrevPageBtn');
    var fbNextPageBtn = document.getElementById('fbNextPageBtn');
    var fbLastPageBtn = document.getElementById('fbLastPageBtn');
    var fbPageSlider = document.getElementById('fbPageSlider');
    var fbQuickJumpSelect = document.getElementById('fbQuickJumpSelect');
    var fbCurrentTitleBadge = document.getElementById('fbCurrentTitleBadge');
    var fbPageCounterBadge = document.getElementById('fbPageCounterBadge');
    var fbSoundToggleBtn = document.getElementById('fbSoundToggleBtn');
    var fbSoundStatus = document.getElementById('fbSoundStatus');
    var fbFullscreenBtn = document.getElementById('fbFullscreenBtn');

    function toggleNativeFullscreen() {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen();
        } else {
          document.exitFullscreen();
        }
      } catch (e) {}
    }
    if (btnHeaderFullscreen) btnHeaderFullscreen.addEventListener('click', toggleNativeFullscreen);
    if (fbFullscreenBtn) fbFullscreenBtn.addEventListener('click', toggleNativeFullscreen);
    if (btnFocusMode) {
      btnFocusMode.addEventListener('click', function () {
        document.body.classList.toggle('sidebar-collapsed');
        var isFocused = document.body.classList.contains('sidebar-collapsed');
        showBioToast(isFocused ? '🧘 கவன வாசிப்புப் பயன்முறை (Focus Mode: ON)' : '📚 முழு மெனு காட்டப்பட்டது');
      });
    }
    // Mobile tap-to-reveal support for Diagram Labels Self-Test Mode
    document.addEventListener('click', function (e) {
      if (document.body.classList.contains('hide-diagram-labels') && e.target && e.target.tagName === 'IMG') {
        e.target.classList.toggle('diag-revealed');
      }
    });
    // Normal Webpage Section Navigation & Quick Bar Sync
    if (fbSoundStatus) fbSoundStatus.textContent = flipSoundEnabled ? 'ON' : 'OFF';
    if (fbSoundToggleBtn) {
      fbSoundToggleBtn.addEventListener('click', function () {
        flipSoundEnabled = !flipSoundEnabled;
        if (fbSoundStatus) fbSoundStatus.textContent = flipSoundEnabled ? 'ON' : 'OFF';
        try { localStorage.setItem('ncert11_flip_sound', flipSoundEnabled ? '1' : '0'); } catch (e) {}
        if (flipSoundEnabled) playPageFlipSound();
      });
    }

    var sectionMetaList = allSections.map(function (sec, idx) {
      var ch = sec.getAttribute('data-chapter') || 'contents';
      var navBtn = document.querySelector('.nav-tab[data-target="' + sec.id + '"]');
      var h2 = sec.querySelector('h2, h3');
      var rawTitle = navBtn ? navBtn.textContent.trim() : (h2 ? h2.textContent.trim() : sec.id);
      rawTitle = rawTitle.replace(/\s+/g, ' ').slice(0, 75);
      var chPrefix = (ch === 'contents') ? 'பொருளடக்கம்' : ('அத் ' + ch.replace('ch', ''));
      return {
        idx: idx,
        id: sec.id,
        ch: ch,
        chPrefix: chPrefix,
        title: rawTitle
      };
    });

    if (fbPageSlider) fbPageSlider.max = String(allSections.length);
    if (fbQuickJumpSelect) {
      fbQuickJumpSelect.innerHTML = '';
      sectionMetaList.forEach(function (m) {
        var opt = document.createElement('option');
        opt.value = String(m.idx);
        opt.textContent = (m.idx + 1) + '. [' + m.chPrefix + '] ' + m.title;
        fbQuickJumpSelect.appendChild(opt);
      });
    }

    function getActiveSectionIndex() {
      for (var i = 0; i < allSections.length; i++) {
        if (allSections[i].style.display !== 'none') return i;
      }
      return 0;
    }

    function syncFlipbookControlBar() {
      var curIdx = getActiveSectionIndex();
      var meta = sectionMetaList[curIdx] || sectionMetaList[0];
      if (!meta) return;

      if (fbPageSlider) fbPageSlider.value = String(curIdx + 1);
      if (fbQuickJumpSelect) fbQuickJumpSelect.value = String(curIdx);
      if (fbCurrentTitleBadge) fbCurrentTitleBadge.textContent = '📖 ' + meta.chPrefix + ' • ' + meta.title;
      if (fbPageCounterBadge) fbPageCounterBadge.textContent = 'பக்கம் ' + (curIdx + 1) + ' / ' + allSections.length;

      if (fbPrevPageBtn) {
        fbPrevPageBtn.disabled = (curIdx <= 0);
        fbPrevPageBtn.style.opacity = (curIdx <= 0) ? '0.45' : '1';
      }
      if (fbFirstPageBtn) {
        fbFirstPageBtn.disabled = (curIdx <= 0);
        fbFirstPageBtn.style.opacity = (curIdx <= 0) ? '0.45' : '1';
      }
      if (fbNextPageBtn) {
        fbNextPageBtn.disabled = (curIdx >= allSections.length - 1);
        fbNextPageBtn.style.opacity = (curIdx >= allSections.length - 1) ? '0.45' : '1';
      }
      if (fbLastPageBtn) {
        fbLastPageBtn.disabled = (curIdx >= allSections.length - 1);
        fbLastPageBtn.style.opacity = (curIdx >= allSections.length - 1) ? '0.45' : '1';
      }

      syncPageDoneButtonState(meta.id);
    }

    function flipToPageIndex(targetIdx) {
      if (targetIdx < 0 || targetIdx >= allSections.length) return;
      var targetSec = allSections[targetIdx];
      if (!targetSec) return;
      if (typeof window.__ncertActivateNavTarget === 'function') {
        window.__ncertActivateNavTarget(targetSec.id, true, false);
      } else {
        var navBtn = document.querySelector('.nav-tab[data-target="' + targetSec.id + '"]');
        if (navBtn) navBtn.click();
      }
      syncFlipbookControlBar();
    }

    if (fbPrevPageBtn) {
      fbPrevPageBtn.addEventListener('click', function () {
        var cur = getActiveSectionIndex();
        if (cur > 0) flipToPageIndex(cur - 1);
      });
    }
    if (fbNextPageBtn) {
      fbNextPageBtn.addEventListener('click', function () {
        var cur = getActiveSectionIndex();
        if (cur < allSections.length - 1) flipToPageIndex(cur + 1);
      });
    }
    if (fbFirstPageBtn) {
      fbFirstPageBtn.addEventListener('click', function () { flipToPageIndex(0); });
    }
    if (fbLastPageBtn) {
      fbLastPageBtn.addEventListener('click', function () { flipToPageIndex(allSections.length - 1); });
    }
    if (fbPageSlider) {
      fbPageSlider.addEventListener('input', function () {
        var idx = parseInt(fbPageSlider.value, 10) - 1;
        flipToPageIndex(idx);
      });
    }
    if (fbQuickJumpSelect) {
      fbQuickJumpSelect.addEventListener('change', function () {
        var idx = parseInt(fbQuickJumpSelect.value, 10);
        flipToPageIndex(idx);
      });
    }

    // ---------------------------------------------------------------------
    // 3. PAPER READING THEMES (White / Warm Sepia / Soft Mint)
    // ---------------------------------------------------------------------
    var btnPaperTheme = document.getElementById('btnPaperTheme');
    var paperThemeLabel = document.getElementById('paperThemeLabel');
    var paperThemes = [
      { id: 'white', label: 'தாள்: வெண்மை', cls: '' },
      { id: 'sepia', label: 'தாள்: செப்பியா', cls: 'paper-sepia' },
      { id: 'mint', label: 'தாள்: பசுமை', cls: 'paper-mint' }
    ];
    var currentPaperIdx = 0;

    function applyPaperTheme(idx) {
      currentPaperIdx = idx % paperThemes.length;
      document.body.classList.remove('paper-sepia', 'paper-mint');
      var t = paperThemes[currentPaperIdx];
      if (t.cls) {
        document.documentElement.classList.remove('dark');
        document.body.classList.add(t.cls);
      }
      if (paperThemeLabel) paperThemeLabel.textContent = t.label;
      try { localStorage.setItem('ncert11_paper_theme', String(currentPaperIdx)); } catch (e) {}
    }

    try {
      var savedPaper = localStorage.getItem('ncert11_paper_theme');
      if (savedPaper !== null) {
        var pIdx = parseInt(savedPaper, 10);
        if (!isNaN(pIdx) && pIdx >= 0 && pIdx < paperThemes.length) {
          applyPaperTheme(pIdx);
        }
      }
    } catch (e) {}

    if (btnPaperTheme) {
      btnPaperTheme.addEventListener('click', function () {
        applyPaperTheme(currentPaperIdx + 1);
        showBioToast('🎨 ' + paperThemes[currentPaperIdx].label + ' தேர்ந்தெடுக்கப்பட்டது');
      });
    }

    // ---------------------------------------------------------------------
    // 4. PERSONAL STUDY NOTES & TEXT HIGHLIGHTER
    // ---------------------------------------------------------------------
    var btnOpenNotesModal = document.getElementById('btnOpenNotesModal');
    var closeNotesModalBtn = document.getElementById('closeNotesModalBtn');
    var studyNotesModal = document.getElementById('studyNotesModal');
    var noteChapterSelect = document.getElementById('noteChapterSelect');
    var noteTitleInput = document.getElementById('noteTitleInput');
    var noteBodyInput = document.getElementById('noteBodyInput');
    var btnSaveNoteItem = document.getElementById('btnSaveNoteItem');
    var noteFilterChapterSelect = document.getElementById('noteFilterChapterSelect');
    var savedNotesListContainer = document.getElementById('savedNotesListContainer');
    var notesCountBadge = document.getElementById('notesCountBadge');
    var btnExportNotesTxt = document.getElementById('btnExportNotesTxt');
    var btnPrintStudyNotes = document.getElementById('btnPrintStudyNotes');
    var btnHighlightSelection = document.getElementById('btnHighlightSelection');
    var btnSaveSelectionNote = document.getElementById('btnSaveSelectionNote');
    var btnClearHighlights = document.getElementById('btnClearHighlights');

    var studyNotesList = [];
    try {
      var rawNotes = localStorage.getItem('ncert11_study_notes');
      if (rawNotes) studyNotesList = JSON.parse(rawNotes) || [];
    } catch (e) {}

    function saveNotesToStorage() {
      try { localStorage.setItem('ncert11_study_notes', JSON.stringify(studyNotesList)); } catch (e) {}
      if (notesCountBadge) notesCountBadge.textContent = String(studyNotesList.length);
      var statNotesEl = document.getElementById('statSavedNotes');
      if (statNotesEl) statNotesEl.textContent = String(studyNotesList.length);
    }
    saveNotesToStorage();

    function renderStudyNotesList() {
      if (!savedNotesListContainer) return;
      var filterCh = noteFilterChapterSelect ? noteFilterChapterSelect.value : 'ALL';
      var filtered = studyNotesList.filter(function (n) {
        return filterCh === 'ALL' || n.ch === filterCh;
      });

      if (filtered.length === 0) {
        savedNotesListContainer.innerHTML = '<div class="p-8 text-center text-slate-500 dark:text-slate-400 font-semibold">📝 இதுவரை குறிப்புகள் எதுவும் சேமிக்கப்படவில்லை. மேலே உள்ள பெட்டியில் உங்கள் முக்கியக் குறிப்புகளை எழுதிச் சேமிக்கவும்!</div>';
        return;
      }

      savedNotesListContainer.innerHTML = '';
      filtered.forEach(function (note) {
        var row = document.createElement('div');
        row.className = 'p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 flex flex-col gap-2 shadow-sm';
        var header = document.createElement('div');
        header.className = 'flex flex-wrap items-center justify-between gap-2';

        var badgeWrap = document.createElement('div');
        badgeWrap.className = 'flex items-center gap-2';
        var chSpan = document.createElement('span');
        chSpan.className = 'px-2.5 py-0.5 rounded-full bg-emerald-900 text-amber-300 text-[11px] font-extrabold';
        chSpan.textContent = note.ch;
        var titleSpan = document.createElement('h4');
        titleSpan.className = 'font-extrabold text-slate-900 dark:text-white text-sm';
        titleSpan.textContent = note.title || 'பாடக் குறிப்பு';
        badgeWrap.appendChild(chSpan);
        badgeWrap.appendChild(titleSpan);

        var actWrap = document.createElement('div');
        actWrap.className = 'flex items-center gap-2';
        if (note.secId) {
          var jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'px-2.5 py-1 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:underline';
          jumpBtn.textContent = 'பாடத்திற்குச் செல்க →';
          jumpBtn.addEventListener('click', function () {
            studyNotesModal.classList.add('hidden');
            if (typeof window.__ncertActivateNavTarget === 'function') {
              window.__ncertActivateNavTarget(note.secId, true, false);
            }
          });
          actWrap.appendChild(jumpBtn);
        }

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'px-2.5 py-1 rounded bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-200';
        delBtn.textContent = '🗑 நீக்கு';
        delBtn.addEventListener('click', function () {
          studyNotesList = studyNotesList.filter(function (item) { return item.id !== note.id; });
          saveNotesToStorage();
          renderStudyNotesList();
        });
        actWrap.appendChild(delBtn);

        header.appendChild(badgeWrap);
        header.appendChild(actWrap);

        var bodyP = document.createElement('p');
        bodyP.className = 'text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed text-xs sm:text-sm pt-1 border-t border-slate-200/70 dark:border-slate-700';
        bodyP.textContent = note.body;

        row.appendChild(header);
        row.appendChild(bodyP);
        savedNotesListContainer.appendChild(row);
      });
    }

    if (btnSaveNoteItem) {
      btnSaveNoteItem.addEventListener('click', function () {
        var title = noteTitleInput ? noteTitleInput.value.trim() : '';
        var body = noteBodyInput ? noteBodyInput.value.trim() : '';
        var ch = noteChapterSelect ? noteChapterSelect.value : 'GENERAL';
        if (!body) {
          showBioToast('⚠️ குறிப்பு உரையை உள்ளிடவும்!');
          return;
        }
        var activeSec = allSections[getActiveSectionIndex()];
        studyNotesList.unshift({
          id: 'note-' + Date.now(),
          ch: ch,
          title: title || (ch + ' முக்கியக் குறிப்பு'),
          body: body,
          secId: activeSec ? activeSec.id : 'sec-contents',
          date: new Date().toLocaleDateString('ta-IN')
        });
        if (noteTitleInput) noteTitleInput.value = '';
        if (noteBodyInput) noteBodyInput.value = '';
        saveNotesToStorage();
        renderStudyNotesList();
        showBioToast('💾 உங்கள் பாடக் குறிப்பு சேமிக்கப்பட்டது!');
      });
    }

    if (noteFilterChapterSelect) {
      noteFilterChapterSelect.addEventListener('change', renderStudyNotesList);
    }

    if (btnOpenNotesModal && studyNotesModal) {
      btnOpenNotesModal.addEventListener('click', function () {
        renderStudyNotesList();
        studyNotesModal.classList.remove('hidden');
      });
    }
    if (closeNotesModalBtn && studyNotesModal) {
      closeNotesModalBtn.addEventListener('click', function () {
        studyNotesModal.classList.add('hidden');
      });
    }
    if (studyNotesModal) {
      studyNotesModal.addEventListener('click', function (e) {
        if (e.target === studyNotesModal) studyNotesModal.classList.add('hidden');
      });
    }

    // Add quick "📝 குறிப்பு" button to every .page-card header action bar
    document.querySelectorAll('.page-card').forEach(function (card) {
      var actionsWrap = card.querySelector('.card-actions-wrapper');
      if (!actionsWrap) return;
      var headingEl = card.querySelector('h2, h3');
      var cardTitle = headingEl ? headingEl.textContent.trim().replace(/\s+/g, ' ').slice(0, 80) : 'பாடக் குறிப்பு';
      var parentSec = card.closest('.page-section');
      var chCode = parentSec ? (parentSec.getAttribute('data-chapter') || 'GENERAL').toUpperCase() : 'GENERAL';
      if (chCode === 'CONTENTS') chCode = 'GENERAL';

      var noteBtn = document.createElement('button');
      noteBtn.type = 'button';
      noteBtn.className = 'px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 dark:bg-slate-800 text-emerald-950 dark:text-amber-300 border border-emerald-600/40 hover:bg-emerald-50 dark:hover:bg-slate-700 transition no-print shrink-0 flex items-center gap-1 cursor-pointer shadow-sm';
      noteBtn.innerHTML = '<span>📝</span><span class="hidden sm:inline">குறிப்பு</span>';
      noteBtn.title = 'இப்பாடப்பகுதிக்கான குறிப்பை எழுதுக (Add Study Note)';
      noteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (noteChapterSelect) noteChapterSelect.value = chCode;
        if (noteTitleInput) noteTitleInput.value = cardTitle;
        renderStudyNotesList();
        if (studyNotesModal) studyNotesModal.classList.remove('hidden');
        if (noteBodyInput) noteBodyInput.focus();
      });
      actionsWrap.appendChild(noteBtn);
    });

    // Export Notes as .txt file
    if (btnExportNotesTxt) {
      btnExportNotesTxt.addEventListener('click', function () {
        if (studyNotesList.length === 0) {
          showBioToast('⚠️ பதிவிறக்கக் குறிப்புகள் எதுவும் இல்லை!');
          return;
        }
        var lines = ['NCERT 11-ஆம் வகுப்பு உயிரியல் - எனது பாடக் குறிப்புகள் (Study Notes)', '====================================================================', ''];
        studyNotesList.forEach(function (n, idx) {
          lines.push((idx + 1) + '. [' + n.ch + '] ' + n.title);
          lines.push(n.body);
          lines.push('--------------------------------------------------------------------');
        });
        var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'NCERT_12_Biology_Study_Notes.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showBioToast('📥 குறிப்புகள் கோப்பாகப் பதிவிறக்கப்பட்டன!');
      });
    }

    // Print Notes
    if (btnPrintStudyNotes) {
      btnPrintStudyNotes.addEventListener('click', function () {
        if (studyNotesList.length === 0) {
          showBioToast('⚠️ அச்சிடக் குறிப்புகள் எதுவும் இல்லை!');
          return;
        }
        var printArea = document.getElementById('notesPrintArea');
        if (!printArea) return;
        printArea.innerHTML = '<div style="padding:24px;font-family:sans-serif;"><h1 style="font-size:20px;font-weight:bold;color:#064e3b;border-bottom:2px solid #064e3b;padding-bottom:8px;margin-bottom:16px;">NCERT 11-ஆம் வகுப்பு உயிரியல் — எனது பாடக் குறிப்புகள்</h1></div>';
        var wrap = printArea.firstElementChild;
        studyNotesList.forEach(function (n, i) {
          var d = document.createElement('div');
          d.style.cssText = 'margin-bottom:14px;padding:12px;border:1px solid #cbd5e1;border-radius:8px;';
          var h = document.createElement('h3');
          h.style.cssText = 'font-size:14px;font-weight:bold;margin:0 0 6px 0;color:#0f172a;';
          h.textContent = (i + 1) + '. [' + n.ch + '] ' + n.title;
          var p = document.createElement('p');
          p.style.cssText = 'font-size:13px;margin:0;white-space:pre-wrap;color:#334155;';
          p.textContent = n.body;
          d.appendChild(h);
          d.appendChild(p);
          wrap.appendChild(d);
        });
        printArea.classList.remove('hidden');
        document.body.classList.add('printing-notes');
        window.print();
        setTimeout(function () {
          document.body.classList.remove('printing-notes');
          printArea.classList.add('hidden');
        }, 500);
      });
    }

    // Text Selection Highlight & Save Selection to Notes
    if (btnHighlightSelection) {
      btnHighlightSelection.addEventListener('click', function (e) {
        e.stopPropagation();
        try {
          var sel = window.getSelection();
          if (!sel || sel.isCollapsed) return;
          var range = sel.getRangeAt(0);
          var mark = document.createElement('mark');
          mark.className = 'user-bio-highlight';
          mark.title = 'வண்ணக் குறியை நீக்க சொடுக்கவும் (Click to remove highlight)';
          mark.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var parent = mark.parentNode;
            while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
            parent.removeChild(mark);
          });
          range.surroundContents(mark);
          sel.removeAllRanges();
          var pill = document.getElementById('selectionAudioPill');
          if (pill) pill.classList.add('hidden');
          showBioToast('🖍️ தேர்வு செய்த வரிகள் வண்ணமிடப்பட்டன!');
        } catch (err) {
          showBioToast('💡 ஒரே பத்திக்குள் உள்ள வரிகளைத் தேர்வு செய்து வண்ணமிடவும்');
        }
      });
    }

    if (btnSaveSelectionNote) {
      btnSaveSelectionNote.addEventListener('click', function (e) {
        e.stopPropagation();
        var sel = window.getSelection();
        var text = sel ? sel.toString().trim() : '';
        if (!text) return;
        var activeSec = allSections[getActiveSectionIndex()];
        var chCode = activeSec ? (activeSec.getAttribute('data-chapter') || 'GENERAL').toUpperCase() : 'GENERAL';
        if (chCode === 'CONTENTS') chCode = 'GENERAL';
        studyNotesList.unshift({
          id: 'note-' + Date.now(),
          ch: chCode,
          title: text.slice(0, 55) + '...',
          body: text,
          secId: activeSec ? activeSec.id : 'sec-contents',
          date: new Date().toLocaleDateString('ta-IN')
        });
        saveNotesToStorage();
        var pill = document.getElementById('selectionAudioPill');
        if (pill) pill.classList.add('hidden');
        showBioToast('📝 தேர்வு செய்த உரை உங்கள் குறிப்புகளில் சேமிக்கப்பட்டது!');
      });
    }

    if (btnClearHighlights) {
      btnClearHighlights.addEventListener('click', function () {
        document.querySelectorAll('mark.user-bio-highlight').forEach(function (mark) {
          var parent = mark.parentNode;
          if (!parent) return;
          while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
          parent.removeChild(mark);
        });
        showBioToast('🖍️ அனைத்து வண்ணக் குறிகளும் நீக்கப்பட்டன');
      });
    }

    // ---------------------------------------------------------------------
    // 5. INTERACTIVE TIMED NEET MOCK TEST ARENA (Harvests all 65 DOM MCQs)
    // ---------------------------------------------------------------------
    var btnOpenNeetArena = document.getElementById('btnOpenNeetArena');
    var closeNeetArenaBtn = document.getElementById('closeNeetArenaBtn');
    var neetExamModal = document.getElementById('neetExamModal');
    var neetChapterSelect = document.getElementById('neetChapterSelect');
    var neetCountSelect = document.getElementById('neetCountSelect');
    var neetModeSelect = document.getElementById('neetModeSelect');
    var btnStartNeetExam = document.getElementById('btnStartNeetExam');
    var btnSubmitNeetExam = document.getElementById('btnSubmitNeetExam');
    var neetQNumberLabel = document.getElementById('neetQNumberLabel');
    var neetQChapterBadge = document.getElementById('neetQChapterBadge');
    var neetQText = document.getElementById('neetQText');
    var neetOptionsList = document.getElementById('neetOptionsList');
    var neetInstantExpBox = document.getElementById('neetInstantExpBox');
    var neetPrevQBtn = document.getElementById('neetPrevQBtn');
    var neetNextQBtn = document.getElementById('neetNextQBtn');
    var neetClearOptBtn = document.getElementById('neetClearOptBtn');
    var neetPaletteGrid = document.getElementById('neetPaletteGrid');
    var neetResultsSummaryBox = document.getElementById('neetResultsSummaryBox');
    var neetLiveTimerBadge = document.getElementById('neetLiveTimerBadge');
    var neetTimerText = document.getElementById('neetTimerText');
    var neetHistoryList = document.getElementById('neetHistoryList');
    var btnClearNeetHistory = document.getElementById('btnClearNeetHistory');

    var masterQuestionBank = [];
    function buildMasterQuestionBank() {
      if (masterQuestionBank.length > 0) return;
      document.querySelectorAll('[data-quiz-card]').forEach(function (card) {
        var key = card.getAttribute('data-quiz-card') || '';
        var parts = key.split('-');
        var ch = parts[0] || 'ch1';
        var qIdx = parts[1] || '0';
        var qPara = card.querySelector('p.font-bold');
        var qStr = qPara ? qPara.textContent.trim().replace(/^\d+\.\s*/, '') : '';
        var optBtns = card.querySelectorAll('.mcq-opt-btn');
        var options = [];
        var ansIdx = 0;
        optBtns.forEach(function (b, idx) {
          var spans = b.querySelectorAll('span');
          var optText = spans.length > 1 ? spans[1].textContent.trim() : b.textContent.trim();
          options.push(optText);
          var aAttr = parseInt(b.getAttribute('data-ans') || '0', 10);
          if (!isNaN(aAttr)) ansIdx = aAttr;
        });
        var expEl = document.getElementById('mcq-exp-' + ch + '-' + qIdx);
        var expText = expEl ? expEl.textContent.trim() : '';
        if (qStr && options.length >= 2) {
          masterQuestionBank.push({
            id: key,
            ch: ch,
            qText: qStr,
            options: options,
            ans: ansIdx,
            exp: expText
          });
        }
      });
    }

    var activeNeetQuestions = [];
    var userNeetAnswers = {};
    var currentNeetQIdx = 0;
    var neetExamSubmitted = false;
    var neetTimerInterval = null;
    var neetSecondsRemaining = 0;
    var neetScoreHistory = [];

    try {
      var rawHist = localStorage.getItem('ncert11_neet_history');
      if (rawHist) neetScoreHistory = JSON.parse(rawHist) || [];
    } catch (e) {}

    function updateBestNeetStat() {
      var el = document.getElementById('statBestNeet');
      if (!el) return;
      if (neetScoreHistory.length === 0) {
        el.textContent = '-';
        return;
      }
      var bestPct = Math.max.apply(null, neetScoreHistory.map(function (h) { return h.pct || 0; }));
      el.textContent = bestPct + '%';
    }
    updateBestNeetStat();

    function renderNeetHistory() {
      if (!neetHistoryList) return;
      if (neetScoreHistory.length === 0) {
        neetHistoryList.innerHTML = '<p class="text-slate-400">இதுவரை தேர்வு முடிவுகள் இல்லை.</p>';
        return;
      }
      neetHistoryList.innerHTML = '';
      neetScoreHistory.slice(0, 8).forEach(function (h) {
        var d = document.createElement('div');
        d.className = 'p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between';
        d.innerHTML = '<span class="font-bold text-slate-700 dark:text-slate-200">' + h.scope + '</span><span class="font-extrabold text-emerald-700 dark:text-emerald-400">' + h.score + ' / ' + h.max + ' (' + h.pct + '%)</span>';
        neetHistoryList.appendChild(d);
      });
    }

    function formatTimer(sec) {
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
    }

    function startNeetExamSession() {
      buildMasterQuestionBank();
      var chFilter = neetChapterSelect ? neetChapterSelect.value : 'all';
      var countReq = neetCountSelect ? parseInt(neetCountSelect.value, 10) : 10;

      var pool = masterQuestionBank.filter(function (q) {
        return chFilter === 'all' || q.ch === chFilter;
      });
      var shuffled = pool.slice().sort(function () { return Math.random() - 0.5; });
      activeNeetQuestions = shuffled.slice(0, Math.min(countReq, shuffled.length));
      userNeetAnswers = {};
      currentNeetQIdx = 0;
      neetExamSubmitted = false;

      if (neetResultsSummaryBox) neetResultsSummaryBox.classList.add('hidden');
      if (neetInstantExpBox) neetInstantExpBox.classList.add('hidden');

      if (neetTimerInterval) clearInterval(neetTimerInterval);
      neetSecondsRemaining = activeNeetQuestions.length * 60;
      if (neetLiveTimerBadge) neetLiveTimerBadge.classList.remove('hidden');
      if (neetTimerText) neetTimerText.textContent = formatTimer(neetSecondsRemaining);

      neetTimerInterval = setInterval(function () {
        if (neetExamSubmitted) {
          clearInterval(neetTimerInterval);
          return;
        }
        neetSecondsRemaining--;
        if (neetTimerText) neetTimerText.textContent = formatTimer(Math.max(0, neetSecondsRemaining));
        if (neetSecondsRemaining <= 0) {
          clearInterval(neetTimerInterval);
          submitNeetExamSession();
        }
      }, 1000);

      renderActiveNeetQuestion();
      renderNeetHistory();
    }

    function renderActiveNeetQuestion() {
      if (activeNeetQuestions.length === 0) return;
      var qObj = activeNeetQuestions[currentNeetQIdx];
      var mode = neetModeSelect ? neetModeSelect.value : 'exam';
      var chosen = userNeetAnswers[currentNeetQIdx];

      if (neetQNumberLabel) neetQNumberLabel.textContent = 'வினா ' + (currentNeetQIdx + 1) + ' / ' + activeNeetQuestions.length;
      if (neetQChapterBadge) neetQChapterBadge.textContent = 'அத்தியாயம் ' + qObj.ch.replace('ch', '');
      if (neetQText) neetQText.textContent = (currentNeetQIdx + 1) + '. ' + qObj.qText;

      if (neetOptionsList) {
        neetOptionsList.innerHTML = '';
        var letters = ['A', 'B', 'C', 'D'];
        qObj.options.forEach(function (optText, oIdx) {
          var btn = document.createElement('button');
          btn.type = 'button';
          var isSelected = (chosen === oIdx);
          var baseCls = 'w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition flex items-center gap-3 ';

          if (neetExamSubmitted || (mode === 'practice' && chosen !== undefined)) {
            if (oIdx === qObj.ans) {
              baseCls += 'bg-emerald-100 dark:bg-emerald-900/70 border-emerald-600 text-emerald-950 dark:text-emerald-100 font-bold';
            } else if (isSelected && oIdx !== qObj.ans) {
              baseCls += 'bg-rose-100 dark:bg-rose-900/70 border-rose-600 text-rose-950 dark:text-rose-100';
            } else {
              baseCls += 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 opacity-75';
            }
          } else if (isSelected) {
            baseCls += 'bg-amber-100 dark:bg-amber-900/50 border-2 border-amber-500 text-emerald-950 dark:text-amber-200 font-extrabold shadow-sm';
          } else {
            baseCls += 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100';
          }

          btn.className = baseCls;
          btn.innerHTML = '<span class="w-6 h-6 rounded-full bg-emerald-900 text-amber-300 text-xs font-extrabold flex items-center justify-center shrink-0">' + (letters[oIdx] || (oIdx + 1)) + '</span><span>' + optText + '</span>';

          btn.addEventListener('click', function () {
            if (neetExamSubmitted) return;
            userNeetAnswers[currentNeetQIdx] = oIdx;
            renderActiveNeetQuestion();
          });
          neetOptionsList.appendChild(btn);
        });
      }

      if (neetInstantExpBox) {
        if ((neetExamSubmitted || (mode === 'practice' && chosen !== undefined)) && qObj.exp) {
          neetInstantExpBox.textContent = '💡 விளக்கம்: ' + qObj.exp;
          neetInstantExpBox.classList.remove('hidden');
        } else {
          neetInstantExpBox.classList.add('hidden');
        }
      }

      if (neetPaletteGrid) {
        neetPaletteGrid.innerHTML = '';
        activeNeetQuestions.forEach(function (_, idx) {
          var pBtn = document.createElement('button');
          pBtn.type = 'button';
          var ans = userNeetAnswers[idx];
          var cls = 'h-8 rounded-lg text-xs font-extrabold transition ';
          if (idx === currentNeetQIdx) {
            cls += 'bg-amber-400 text-emerald-950 ring-2 ring-emerald-800';
          } else if (ans !== undefined) {
            cls += 'bg-emerald-600 text-white';
          } else {
            cls += 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200';
          }
          pBtn.className = cls;
          pBtn.textContent = String(idx + 1);
          pBtn.addEventListener('click', function () {
            currentNeetQIdx = idx;
            renderActiveNeetQuestion();
          });
          neetPaletteGrid.appendChild(pBtn);
        });
      }
    }

    function submitNeetExamSession() {
      if (activeNeetQuestions.length === 0) return;
      neetExamSubmitted = true;
      if (neetTimerInterval) clearInterval(neetTimerInterval);

      var correct = 0;
      var wrong = 0;
      var skipped = 0;
      activeNeetQuestions.forEach(function (q, idx) {
        var ans = userNeetAnswers[idx];
        if (ans === undefined) skipped++;
        else if (ans === q.ans) correct++;
        else wrong++;
      });

      var totalScore = (correct * 4) - (wrong * 1);
      var maxScore = activeNeetQuestions.length * 4;
      var pct = Math.max(0, Math.round((correct / activeNeetQuestions.length) * 100));

      var headline = document.getElementById('neetFinalScoreHeadline');
      var accBadge = document.getElementById('neetAccuracyBadge');
      var stCor = document.getElementById('neetStatCorrect');
      var stWro = document.getElementById('neetStatWrong');
      var stSki = document.getElementById('neetStatSkipped');
      var revList = document.getElementById('neetDetailedReviewList');

      if (headline) headline.textContent = totalScore + ' / ' + maxScore + ' மதிப்பெண்கள்';
      if (accBadge) accBadge.textContent = 'துல்லியம்: ' + pct + '%';
      if (stCor) stCor.textContent = String(correct);
      if (stWro) stWro.textContent = String(wrong);
      if (stSki) stSki.textContent = String(skipped);

      if (revList) {
        revList.innerHTML = '';
        activeNeetQuestions.forEach(function (q, i) {
          var uAns = userNeetAnswers[i];
          var isOk = (uAns === q.ans);
          var item = document.createElement('div');
          item.className = 'p-3 rounded-xl bg-slate-900/90 border ' + (isOk ? 'border-emerald-500' : (uAns === undefined ? 'border-slate-600' : 'border-rose-500'));
          var statusIcon = isOk ? '✅ சரி (+4)' : (uAns === undefined ? '⚪ விடப்பட்டது (0)' : '❌ தவறு (-1)');
          item.innerHTML = '<div class="font-bold text-amber-300 mb-1">' + (i + 1) + '. ' + statusIcon + ' — சரியான விடை: ' + q.options[q.ans] + '</div><div class="text-slate-300">' + (q.exp || '') + '</div>';
          revList.appendChild(item);
        });
      }

      if (neetResultsSummaryBox) neetResultsSummaryBox.classList.remove('hidden');

      var scopeLabel = neetChapterSelect && neetChapterSelect.value !== 'all'
        ? neetChapterSelect.value.toUpperCase()
        : ('Full (' + activeNeetQuestions.length + 'Q)');
      neetScoreHistory.unshift({
        scope: scopeLabel,
        score: totalScore,
        max: maxScore,
        pct: pct
      });
      neetScoreHistory = neetScoreHistory.slice(0, 15);
      try { localStorage.setItem('ncert11_neet_history', JSON.stringify(neetScoreHistory)); } catch (e) {}
      renderNeetHistory();
      updateBestNeetStat();
      renderActiveNeetQuestion();
      showBioToast('🎯 NEET தேர்வு முடிவு: ' + totalScore + ' / ' + maxScore + ' மதிப்பெண்கள்!');
    }

    if (btnOpenNeetArena && neetExamModal) {
      btnOpenNeetArena.addEventListener('click', function () {
        neetExamModal.classList.remove('hidden');
        if (activeNeetQuestions.length === 0) startNeetExamSession();
      });
    }
    if (closeNeetArenaBtn && neetExamModal) {
      closeNeetArenaBtn.addEventListener('click', function () {
        neetExamModal.classList.add('hidden');
      });
    }
    if (btnStartNeetExam) btnStartNeetExam.addEventListener('click', startNeetExamSession);
    if (btnSubmitNeetExam) btnSubmitNeetExam.addEventListener('click', submitNeetExamSession);
    if (neetPrevQBtn) {
      neetPrevQBtn.addEventListener('click', function () {
        if (currentNeetQIdx > 0) {
          currentNeetQIdx--;
          renderActiveNeetQuestion();
        }
      });
    }
    if (neetNextQBtn) {
      neetNextQBtn.addEventListener('click', function () {
        if (currentNeetQIdx < activeNeetQuestions.length - 1) {
          currentNeetQIdx++;
          renderActiveNeetQuestion();
        }
      });
    }
    if (neetClearOptBtn) {
      neetClearOptBtn.addEventListener('click', function () {
        if (neetExamSubmitted) return;
        delete userNeetAnswers[currentNeetQIdx];
        renderActiveNeetQuestion();
      });
    }
    if (btnClearNeetHistory) {
      btnClearNeetHistory.addEventListener('click', function () {
        neetScoreHistory = [];
        try { localStorage.removeItem('ncert11_neet_history'); } catch (e) {}
        renderNeetHistory();
        updateBestNeetStat();
      });
    }

    // ---------------------------------------------------------------------
    // 6. STUDY PROGRESS TRACKER & POMODORO STUDY TIMER
    // ---------------------------------------------------------------------
    var btnOpenProgressModal = document.getElementById('btnOpenProgressModal');
    var closeProgressModalBtn = document.getElementById('closeProgressModalBtn');
    var progressDashboardModal = document.getElementById('progressDashboardModal');
    var fbMarkPageDoneBtn = document.getElementById('fbMarkPageDoneBtn');
    var fbMarkDoneIcon = document.getElementById('fbMarkDoneIcon');
    var fbMarkDoneText = document.getElementById('fbMarkDoneText');
    var overallProgressBadge = document.getElementById('overallProgressBadge');
    var progModalPercentText = document.getElementById('progModalPercentText');
    var progModalBarFill = document.getElementById('progModalBarFill');
    var statDonePages = document.getElementById('statDonePages');
    var chapterProgressGrid = document.getElementById('chapterProgressGrid');
    var btnResetProgressAll = document.getElementById('btnResetProgressAll');

    var completedSectionsMap = {};
    try {
      var rawComp = localStorage.getItem('ncert11_completed_sections');
      if (rawComp) completedSectionsMap = JSON.parse(rawComp) || {};
    } catch (e) {}

    function saveCompletedSections() {
      try { localStorage.setItem('ncert11_completed_sections', JSON.stringify(completedSectionsMap)); } catch (e) {}
      updateOverallProgressUI();
    }

    function syncPageDoneButtonState(secId) {
      var isDone = Boolean(completedSectionsMap[secId]);
      if (fbMarkDoneIcon) fbMarkDoneIcon.textContent = isDone ? '✅' : '☐';
      if (fbMarkDoneText) fbMarkDoneText.textContent = isDone ? 'படித்து முடித்தேன்' : 'படித்தேன்';
      if (fbMarkPageDoneBtn) {
        fbMarkPageDoneBtn.className = isDone
          ? 'px-2.5 py-1.5 rounded-lg bg-emerald-500 text-emerald-950 border border-emerald-300 text-xs font-extrabold transition flex items-center gap-1 shadow'
          : 'px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border border-emerald-600 text-xs font-bold transition flex items-center gap-1';
      }
    }

    function updateOverallProgressUI() {
      var total = allSections.length || 1;
      var doneCount = allSections.filter(function (s) { return Boolean(completedSectionsMap[s.id]); }).length;
      var pct = Math.round((doneCount / total) * 100);
      if (overallProgressBadge) overallProgressBadge.textContent = pct + '%';
      if (progModalPercentText) progModalPercentText.textContent = doneCount + ' / ' + total + ' பக்கங்கள் (' + pct + '%)';
      if (progModalBarFill) progModalBarFill.style.width = pct + '%';
      if (statDonePages) statDonePages.textContent = String(doneCount);
    }

    function renderChapterProgressBreakdown() {
      if (!chapterProgressGrid) return;
      chapterProgressGrid.innerHTML = '';
      var chNames = {
ch1: 'அத்தியாயம் 1: உயிரி உலகம்',
        ch2: 'அத்தியாயம் 2: உயிரியல் வகைப்பாடு',
        ch3: 'அத்தியாயம் 3: தாவர உலகம்',
        ch4: 'அத்தியாயம் 4: விலங்குலகம்',
        ch5: 'அத்தியாயம் 5: தாவரப் புறத்தோற்றவியல்',
        ch6: 'அத்தியாயம் 6: தாவர உள்ளமைப்பியல்',
        ch7: 'அத்தியாயம் 7: விலங்குகளின் கட்டமைப்பு',
        ch8: 'அத்தியாயம் 8: செல்: உயிரின் அலகு',
        ch9: 'அத்தியாயம் 9: உயிர்மூலக்கூறுகள்',
        ch10: 'அத்தியாயம் 10: செல் சுழற்சி & பகுப்பு',
        ch11: 'அத்தியாயம் 11: ஒளிச்சேர்க்கை',
        ch12: 'அத்தியாயம் 12: தாவரச் சுவாசித்தல்',
        ch13: 'அத்தியாயம் 13: தாவர வளர்ச்சி',
        ch14: 'அத்தியாயம் 14: வாயுக்களின் பரிமாற்றம்',
        ch15: 'அத்தியாயம் 15: உடல் திரவங்கள் & சுற்றோட்டம்',
        ch16: 'அத்தியாயம் 16: கழிவுநீக்க மண்டலம்',
        ch17: 'அத்தியாயம் 17: இடப்பெயர்ச்சி & இயக்கம்',
        ch18: 'அத்தியாயம் 18: நரம்புக் கட்டுப்பாடு',
        ch19: 'அத்தியாயம் 19: வேதியியல் ஒருங்கிணைப்பு'
      };
      Object.keys(chNames).forEach(function (chKey) {
        var chSecs = allSections.filter(function (s) { return s.getAttribute('data-chapter') === chKey; });
        var doneSecs = chSecs.filter(function (s) { return Boolean(completedSectionsMap[s.id]); });
        var pct = chSecs.length > 0 ? Math.round((doneSecs.length / chSecs.length) * 100) : 0;

        var card = document.createElement('div');
        card.className = 'p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col gap-1.5';
        card.innerHTML =
          '<div class="flex items-center justify-between text-xs">' +
            '<span class="font-bold text-slate-800 dark:text-slate-100">' + chNames[chKey] + '</span>' +
            '<span class="font-extrabold text-emerald-700 dark:text-emerald-400">' + doneSecs.length + '/' + chSecs.length + ' (' + pct + '%)</span>' +
          '</div>' +
          '<div class="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">' +
            '<div class="h-full bg-emerald-600 transition-all" style="width:' + pct + '%;"></div>' +
          '</div>';

        card.style.cursor = 'pointer';
        card.addEventListener('click', function () {
          if (progressDashboardModal) progressDashboardModal.classList.add('hidden');
          var targetSec = chSecs.find(function (s) { return !completedSectionsMap[s.id]; }) || chSecs[0];
          if (targetSec && typeof window.__ncertActivateNavTarget === 'function') {
            window.__ncertActivateNavTarget(targetSec.id, true, false);
            syncFlipbookControlBar();
          }
        });
        chapterProgressGrid.appendChild(card);
      });
    }

    if (fbMarkPageDoneBtn) {
      fbMarkPageDoneBtn.addEventListener('click', function () {
        var activeSec = allSections[getActiveSectionIndex()];
        if (!activeSec) return;
        if (completedSectionsMap[activeSec.id]) {
          delete completedSectionsMap[activeSec.id];
          showBioToast('☐ பக்கக் குறி நீக்கப்பட்டது');
        } else {
          completedSectionsMap[activeSec.id] = true;
          showBioToast('✅ இப்பக்கம் படித்து முடித்ததாகக் குறிக்கப்பட்டது!');
        }
        saveCompletedSections();
        syncPageDoneButtonState(activeSec.id);
      });
    }

    if (btnOpenProgressModal && progressDashboardModal) {
      btnOpenProgressModal.addEventListener('click', function () {
        updateOverallProgressUI();
        renderChapterProgressBreakdown();
        progressDashboardModal.classList.remove('hidden');
      });
    }
    if (closeProgressModalBtn && progressDashboardModal) {
      closeProgressModalBtn.addEventListener('click', function () {
        progressDashboardModal.classList.add('hidden');
      });
    }
    if (progressDashboardModal) {
      progressDashboardModal.addEventListener('click', function (e) {
        if (e.target === progressDashboardModal) progressDashboardModal.classList.add('hidden');
      });
    }
    if (btnResetProgressAll) {
      btnResetProgressAll.addEventListener('click', function () {
        completedSectionsMap = {};
        saveCompletedSections();
        renderChapterProgressBreakdown();
        syncFlipbookControlBar();
        showBioToast('↺ கற்றல் முன்னேற்றம் மீட்டமைக்கப்பட்டது');
      });
    }

    // Pomodoro Timer Logic
    var pomoClockDisplay = document.getElementById('pomoClockDisplay');
    var pomoStartPauseBtn = document.getElementById('pomoStartPauseBtn');
    var pomoResetBtn = document.getElementById('pomoResetBtn');
    var pomoModeLabel = document.getElementById('pomoModeLabel');
    var pomoHeaderIcon = document.getElementById('pomoHeaderIcon');
    var pomoHeaderText = document.getElementById('pomoHeaderText');

    var pomoTotalSeconds = 25 * 60;
    var pomoCurrentSeconds = 25 * 60;
    var pomoRunning = false;
    var pomoInterval = null;

    function syncPomoUI() {
      var txt = formatTimer(pomoCurrentSeconds);
      if (pomoClockDisplay) pomoClockDisplay.textContent = txt;
      if (pomoRunning) {
        if (pomoHeaderIcon) pomoHeaderIcon.textContent = '⏱️';
        if (pomoHeaderText) pomoHeaderText.textContent = txt;
        if (pomoStartPauseBtn) pomoStartPauseBtn.textContent = '⏸ இடைநிறுத்து';
      } else {
        if (pomoHeaderIcon) pomoHeaderIcon.textContent = '📊';
        if (pomoHeaderText) pomoHeaderText.textContent = 'முன்னேற்றம்';
        if (pomoStartPauseBtn) pomoStartPauseBtn.textContent = '▶ தொடங்கு';
      }
    }

    if (pomoStartPauseBtn) {
      pomoStartPauseBtn.addEventListener('click', function () {
        if (pomoRunning) {
          pomoRunning = false;
          if (pomoInterval) clearInterval(pomoInterval);
          syncPomoUI();
        } else {
          pomoRunning = true;
          syncPomoUI();
          pomoInterval = setInterval(function () {
            pomoCurrentSeconds--;
            if (pomoCurrentSeconds <= 0) {
              clearInterval(pomoInterval);
              pomoRunning = false;
              pomoCurrentSeconds = pomoTotalSeconds;
              playPomodoroChime();
              syncPomoUI();
              showBioToast('🎉 பொமோடோரோ படிப்பு நேரம் நிறைவடைந்தது! சற்று ஓய்வெடுக்கவும்.');
            } else {
              syncPomoUI();
            }
          }, 1000);
        }
      });
    }

    if (pomoResetBtn) {
      pomoResetBtn.addEventListener('click', function () {
        pomoRunning = false;
        if (pomoInterval) clearInterval(pomoInterval);
        pomoCurrentSeconds = pomoTotalSeconds;
        syncPomoUI();
      });
    }

    document.querySelectorAll('.pomo-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mins = parseInt(btn.getAttribute('data-pomo-mins') || '25', 10);
        pomoRunning = false;
        if (pomoInterval) clearInterval(pomoInterval);
        pomoTotalSeconds = mins * 60;
        pomoCurrentSeconds = pomoTotalSeconds;
        if (pomoModeLabel) {
          pomoModeLabel.textContent = mins === 5 ? '5 நிமிட ஓய்வு' : (mins + ' நிமிடப் படிப்பு');
        }
        syncPomoUI();
      });
    });

    // Close modals or exit Fullscreen Real Textbook on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (neetExamModal) neetExamModal.classList.add('hidden');
        if (studyNotesModal) studyNotesModal.classList.add('hidden');
        if (progressDashboardModal) progressDashboardModal.classList.add('hidden');
      }
    });

    // Initial sync
    updateOverallProgressUI();
    syncFlipbookControlBar();
  })();

// Register Offline Service Worker (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
