/**
 * SANGEET LOCAL - MOBILE STUDIO ADMIN ENGINE
 * Handles Cloud Firestore integration, real-time CRUD operations,
 * ID3 metadata extraction, image compression, and mobile audio preview.
 */

(function () {
    'use strict';

    // Default Firebase Configuration (pre-configured for project lafa-xaak)
    const DEFAULT_FIREBASE_CONFIG = {
        projectId: "lafa-xaak",
        storageBucket: "lafa-xaak.appspot.com",
        apiKey: "AIzaSyDummyKeyForPublicFirestoreRules"
    };

    class MobileAdminStudio {
        constructor() {
            this.db = null;
            this.storage = null;
            this.isCloudConnected = false;
            this.songs = [];
            this.banners = {};
            this.ads = [];
            this.activeTab = "viewSongs";
            this.selectedCategory = "all";
            this.searchQuery = "";
            this.activeBannerKey = "all";
            this.activeDesignSubtab = "hero";

            // Upload states
            this.selectedAudioFile = null;
            this.selectedCoverDataUrl = null;
            this.editCoverDataUrl = null;
            this.selectedHeroCoverDataUrl = null;
            this.selectedHeroBgDataUrl = null;
            this.selectedAdImgDataUrl = null;
            this.quickArtDataUrl = null;

            // Audio Preview
            this.previewAudio = null;
            this.currentlyPlayingId = null;

            this.init();
        }

        async init() {
            this.cacheDom();
            this.initAudioPreview();
            this.bindEvents();
            // Fetch local songs FIRST so catalog renders immediately with zero delay!
            await this.fetchLocalSongs();
            this.initFirebase();
            this.loadInitialBanners();
            this.loadInitialAds();
        }

        cacheDom() {
            this.dom = {
                // Status & Header
                cloudStatusDot: document.getElementById("cloudStatusDot"),
                cloudStatusText: document.getElementById("cloudStatusText"),
                btnSyncRefresh: document.getElementById("btnSyncRefresh"),
                statTotalSongs: document.getElementById("statTotalSongs"),
                statCloudMode: document.getElementById("statCloudMode"),

                // Views & Tabs
                viewPanels: document.querySelectorAll(".admin-view-panel"),
                bottomNavItems: document.querySelectorAll(".admin-nav-item"),

                // Catalog View
                songSearchInput: document.getElementById("songSearchInput"),
                categoryChips: document.querySelectorAll("#categoryChipsBar .filter-chip"),
                songsListContainer: document.getElementById("songsListContainer"),

                // Add Song Form
                addSongForm: document.getElementById("addSongForm"),
                audioDropzone: document.getElementById("audioDropzone"),
                audioFileInput: document.getElementById("audioFileInput"),
                audioDropzoneText: document.getElementById("audioDropzoneText"),
                audioUrlInput: document.getElementById("audioUrlInput"),

                coverDropzone: document.getElementById("coverDropzone"),
                coverFileInput: document.getElementById("coverFileInput"),
                coverDropzoneText: document.getElementById("coverDropzoneText"),
                coverUrlInput: document.getElementById("coverUrlInput"),
                coverPreviewDeck: document.getElementById("coverPreviewDeck"),
                coverPreviewImg: document.getElementById("coverPreviewImg"),
                coverPreviewFilename: document.getElementById("coverPreviewFilename"),
                btnRemoveCoverPreview: document.getElementById("btnRemoveCoverPreview"),

                inputSongTitle: document.getElementById("inputSongTitle"),
                inputSongArtist: document.getElementById("inputSongArtist"),
                inputSongAlbum: document.getElementById("inputSongAlbum"),
                selectSongCategory: document.getElementById("selectSongCategory"),
                inputSongYear: document.getElementById("inputSongYear"),
                inputSongDuration: document.getElementById("inputSongDuration"),
                inputSongLyrics: document.getElementById("inputSongLyrics"),
                uploadProgressWrap: document.getElementById("uploadProgressWrap"),
                uploadProgressBar: document.getElementById("uploadProgressBar"),
                uploadProgressLabel: document.getElementById("uploadProgressLabel"),
                uploadProgressPercent: document.getElementById("uploadProgressPercent"),
                btnSubmitAddSong: document.getElementById("btnSubmitAddSong"),

                // Design & Hero Studio
                designSubChips: document.querySelectorAll("#designSubNav .filter-chip"),
                subSectionHero: document.getElementById("subSectionHero"),
                subSectionAds: document.getElementById("subSectionAds"),
                subSectionAlbumArt: document.getElementById("subSectionAlbumArt"),

                bannerLangTabs: document.querySelectorAll("#bannerLangTabs .filter-chip"),
                bannerCardPreview: document.getElementById("bannerCardPreview"),
                prevBannerTag: document.getElementById("prevBannerTag"),
                prevBannerTitle: document.getElementById("prevBannerTitle"),
                prevBannerSubtitle: document.getElementById("prevBannerSubtitle"),
                prevBannerCoverImg: document.getElementById("prevBannerCoverImg"),
                heroCoverDropzone: document.getElementById("heroCoverDropzone"),
                heroCoverFileInput: document.getElementById("heroCoverFileInput"),
                heroCoverDropzoneText: document.getElementById("heroCoverDropzoneText"),
                heroCoverUrlInput: document.getElementById("heroCoverUrlInput"),
                heroBgDropzone: document.getElementById("heroBgDropzone"),
                heroBgFileInput: document.getElementById("heroBgFileInput"),
                heroBgDropzoneText: document.getElementById("heroBgDropzoneText"),
                btnRemoveHeroBg: document.getElementById("btnRemoveHeroBg"),
                bannerTagInput: document.getElementById("bannerTagInput"),
                bannerTitleInput: document.getElementById("bannerTitleInput"),
                bannerSubtitleInput: document.getElementById("bannerSubtitleInput"),
                heroStylePresetSelect: document.getElementById("heroStylePresetSelect"),
                bannerSongSelect: document.getElementById("bannerSongSelect"),
                bannerBgUrlInput: document.getElementById("bannerBgUrlInput"),
                btnSaveBanner: document.getElementById("btnSaveBanner"),

                // Ad Slider Elements
                prevAdBadge: document.getElementById("prevAdBadge"),
                prevAdTitle: document.getElementById("prevAdTitle"),
                prevAdSubtitle: document.getElementById("prevAdSubtitle"),
                prevAdBtnText: document.getElementById("prevAdBtnText"),
                prevAdImg: document.getElementById("prevAdImg"),
                adSlidesCount: document.getElementById("adSlidesCount"),
                adSlidesListContainer: document.getElementById("adSlidesListContainer"),
                adFormModeTitle: document.getElementById("adFormModeTitle"),
                btnCancelEditAd: document.getElementById("btnCancelEditAd"),
                editAdId: document.getElementById("editAdId"),
                adImgDropzone: document.getElementById("adImgDropzone"),
                adFileInput: document.getElementById("adFileInput"),
                adDropzoneText: document.getElementById("adDropzoneText"),
                adImgUrlInput: document.getElementById("adImgUrlInput"),
                inputAdBadge: document.getElementById("inputAdBadge"),
                inputAdBtnText: document.getElementById("inputAdBtnText"),
                inputAdTitle: document.getElementById("inputAdTitle"),
                inputAdSubtitle: document.getElementById("inputAdSubtitle"),
                selectAdSongTarget: document.getElementById("selectAdSongTarget"),
                inputAdLinkUrl: document.getElementById("inputAdLinkUrl"),
                btnSaveAdSlide: document.getElementById("btnSaveAdSlide"),

                // Album Artworks Studio
                albumsCount: document.getElementById("albumsCount"),
                albumsListContainer: document.getElementById("albumsListContainer"),

                // Quick Artwork Modal
                quickArtModal: document.getElementById("quickArtModal"),
                btnQuickArtClose: document.getElementById("btnQuickArtClose"),
                quickArtTitle: document.getElementById("quickArtTitle"),
                quickArtCurrentThumb: document.getElementById("quickArtCurrentThumb"),
                quickArtTargetName: document.getElementById("quickArtTargetName"),
                quickArtTargetSub: document.getElementById("quickArtTargetSub"),
                quickArtDropzone: document.getElementById("quickArtDropzone"),
                quickArtFileInput: document.getElementById("quickArtFileInput"),
                quickArtDropzoneText: document.getElementById("quickArtDropzoneText"),
                inputQuickArtUrl: document.getElementById("inputQuickArtUrl"),
                quickArtAlbumOptionWrap: document.getElementById("quickArtAlbumOptionWrap"),
                chkQuickArtSyncAlbum: document.getElementById("chkQuickArtSyncAlbum"),
                btnSaveQuickArt: document.getElementById("btnSaveQuickArt"),
                quickArtTargetType: document.getElementById("quickArtTargetType"),
                quickArtTargetId: document.getElementById("quickArtTargetId"),
                quickArtAlbumName: document.getElementById("quickArtAlbumName"),

                // Cloud Settings
                cfgProjectId: document.getElementById("cfgProjectId"),
                cfgApiKey: document.getElementById("cfgApiKey"),
                cfgStorageBucket: document.getElementById("cfgStorageBucket"),
                btnSaveFirebaseConfig: document.getElementById("btnSaveFirebaseConfig"),
                btnMigrateLocalSongs: document.getElementById("btnMigrateLocalSongs"),

                // Preview Player
                adminMiniPreview: document.getElementById("adminMiniPreview"),
                previewCoverImg: document.getElementById("previewCoverImg"),
                previewTitle: document.getElementById("previewTitle"),
                previewArtist: document.getElementById("previewArtist"),
                btnPreviewToggle: document.getElementById("btnPreviewToggle"),
                btnPreviewClose: document.getElementById("btnPreviewClose"),

                // Edit Modal
                editSongModal: document.getElementById("editSongModal"),
                btnEditModalClose: document.getElementById("btnEditModalClose"),
                btnCancelEdit: document.getElementById("btnCancelEdit"),
                editSongForm: document.getElementById("editSongForm"),
                editSongId: document.getElementById("editSongId"),
                editSongTitle: document.getElementById("editSongTitle"),
                editSongArtist: document.getElementById("editSongArtist"),
                editSongAlbum: document.getElementById("editSongAlbum"),
                editSongCategory: document.getElementById("editSongCategory"),
                editSongCoverUrl: document.getElementById("editSongCoverUrl"),
                editCoverFileInput: document.getElementById("editCoverFileInput"),
                btnEditChooseCover: document.getElementById("btnEditChooseCover"),
                editSongAudioUrl: document.getElementById("editSongAudioUrl"),

                // Toast
                adminToast: document.getElementById("adminToast")
            };
        }

        // =========================================================================
        // FIREBASE INITIALIZATION & REALTIME SYNC
        // =========================================================================
        initFirebase() {
            let config = DEFAULT_FIREBASE_CONFIG;
            let hasCustomConfig = false;
            try {
                const saved = localStorage.getItem("sangeet_firebase_config");
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed && parsed.apiKey && parsed.apiKey !== "AIzaSyDummyKeyForPublicFirestoreRules") {
                        config = Object.assign({}, DEFAULT_FIREBASE_CONFIG, parsed);
                        hasCustomConfig = true;
                    }
                }
            } catch (e) {
                console.warn("Using default Firebase config", e);
            }

            if (this.dom.cfgProjectId) this.dom.cfgProjectId.value = config.projectId || "lafa-xaak";
            if (this.dom.cfgApiKey) this.dom.cfgApiKey.value = hasCustomConfig ? config.apiKey : "";
            if (this.dom.cfgStorageBucket) this.dom.cfgStorageBucket.value = config.storageBucket || "lafa-xaak.appspot.com";

            // If no custom API key was provided, run in high-performance Local Server Studio mode
            if (!hasCustomConfig || config.apiKey === "AIzaSyDummyKeyForPublicFirestoreRules") {
                this.setCloudStatus(false, "Server Studio Live (Local REST)");
                return;
            }

            if (typeof firebase !== "undefined") {
                try {
                    if (!firebase.apps.length) {
                        firebase.initializeApp(config);
                    }
                    this.db = firebase.firestore();
                    try {
                        this.storage = firebase.storage();
                    } catch (stErr) {
                        console.log("Firebase storage optional:", stErr);
                    }

                    this.setCloudStatus(true, `Firestore Live (${config.projectId || 'Cloud'})`);
                    this.listenToCloudSongs();
                    this.listenToCloudBanners();
                    this.listenToCloudAds();
                    return;
                } catch (err) {
                    console.error("Firebase init failed, switching to local mode:", err);
                }
            }

            // Fallback to local server mode if Firebase CDN is unavailable or offline
            this.setCloudStatus(false, "Server Studio Live (Local REST)");
        }

        setCloudStatus(connected, message) {
            this.isCloudConnected = connected;
            const isLive = connected || (message && message.toLowerCase().includes("live"));
            if (this.dom.cloudStatusDot) {
                this.dom.cloudStatusDot.style.background = isLive ? "var(--admin-success)" : "var(--admin-warning)";
                this.dom.cloudStatusDot.style.boxShadow = isLive ? "0 0 8px var(--admin-success)" : "0 0 8px var(--admin-warning)";
            }
            if (this.dom.cloudStatusText) {
                this.dom.cloudStatusText.textContent = message;
            }
            if (this.dom.statCloudMode) {
                this.dom.statCloudMode.textContent = connected ? "Live Firestore" : "Server REST";
                this.dom.statCloudMode.style.color = isLive ? "var(--admin-lime)" : "var(--admin-accent)";
            }
        }

        listenToCloudSongs() {
            if (!this.db) return;
            try {
                this.db.collection("songs").onSnapshot(
                    (snapshot) => {
                        const cloudSongs = [];
                        snapshot.forEach((doc) => {
                            const data = doc.data();
                            data.id = doc.id;
                            cloudSongs.push(data);
                        });

                        // Sort by dateAdded descending
                        cloudSongs.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));

                        if (cloudSongs.length > 0) {
                            this.songs = cloudSongs;
                            this.updateSongStats();
                            this.renderSongCards();
                            this.populateBannerSongSelect();
                        }
                    },
                    (error) => {
                        console.warn("Firestore snapshot listener error:", error);
                        this.setCloudStatus(false, "Server Studio Live (Local REST)");
                        this.fetchLocalSongs();
                    }
                );
            } catch (err) {
                console.error("Failed to attach Firestore listener:", err);
                this.fetchLocalSongs();
            }
        }

        async fetchLocalSongs() {
            try {
                const res = await fetch("/api/songs", { cache: "no-store" });
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.songs)) {
                        this.songs = data.songs;
                        this.updateSongStats();
                        this.renderSongCards();
                        this.populateBannerSongSelect();
                        return;
                    }
                }
            } catch (e) { }

            // Secondary fallback: local static JSON
            try {
                const staticRes = await fetch("data/library.json");
                if (staticRes.ok) {
                    const list = await staticRes.json();
                    if (Array.isArray(list)) {
                        this.songs = list;
                        this.updateSongStats();
                        this.renderSongCards();
                        this.populateBannerSongSelect();
                    }
                }
            } catch (err) {
                this.renderEmptySongs("No songs loaded. Check connection.");
            }
        }

        listenToCloudBanners() {
            if (!this.db) return;
            try {
                this.db.collection("banners").onSnapshot((snapshot) => {
                    snapshot.forEach((doc) => {
                        this.banners[doc.id] = doc.data();
                    });
                    this.populateBannerForm(this.activeBannerKey);
                });
            } catch (e) {
                console.warn("Banner listener error:", e);
            }
        }

        async loadInitialBanners() {
            try {
                const res = await fetch("data/banners.json");
                if (res.ok) {
                    const data = await res.json();
                    this.banners = Object.assign({}, data, this.banners);
                    this.populateBannerForm(this.activeBannerKey);
                }
            } catch (e) { }
        }

        updateSongStats() {
            if (this.dom.statTotalSongs) {
                this.dom.statTotalSongs.textContent = this.songs.length;
            }
            this.renderAlbumArtworks();
        }

        // =========================================================================
        // CATALOG VIEW RENDERING & FILTERS
        // =========================================================================
        renderSongCards() {
            const container = this.dom.songsListContainer;
            if (!container) return;

            let filtered = this.songs;

            // 1. Filter by category
            if (this.selectedCategory !== "all") {
                filtered = filtered.filter(s => {
                    const g = (s.genre || "").toLowerCase();
                    const target = this.selectedCategory.toLowerCase();
                    if (target === "for you") return true;
                    return g.includes(target) || (s.language && s.language.toLowerCase().includes(target));
                });
            }

            // 2. Filter by search query
            if (this.searchQuery) {
                const q = this.searchQuery.toLowerCase();
                filtered = filtered.filter(s =>
                    (s.title || "").toLowerCase().includes(q) ||
                    (s.artist || "").toLowerCase().includes(q) ||
                    (s.album || "").toLowerCase().includes(q) ||
                    (s.genre || "").toLowerCase().includes(q)
                );
            }

            if (filtered.length === 0) {
                this.renderEmptySongs(this.searchQuery ? "No matching songs found." : "No songs in this category.");
                return;
            }

            container.innerHTML = "";
            filtered.forEach(song => {
                const card = this.createSongCardElement(song);
                container.appendChild(card);
            });
        }

        createSongCardElement(song) {
            const card = document.createElement("div");
            card.className = "admin-song-card";
            card.dataset.songId = song.id;

            const coverSrc = song.coverUrl || "icons/icon-192.png";
            const durationStr = this.formatDuration(song.duration);
            const isPlayingThis = this.currentlyPlayingId === song.id;

            card.innerHTML = `
                <div class="song-card-thumb-wrap">
                    <img class="song-card-thumb" src="${coverSrc}" alt="${this.escapeHtml(song.title)}" onerror="this.src='icons/icon-192.png'">
                    <button class="btn-thumb-play" title="Preview Audio">
                        ${isPlayingThis ? '⏸' : '▶'}
                    </button>
                </div>
                <div class="song-card-meta">
                    <div class="song-card-title">${this.escapeHtml(song.title || "Untitled")}</div>
                    <div class="song-card-artist">${this.escapeHtml(song.artist || "Unknown Artist")}</div>
                    <div class="song-card-badges">
                        <span class="genre-tag">${this.escapeHtml(song.genre || "Music")}</span>
                        <span class="duration-tag">⏱ ${durationStr}</span>
                    </div>
                </div>
                <div class="song-card-actions">
                    <button class="btn-card-action btn-card-art" title="Change Cover Artwork">🖼️</button>
                    <button class="btn-card-action btn-card-edit" title="Edit Song">✏️</button>
                    <button class="btn-card-action btn-card-delete" title="Delete Song">🗑️</button>
                </div>
            `;

            // Bind card events
            const btnPlay = card.querySelector(".btn-thumb-play");
            btnPlay.addEventListener("click", () => this.togglePreviewSong(song));

            const btnArt = card.querySelector(".btn-card-art");
            if (btnArt) btnArt.addEventListener("click", () => this.openQuickArtModal("song", song.id, song.title, song.coverUrl, song.album));

            const btnEdit = card.querySelector(".btn-card-edit");
            btnEdit.addEventListener("click", () => this.openEditModal(song));

            const btnDelete = card.querySelector(".btn-card-delete");
            btnDelete.addEventListener("click", () => this.promptDeleteSong(song));

            return card;
        }

        renderEmptySongs(message) {
            const container = this.dom.songsListContainer;
            if (!container) return;
            container.innerHTML = `
                <div style="text-align:center; padding: 40px 14px; color: var(--admin-text-muted); background: var(--admin-surface); border-radius: var(--admin-radius-lg); border: 1px dashed rgba(255,255,255,0.08);">
                    <div style="font-size: 32px; margin-bottom: 8px;">🎶</div>
                    <div style="font-size: 15px; font-weight: 700; color: #ffffff; margin-bottom: 4px;">${message}</div>
                    <p style="font-size: 12px; margin-bottom: 14px;">Tap 'Add Song' below to upload music and artwork to Firebase.</p>
                    <button class="btn-secondary-action" style="max-width: 180px; margin: 0 auto; padding: 8px 14px; font-size: 12px;" id="btnGoToAddSong">➕ Add Song Now</button>
                </div>
            `;
            const btn = container.querySelector("#btnGoToAddSong");
            if (btn) btn.addEventListener("click", () => this.switchTab("viewAddSong"));
        }

        // =========================================================================
        // ADD SONG: ID3 AUTO-PARSING & FILE UPLOADS
        // =========================================================================
        async handleAudioFileSelect(file) {
            if (!file) return;
            this.selectedAudioFile = file;

            if (this.dom.audioDropzoneText) {
                this.dom.audioDropzoneText.textContent = `🎵 ${file.name}`;
            }

            this.showToast("Analyzing ID3 Tags & Audio...");

            // Use ID3Parser if available
            if (typeof ID3Parser !== "undefined") {
                try {
                    const tags = await ID3Parser.parse(file);
                    if (tags) {
                        if (tags.title && (!this.dom.inputSongTitle.value || this.dom.inputSongTitle.value.trim() === "")) {
                            this.dom.inputSongTitle.value = tags.title;
                        }
                        if (tags.artist && (!this.dom.inputSongArtist.value || this.dom.inputSongArtist.value.trim() === "")) {
                            this.dom.inputSongArtist.value = tags.artist;
                        }
                        if (tags.album && (!this.dom.inputSongAlbum.value || this.dom.inputSongAlbum.value.trim() === "")) {
                            this.dom.inputSongAlbum.value = tags.album;
                        }
                        if (tags.year && (!this.dom.inputSongYear.value || this.dom.inputSongYear.value.trim() === "")) {
                            this.dom.inputSongYear.value = tags.year;
                        }
                        if (tags.genre) {
                            const g = tags.genre.toLowerCase();
                            if (g.includes("koch") || g.includes("rajbongshi")) {
                                this.dom.selectSongCategory.value = "Koch Rajbongshi";
                            } else if (g.includes("assam")) {
                                this.dom.selectSongCategory.value = "Assamese";
                            } else if (g.includes("bodo")) {
                                this.dom.selectSongCategory.value = "Bodo";
                            }
                        }

                        // Embedded APIC cover artwork
                        if (tags.coverUrl) {
                            this.setCoverPreview(tags.coverUrl, "Embedded Album Art");
                        }
                    }
                } catch (err) {
                    console.warn("ID3 read error:", err);
                }
            }

            // Estimate audio duration via Audio object
            try {
                const objectUrl = URL.createObjectURL(file);
                const tempAudio = new Audio();
                tempAudio.src = objectUrl;
                tempAudio.addEventListener("loadedmetadata", () => {
                    const dur = Math.round(tempAudio.duration);
                    if (dur && dur > 0) {
                        this.dom.inputSongDuration.value = dur;
                    }
                    URL.revokeObjectURL(objectUrl);
                });
            } catch (e) { }

            this.showToast("✓ Metadata extracted successfully");
        }

        async handleCoverFileSelect(file) {
            if (!file) return;
            try {
                this.showToast("Optimizing Cover Image...");
                // Downscale & compress image to max 500x500 WebP/JPEG to save mobile bandwidth
                const compressedBase64 = await this.compressImage(file, 500, 500, 0.85);
                this.setCoverPreview(compressedBase64, file.name);
                this.showToast("✓ Cover image ready");
            } catch (err) {
                console.error("Cover compression failed:", err);
                const reader = new FileReader();
                reader.onload = (e) => this.setCoverPreview(e.target.result, file.name);
                reader.readAsDataURL(file);
            }
        }

        setCoverPreview(dataUrl, label = "Artwork Ready") {
            this.selectedCoverDataUrl = dataUrl;
            if (this.dom.coverPreviewDeck && this.dom.coverPreviewImg) {
                this.dom.coverPreviewImg.src = dataUrl;
                if (this.dom.coverPreviewFilename) this.dom.coverPreviewFilename.textContent = label;
                this.dom.coverPreviewDeck.style.display = "flex";
            }
        }

        clearCoverPreview() {
            this.selectedCoverDataUrl = null;
            if (this.dom.coverPreviewDeck) this.dom.coverPreviewDeck.style.display = "none";
            if (this.dom.coverFileInput) this.dom.coverFileInput.value = "";
            if (this.dom.coverUrlInput) this.dom.coverUrlInput.value = "";
        }

        compressImage(file, maxWidth, maxHeight, quality = 0.85) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (readerEvent) => {
                    const image = new Image();
                    image.onload = () => {
                        let width = image.width;
                        let height = image.height;

                        if (width > height) {
                            if (width > maxWidth) {
                                height = Math.round((height * maxWidth) / width);
                                width = maxWidth;
                            }
                        } else {
                            if (height > maxHeight) {
                                width = Math.round((width * maxHeight) / height);
                                height = maxHeight;
                            }
                        }

                        const canvas = document.createElement("canvas");
                        canvas.width = width;
                        canvas.height = height;

                        const ctx = canvas.getContext("2d");
                        ctx.drawImage(image, 0, 0, width, height);

                        // Try webp, fallback to jpeg
                        let dataUrl = canvas.toDataURL("image/webp", quality);
                        if (!dataUrl.startsWith("data:image/webp")) {
                            dataUrl = canvas.toDataURL("image/jpeg", quality);
                        }
                        resolve(dataUrl);
                    };
                    image.onerror = reject;
                    image.src = readerEvent.target.result;
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }

        async submitNewSong() {
            const title = (this.dom.inputSongTitle.value || "").trim();
            if (!title) {
                this.showToast("⚠️ Song title is required!");
                this.dom.inputSongTitle.focus();
                return;
            }

            const artist = (this.dom.inputSongArtist.value || "Unknown Artist").trim();
            const album = (this.dom.inputSongAlbum.value || "Single").trim();
            const genre = this.dom.selectSongCategory.value || "For you";
            const year = (this.dom.inputSongYear.value || "2024").trim();
            const duration = parseInt(this.dom.inputSongDuration.value, 10) || 0;
            const lyrics = (this.dom.inputSongLyrics.value || "").trim();

            let audioUrl = (this.dom.audioUrlInput.value || "").trim();
            let coverUrl = (this.dom.coverUrlInput.value || "").trim();

            // Cover from preview
            if (this.selectedCoverDataUrl) {
                coverUrl = this.selectedCoverDataUrl;
            }

            // Must have audio source
            if (!this.selectedAudioFile && !audioUrl) {
                this.showToast("⚠️ Please select an audio file or enter an audio URL!");
                return;
            }

            this.setUploadProgress(15, "Preparing song data...");

            // If audio file selected, try uploading to server first
            let uploadedSong = null;
            if (this.selectedAudioFile) {
                this.setUploadProgress(35, "Uploading audio to library...");
                try {
                    uploadedSong = await this.uploadAudioToServer(this.selectedAudioFile, {
                        title, artist, album, genre, year, duration, lyrics, coverUrl
                    });
                    if (uploadedSong) {
                        audioUrl = uploadedSong.audioUrl || audioUrl;
                        coverUrl = uploadedSong.coverUrl || coverUrl;
                    }
                } catch (e) {
                    console.log("Local server audio upload skipped/failed:", e);
                }

                if (!audioUrl) {
                    audioUrl = "/music/" + encodeURIComponent(this.selectedAudioFile.name);
                }
            }

            const songId = (uploadedSong && uploadedSong.id) ? uploadedSong.id : ("song_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6));

            const songDoc = {
                id: songId,
                title: title,
                artist: artist,
                album: album,
                genre: genre,
                language: genre,
                year: year,
                duration: duration,
                audioUrl: audioUrl,
                coverUrl: coverUrl || null,
                fileSize: this.selectedAudioFile ? this.selectedAudioFile.size : 0,
                format: this.selectedAudioFile ? this.selectedAudioFile.type : "audio/mp3",
                dateAdded: Date.now(),
                isLiked: false,
                playCount: 0,
                lyrics: lyrics
            };

            this.setUploadProgress(70, "Saving song to library...");

            // If not already uploaded via /api/upload, save via /api/songs/update
            if (!uploadedSong) {
                try {
                    const res = await fetch("/api/songs/update", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(Object.assign({}, songDoc, {
                            coverBase64: (coverUrl && coverUrl.startsWith("data:image")) ? coverUrl : null
                        }))
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (data && data.song) {
                            songDoc.coverUrl = data.song.coverUrl || songDoc.coverUrl;
                        }
                    }
                } catch (e) {
                    console.warn("Local update error:", e);
                }
            }

            // Mirror to Firestore if Firestore is actively connected
            if (this.isCloudConnected && this.db) {
                try {
                    await this.db.collection("songs").doc(songId).set(songDoc);
                    console.log("✓ Mirrored new song to Cloud Firestore");
                } catch (err) {
                    console.warn("Firestore sync skipped:", err);
                }
            }

            this.setUploadProgress(100, "Done!");
            this.showToast("🎉 Song added successfully!");
            this.resetAddSongForm();
            await this.fetchLocalSongs();
            this.switchTab("viewSongs");
        }

        async uploadAudioToServer(file, meta) {
            const headers = {
                "X-File-Name": encodeURIComponent(file.name),
                "X-Title": encodeURIComponent(meta.title || "Untitled"),
                "X-Artist": encodeURIComponent(meta.artist || "Unknown"),
                "X-Album": encodeURIComponent(meta.album || "Single"),
                "X-Genre": encodeURIComponent(meta.genre || "For you"),
                "X-Year": encodeURIComponent(meta.year || ""),
                "X-Duration": String(meta.duration || 0),
                "X-Lyrics": encodeURIComponent(meta.lyrics || "")
            };

            const res = await fetch("/api/upload", {
                method: "POST",
                headers: headers,
                body: file
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success && data.song) {
                    const song = data.song;
                    // If a custom cover was provided, update it via POST /api/songs/update
                    if (meta.coverUrl) {
                        try {
                            const covRes = await fetch("/api/songs/update", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    id: song.id,
                                    coverBase64: meta.coverUrl.startsWith("data:image") ? meta.coverUrl : null,
                                    coverUrl: meta.coverUrl
                                })
                            });
                            if (covRes.ok) {
                                const covData = await covRes.json();
                                if (covData.song) return covData.song;
                            }
                        } catch (e) {
                            console.warn("Cover update after upload failed:", e);
                        }
                    }
                    return song;
                }
            }
            return null;
        }

        setUploadProgress(percent, label) {
            if (this.dom.uploadProgressWrap) this.dom.uploadProgressWrap.style.display = "block";
            if (this.dom.uploadProgressBar) this.dom.uploadProgressBar.style.width = percent + "%";
            if (this.dom.uploadProgressPercent) this.dom.uploadProgressPercent.textContent = percent + "%";
            if (this.dom.uploadProgressLabel) this.dom.uploadProgressLabel.textContent = label;
        }

        hideUploadProgress() {
            if (this.dom.uploadProgressWrap) this.dom.uploadProgressWrap.style.display = "none";
            if (this.dom.uploadProgressBar) this.dom.uploadProgressBar.style.width = "0%";
        }

        resetAddSongForm() {
            if (this.dom.addSongForm) this.dom.addSongForm.reset();
            this.selectedAudioFile = null;
            this.clearCoverPreview();
            this.hideUploadProgress();
            if (this.dom.audioDropzoneText) this.dom.audioDropzoneText.textContent = "Tap to select Audio (.mp3, .m4a)";
        }

        // =========================================================================
        // DELETE SONG
        // =========================================================================
        async promptDeleteSong(song) {
            const confirmed = window.confirm(`Delete "${song.title}" from library and player?`);
            if (!confirmed) return;

            this.showToast(`Deleting "${song.title}"...`);

            // 1. Delete from server API first
            try {
                const res = await fetch(`/api/songs?id=${encodeURIComponent(song.id)}`, { method: "DELETE" });
                if (res.ok) {
                    console.log("Deleted from local server library");
                }
            } catch (e) { }

            // 2. Delete from Firestore if connected
            if (this.isCloudConnected && this.db) {
                try {
                    await this.db.collection("songs").doc(song.id).delete();
                } catch (err) {
                    console.warn("Firestore delete failed:", err);
                }
            }

            // 3. Immediately remove from local memory & update UI
            this.songs = this.songs.filter(s => s.id !== song.id);
            this.updateSongStats();
            this.renderSongCards();
            this.showToast(`✓ Deleted "${song.title}"`);
        }

        // =========================================================================
        // EDIT SONG MODAL
        // =========================================================================
        openEditModal(song) {
            this.editCoverDataUrl = null;
            if (this.dom.editSongId) this.dom.editSongId.value = song.id;
            if (this.dom.editSongTitle) this.dom.editSongTitle.value = song.title || "";
            if (this.dom.editSongArtist) this.dom.editSongArtist.value = song.artist || "";
            if (this.dom.editSongAlbum) this.dom.editSongAlbum.value = song.album || "";
            if (this.dom.editSongCategory) this.dom.editSongCategory.value = song.genre || "For you";
            if (this.dom.editSongCoverUrl) this.dom.editSongCoverUrl.value = song.coverUrl || "";
            if (this.dom.editSongAudioUrl) this.dom.editSongAudioUrl.value = song.audioUrl || "";

            if (this.dom.editSongModal) {
                this.dom.editSongModal.classList.add("active");
            }
        }

        closeEditModal() {
            if (this.dom.editSongModal) {
                this.dom.editSongModal.classList.remove("active");
            }
        }

        async saveEditSong() {
            const songId = this.dom.editSongId.value;
            if (!songId) return;

            const title = (this.dom.editSongTitle.value || "").trim();
            if (!title) {
                this.showToast("⚠️ Title cannot be empty");
                return;
            }

            const artist = (this.dom.editSongArtist.value || "").trim();
            const album = (this.dom.editSongAlbum.value || "").trim();
            const genre = this.dom.editSongCategory.value || "For you";
            let coverUrl = (this.dom.editSongCoverUrl.value || "").trim();
            const audioUrl = (this.dom.editSongAudioUrl.value || "").trim();

            if (this.editCoverDataUrl) {
                coverUrl = this.editCoverDataUrl;
            }

            const updateData = {
                id: songId,
                title, artist, album, genre,
                language: genre,
                coverUrl: coverUrl || null,
                coverBase64: (coverUrl && coverUrl.startsWith("data:image")) ? coverUrl : null,
                audioUrl: audioUrl,
                updatedAt: Date.now()
            };

            this.showToast("Saving changes...");

            // If user checked "Apply this cover to all songs in this album"
            const chkAlbum = document.getElementById("chkApplyToAlbum");
            const applyToAlbum = chkAlbum && chkAlbum.checked && album && coverUrl;

            // 1. Update on server first
            try {
                const res = await fetch("/api/songs/update", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(updateData)
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.song && data.song.coverUrl) {
                        coverUrl = data.song.coverUrl;
                        updateData.coverUrl = coverUrl;
                    }
                }
            } catch (e) {
                console.warn("Local update error:", e);
            }

            // If apply to album is checked
            if (applyToAlbum) {
                const siblingSongs = this.songs.filter(s => (s.album || "").trim().toLowerCase() === album.toLowerCase() && s.id !== songId);
                for (const sib of siblingSongs) {
                    sib.coverUrl = coverUrl;
                    if (this.isCloudConnected && this.db) {
                        try { await this.db.collection("songs").doc(sib.id).update({ coverUrl, updatedAt: Date.now() }); } catch (e) { }
                    }
                    try {
                        await fetch("/api/songs/update", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: sib.id, coverUrl })
                        });
                    } catch (e) { }
                }
            }

            // 2. Mirror to Firestore if connected
            if (this.isCloudConnected && this.db) {
                try {
                    const cloudUpdate = Object.assign({}, updateData);
                    delete cloudUpdate.coverBase64;
                    await this.db.collection("songs").doc(songId).update(cloudUpdate);
                } catch (err) {
                    console.warn("Firestore update error:", err);
                }
            }

            // 3. Update memory & UI
            const existingSong = this.songs.find(s => s.id === songId);
            if (existingSong) {
                existingSong.title = title;
                existingSong.artist = artist;
                existingSong.album = album;
                existingSong.genre = genre;
                existingSong.audioUrl = audioUrl;
                existingSong.coverUrl = coverUrl;
            }

            this.showToast("✓ Song updated successfully!");
            this.closeEditModal();
            this.renderSongCards();
            this.renderAlbumArtworks();
        }

        // =========================================================================
        // BANNERS VIEW
        // =========================================================================
        // =========================================================================
        // DESIGN SUB-TABS & APP HERO REDESIGN
        // =========================================================================
        initDesignSubTabs() {
            if (!this.dom.designSubChips) return;
            this.dom.designSubChips.forEach(chip => {
                chip.addEventListener("click", () => {
                    const subtab = chip.dataset.subtab || "hero";
                    this.switchDesignSubtab(subtab);
                });
            });
        }

        switchDesignSubtab(subtab) {
            this.activeDesignSubtab = subtab;
            if (this.dom.designSubChips) {
                this.dom.designSubChips.forEach(c => c.classList.toggle("active", c.dataset.subtab === subtab));
            }
            if (this.dom.subSectionHero) this.dom.subSectionHero.style.display = (subtab === "hero") ? "block" : "none";
            if (this.dom.subSectionAds) this.dom.subSectionAds.style.display = (subtab === "ads") ? "block" : "none";
            if (this.dom.subSectionAlbumArt) {
                this.dom.subSectionAlbumArt.style.display = (subtab === "albums") ? "block" : "none";
                if (subtab === "albums") this.renderAlbumArtworks();
            }
        }

        populateBannerForm(key) {
            this.activeBannerKey = key;
            const b = this.banners[key] || {
                tag: "MADE FOR YOUR MOOD",
                title: "Discover weekly",
                subtitle: "Fresh finds. On repeat all week.",
                songId: "",
                bgUrl: "",
                coverUrl: "",
                stylePreset: "lime"
            };

            this.selectedHeroCoverDataUrl = null;
            this.selectedHeroBgDataUrl = null;

            if (this.dom.bannerTagInput) this.dom.bannerTagInput.value = b.tag || "";
            if (this.dom.bannerTitleInput) this.dom.bannerTitleInput.value = b.title || "";
            if (this.dom.bannerSubtitleInput) this.dom.bannerSubtitleInput.value = b.subtitle || "";
            if (this.dom.bannerSongSelect) this.dom.bannerSongSelect.value = b.songId || "";
            if (this.dom.bannerBgUrlInput) this.dom.bannerBgUrlInput.value = b.bgUrl || "";
            if (this.dom.heroCoverUrlInput) this.dom.heroCoverUrlInput.value = b.coverUrl || "";
            if (this.dom.heroStylePresetSelect) this.dom.heroStylePresetSelect.value = b.stylePreset || "lime";

            this.updateBannerLivePreview();
        }

        updateBannerLivePreview() {
            const tag = this.dom.bannerTagInput ? this.dom.bannerTagInput.value : "";
            const title = this.dom.bannerTitleInput ? this.dom.bannerTitleInput.value : "";
            const sub = this.dom.bannerSubtitleInput ? this.dom.bannerSubtitleInput.value : "";
            const bg = this.selectedHeroBgDataUrl || (this.dom.bannerBgUrlInput ? this.dom.bannerBgUrlInput.value : "");
            const cover = this.selectedHeroCoverDataUrl || (this.dom.heroCoverUrlInput ? this.dom.heroCoverUrlInput.value : "") || "icons/hero-artwork.jpg";
            const preset = this.dom.heroStylePresetSelect ? this.dom.heroStylePresetSelect.value : "lime";

            if (this.dom.prevBannerTag) this.dom.prevBannerTag.textContent = tag || "MADE FOR YOUR MOOD";
            if (this.dom.prevBannerTitle) this.dom.prevBannerTitle.textContent = title || "Discover weekly";
            if (this.dom.prevBannerSubtitle) this.dom.prevBannerSubtitle.textContent = sub || "Fresh finds. On repeat all week.";
            if (this.dom.prevBannerCoverImg) this.dom.prevBannerCoverImg.src = cover;

            if (this.dom.bannerCardPreview) {
                // Preset color accents
                let presetGradient = "linear-gradient(135deg, #100b24 0%, #1c143d 100%)";
                if (preset === "lime") presetGradient = "linear-gradient(135deg, rgba(212,248,44,0.18) 0%, #141026 100%)";
                else if (preset === "violet") presetGradient = "linear-gradient(135deg, rgba(139,92,246,0.22) 0%, #151128 100%)";
                else if (preset === "sunset") presetGradient = "linear-gradient(135deg, rgba(239,68,68,0.22) 0%, #241118 100%)";
                else if (preset === "cyan") presetGradient = "linear-gradient(135deg, rgba(6,182,212,0.22) 0%, #0d1e28 100%)";
                else if (preset === "dark") presetGradient = "linear-gradient(135deg, #111217 0%, #16181f 100%)";

                if (bg) {
                    this.dom.bannerCardPreview.style.backgroundImage = `linear-gradient(135deg, rgba(7,5,18,0.72), rgba(16,11,36,0.85)), url('${bg}')`;
                } else {
                    this.dom.bannerCardPreview.style.backgroundImage = presetGradient;
                }
            }
        }

        populateBannerSongSelect() {
            const select = this.dom.bannerSongSelect;
            const adSelect = this.dom.selectAdSongTarget;

            if (select) {
                const currentVal = select.value;
                select.innerHTML = '<option value="">-- No linked song --</option>';
                this.songs.forEach(song => {
                    const opt = document.createElement("option");
                    opt.value = song.id;
                    opt.textContent = `${song.title} (${song.genre || 'Music'})`;
                    select.appendChild(opt);
                });
                select.value = currentVal;
            }

            if (adSelect) {
                const curAdVal = adSelect.value;
                adSelect.innerHTML = '<option value="">-- No linked song --</option>';
                this.songs.forEach(song => {
                    const opt = document.createElement("option");
                    opt.value = song.id;
                    opt.textContent = `${song.title} (${song.genre || 'Music'})`;
                    adSelect.appendChild(opt);
                });
                adSelect.value = curAdVal;
            }
        }

        async saveBannerToCloud() {
            const key = this.activeBannerKey;
            const bannerData = {
                tag: (this.dom.bannerTagInput.value || "").trim(),
                title: (this.dom.bannerTitleInput.value || "").trim(),
                subtitle: (this.dom.bannerSubtitleInput.value || "").trim(),
                songId: this.dom.bannerSongSelect.value || "",
                bgUrl: this.selectedHeroBgDataUrl || (this.dom.bannerBgUrlInput.value || "").trim(),
                coverUrl: this.selectedHeroCoverDataUrl || (this.dom.heroCoverUrlInput.value || "").trim(),
                stylePreset: this.dom.heroStylePresetSelect ? this.dom.heroStylePresetSelect.value : "lime",
                greeting: (this.dom.bannerTagInput.value || "").trim(),
                headline: (this.dom.bannerTitleInput.value || "").trim(),
                updatedAt: Date.now()
            };

            this.banners[key] = bannerData;
            this.showToast(`Saving ${key} hero banner...`);

            // 1. Save to Firestore
            if (this.db) {
                try {
                    await this.db.collection("banners").doc(key).set(bannerData);
                    this.showToast("✓ Hero Banner updated in Firestore!");
                } catch (err) {
                    console.warn("Firestore banner save failed:", err);
                }
            }

            // 2. Save via server API
            try {
                const payload = Object.assign({}, bannerData, {
                    language: key,
                    lang: key,
                    coverBase64: this.selectedHeroCoverDataUrl || null,
                    bgBase64: this.selectedHeroBgDataUrl || null
                });
                const res = await fetch("/api/banners", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    this.showToast("✓ Hero Banner updated on server & synced!");
                    return;
                }
            } catch (e) { }

            this.showToast("✓ Hero banner saved");
        }

        // =========================================================================
        // SLIDING ADVERTISEMENT BANNERS (CAROUSEL)
        // =========================================================================
        listenToCloudAds() {
            if (!this.db) return;
            try {
                this.db.collection("ads").onSnapshot((snapshot) => {
                    const loadedAds = [];
                    snapshot.forEach(doc => {
                        const d = doc.data();
                        d.id = doc.id;
                        loadedAds.push(d);
                    });
                    if (loadedAds.length > 0) {
                        this.ads = loadedAds;
                        this.renderAdSlidesList();
                    }
                });
            } catch (e) {
                console.warn("Ads listener error:", e);
            }
        }

        async loadInitialAds() {
            try {
                const res = await fetch("/api/ads?_t=" + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.ads) && data.ads.length > 0) {
                        this.ads = data.ads;
                        this.renderAdSlidesList();
                        return;
                    }
                }
            } catch (e) { }

            try {
                const res = await fetch("data/ads.json?_t=" + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        this.ads = data;
                        this.renderAdSlidesList();
                    }
                }
            } catch (e) { }
        }

        renderAdSlidesList() {
            const countEl = this.dom.adSlidesCount;
            const container = this.dom.adSlidesListContainer;
            if (countEl) countEl.textContent = this.ads.length;
            if (!container) return;

            if (this.ads.length === 0) {
                container.innerHTML = `
                    <div style="text-align:center; padding:20px; color:var(--admin-text-muted); font-size:12px; background:rgba(255,255,255,0.02); border-radius:10px; border:1px dashed rgba(255,255,255,0.08);">
                        No ad slides yet. Fill the form below to add your first sliding promotional banner.
                    </div>
                `;
                return;
            }

            container.innerHTML = "";
            this.ads.forEach(ad => {
                const row = document.createElement("div");
                row.className = "ad-item-row";
                const img = ad.imageUrl || "icons/icon-192.png";
                const badge = ad.badge || "PROMO";
                const title = ad.title || "Untitled Ad";
                const sub = ad.subtitle || "";

                row.innerHTML = `
                    <img class="ad-item-thumb" src="${img}" alt="${this.escapeHtml(title)}" onerror="this.src='icons/icon-192.png'">
                    <div class="ad-item-meta">
                        <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                            <span class="ad-prev-badge" style="font-size:8px; padding:1px 5px;">${this.escapeHtml(badge)}</span>
                            <span class="ad-item-title">${this.escapeHtml(title)}</span>
                        </div>
                        <div class="ad-item-sub">${this.escapeHtml(sub)}</div>
                    </div>
                    <div class="ad-item-actions">
                        <button type="button" class="btn-card-action btn-edit-ad" title="Edit Slide">✏️</button>
                        <button type="button" class="btn-card-action btn-del-ad" title="Delete Slide">🗑️</button>
                    </div>
                `;

                const btnEdit = row.querySelector(".btn-edit-ad");
                if (btnEdit) btnEdit.addEventListener("click", () => this.populateAdForm(ad));

                const btnDel = row.querySelector(".btn-del-ad");
                if (btnDel) btnDel.addEventListener("click", () => this.deleteAdSlide(ad.id));

                container.appendChild(row);
            });
        }

        populateAdForm(ad) {
            this.selectedAdImgDataUrl = null;
            if (this.dom.editAdId) this.dom.editAdId.value = ad.id || "";
            if (this.dom.inputAdBadge) this.dom.inputAdBadge.value = ad.badge || "PROMO";
            if (this.dom.inputAdTitle) this.dom.inputAdTitle.value = ad.title || "";
            if (this.dom.inputAdSubtitle) this.dom.inputAdSubtitle.value = ad.subtitle || "";
            if (this.dom.inputAdBtnText) this.dom.inputAdBtnText.value = ad.btnText || "Listen Now ▶";
            if (this.dom.selectAdSongTarget) this.dom.selectAdSongTarget.value = ad.songId || "";
            if (this.dom.inputAdLinkUrl) this.dom.inputAdLinkUrl.value = ad.linkUrl || "";
            if (this.dom.adImgUrlInput) this.dom.adImgUrlInput.value = ad.imageUrl || "";

            if (this.dom.adFormModeTitle) this.dom.adFormModeTitle.textContent = "✏️ Edit Ad Slide: " + (ad.title || "");
            if (this.dom.btnCancelEditAd) this.dom.btnCancelEditAd.style.display = "inline-block";

            this.updateAdLivePreview();
            this.showToast("Editing ad slide: " + ad.title);
        }

        resetAdForm() {
            this.selectedAdImgDataUrl = null;
            if (this.dom.editAdId) this.dom.editAdId.value = "";
            if (this.dom.inputAdBadge) this.dom.inputAdBadge.value = "PROMO";
            if (this.dom.inputAdTitle) this.dom.inputAdTitle.value = "";
            if (this.dom.inputAdSubtitle) this.dom.inputAdSubtitle.value = "";
            if (this.dom.inputAdBtnText) this.dom.inputAdBtnText.value = "Listen Now ▶";
            if (this.dom.selectAdSongTarget) this.dom.selectAdSongTarget.value = "";
            if (this.dom.inputAdLinkUrl) this.dom.inputAdLinkUrl.value = "";
            if (this.dom.adImgUrlInput) this.dom.adImgUrlInput.value = "";
            if (this.dom.adDropzoneText) this.dom.adDropzoneText.textContent = "Choose Image from Gallery";

            if (this.dom.adFormModeTitle) this.dom.adFormModeTitle.textContent = "➕ Add New Ad Slide";
            if (this.dom.btnCancelEditAd) this.dom.btnCancelEditAd.style.display = "none";

            this.updateAdLivePreview();
        }

        updateAdLivePreview() {
            const badge = this.dom.inputAdBadge ? this.dom.inputAdBadge.value : "PROMO";
            const title = this.dom.inputAdTitle ? this.dom.inputAdTitle.value : "Special Studio Release";
            const sub = this.dom.inputAdSubtitle ? this.dom.inputAdSubtitle.value : "Stream lossless regional hits";
            const btn = this.dom.inputAdBtnText ? this.dom.inputAdBtnText.value : "Listen Now ▶";
            const img = this.selectedAdImgDataUrl || (this.dom.adImgUrlInput ? this.dom.adImgUrlInput.value : "") || "icons/icon-192.png";

            if (this.dom.prevAdBadge) this.dom.prevAdBadge.textContent = badge || "PROMO";
            if (this.dom.prevAdTitle) this.dom.prevAdTitle.textContent = title || "Special Studio Release";
            if (this.dom.prevAdSubtitle) this.dom.prevAdSubtitle.textContent = sub || "Stream lossless regional hits";
            if (this.dom.prevAdBtnText) this.dom.prevAdBtnText.textContent = btn || "Listen Now ▶";
            if (this.dom.prevAdImg) this.dom.prevAdImg.src = img;
        }

        async saveAdSlide() {
            const title = this.dom.inputAdTitle ? this.dom.inputAdTitle.value.trim() : "";
            if (!title) {
                this.showToast("⚠️ Please enter a headline title for the ad slide");
                return;
            }

            const adId = (this.dom.editAdId && this.dom.editAdId.value) ? this.dom.editAdId.value : ("ad_" + Date.now());
            const adData = {
                id: adId,
                badge: (this.dom.inputAdBadge ? this.dom.inputAdBadge.value.trim() : "PROMO") || "PROMO",
                title: title,
                subtitle: this.dom.inputAdSubtitle ? this.dom.inputAdSubtitle.value.trim() : "",
                btnText: (this.dom.inputAdBtnText ? this.dom.inputAdBtnText.value.trim() : "Listen Now ▶") || "Listen Now ▶",
                songId: this.dom.selectAdSongTarget ? this.dom.selectAdSongTarget.value : "",
                linkUrl: this.dom.inputAdLinkUrl ? this.dom.inputAdLinkUrl.value.trim() : "",
                imageUrl: this.selectedAdImgDataUrl || (this.dom.adImgUrlInput ? this.dom.adImgUrlInput.value.trim() : "") || "icons/icon-192.png",
                active: true,
                updatedAt: Date.now()
            };

            this.showToast("Saving advertisement slide...");

            // 1. Save to Firestore
            if (this.db) {
                try {
                    await this.db.collection("ads").doc(adId).set(adData);
                    this.showToast("✓ Ad slide saved to Firestore!");
                } catch (e) {
                    console.warn("Firestore ad save error:", e);
                }
            }

            // 2. Save via server API
            try {
                const payload = {
                    ad: Object.assign({}, adData, {
                        imageBase64: this.selectedAdImgDataUrl || null
                    })
                };
                const res = await fetch("/api/ads", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.ads)) this.ads = data.ads;
                }
            } catch (e) { }

            // Update local array if not in it
            const existingIdx = this.ads.findIndex(a => a.id === adId);
            if (existingIdx >= 0) this.ads[existingIdx] = adData;
            else this.ads.unshift(adData);

            this.renderAdSlidesList();
            this.resetAdForm();
            this.showToast("✓ Ad slide saved successfully!");
        }

        async deleteAdSlide(adId) {
            if (!confirm("Are you sure you want to delete this advertisement slide?")) return;
            this.showToast("Deleting ad slide...");

            if (this.db) {
                try {
                    await this.db.collection("ads").doc(adId).delete();
                } catch (e) { }
            }

            try {
                await fetch("/api/ads", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ deleteId: adId })
                });
            } catch (e) { }

            this.ads = this.ads.filter(a => a.id !== adId);
            this.renderAdSlidesList();
            this.showToast("✓ Ad slide deleted");
        }

        // =========================================================================
        // ALBUM & SONG ARTWORK STUDIO
        // =========================================================================
        renderAlbumArtworks() {
            const container = this.dom.albumsListContainer;
            const countEl = this.dom.albumsCount;
            if (!container) return;

            // Group songs by album
            const albumsMap = {};
            this.songs.forEach(song => {
                const albumName = (song.album || "").trim() || "Single Tracks";
                if (!albumsMap[albumName]) {
                    albumsMap[albumName] = {
                        name: albumName,
                        coverUrl: song.coverUrl || "icons/icon-192.png",
                        songs: []
                    };
                }
                albumsMap[albumName].songs.push(song);
            });

            const albums = Object.values(albumsMap);
            if (countEl) countEl.textContent = albums.length;

            if (albums.length === 0) {
                container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:var(--admin-text-muted);">No albums found.</div>`;
                return;
            }

            container.innerHTML = "";
            albums.forEach(alb => {
                const card = document.createElement("div");
                card.className = "album-art-card";
                card.innerHTML = `
                    <img class="album-art-thumb" src="${alb.coverUrl}" alt="${this.escapeHtml(alb.name)}" onerror="this.src='icons/icon-192.png'">
                    <div class="album-art-title">${this.escapeHtml(alb.name)}</div>
                    <div class="album-art-sub">${alb.songs.length} Track${alb.songs.length === 1 ? '' : 's'}</div>
                    <button type="button" class="btn-album-change-art">🖼️ Change Artwork</button>
                `;

                const btn = card.querySelector(".btn-album-change-art");
                btn.addEventListener("click", () => {
                    this.openQuickArtModal("album", alb.name, alb.name, alb.coverUrl, alb.name);
                });

                container.appendChild(card);
            });
        }

        openQuickArtModal(type, id, name, currentCover, albumName = "") {
            this.quickArtDataUrl = null;
            if (this.dom.quickArtTargetType) this.dom.quickArtTargetType.value = type;
            if (this.dom.quickArtTargetId) this.dom.quickArtTargetId.value = id;
            if (this.dom.quickArtAlbumName) this.dom.quickArtAlbumName.value = albumName || "";

            if (this.dom.quickArtTitle) this.dom.quickArtTitle.textContent = type === "album" ? "💿 Change Album Artwork" : "🖼️ Change Song Artwork";
            if (this.dom.quickArtTargetName) this.dom.quickArtTargetName.textContent = name || "Selected Item";
            if (this.dom.quickArtTargetSub) this.dom.quickArtTargetSub.textContent = type === "album" ? "Applies to all tracks in this album" : `Song Cover • Album: ${albumName || 'None'}`;
            if (this.dom.quickArtCurrentThumb) this.dom.quickArtCurrentThumb.src = currentCover || "icons/icon-192.png";
            if (this.dom.inputQuickArtUrl) this.dom.inputQuickArtUrl.value = "";
            if (this.dom.quickArtDropzoneText) this.dom.quickArtDropzoneText.textContent = "Tap to Select Image from Gallery";

            if (this.dom.quickArtAlbumOptionWrap) {
                this.dom.quickArtAlbumOptionWrap.style.display = (type === "song" && albumName && albumName !== "Single Tracks") ? "block" : "none";
            }

            if (this.dom.quickArtModal) this.dom.quickArtModal.classList.add("active");
        }

        closeQuickArtModal() {
            if (this.dom.quickArtModal) this.dom.quickArtModal.classList.remove("active");
            this.quickArtDataUrl = null;
        }

        async saveQuickArt() {
            const type = this.dom.quickArtTargetType.value;
            const targetId = this.dom.quickArtTargetId.value;
            const albumName = (this.dom.quickArtAlbumName.value || "").trim();
            const newCoverUrl = this.quickArtDataUrl || (this.dom.inputQuickArtUrl ? this.dom.inputQuickArtUrl.value.trim() : "");

            if (!newCoverUrl) {
                this.showToast("⚠️ Please pick an image from gallery or enter an image URL");
                return;
            }

            this.showToast("Updating artwork...");

            if (type === "album") {
                // Update all songs in this album
                const targetSongs = this.songs.filter(s => (s.album || "").trim().toLowerCase() === albumName.toLowerCase());
                let savedCover = newCoverUrl;

                for (const s of targetSongs) {
                    try {
                        const covRes = await fetch("/api/songs/update", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                id: s.id,
                                coverBase64: newCoverUrl.startsWith("data:image") ? newCoverUrl : null,
                                coverUrl: newCoverUrl
                            })
                        });
                        if (covRes.ok) {
                            const covData = await covRes.json();
                            if (covData.song && covData.song.coverUrl) {
                                savedCover = covData.song.coverUrl;
                                s.coverUrl = savedCover;
                            }
                        }
                    } catch (e) { }

                    if (this.isCloudConnected && this.db) {
                        try { await this.db.collection("songs").doc(s.id).update({ coverUrl: savedCover, updatedAt: Date.now() }); } catch (e) { }
                    }
                }
                this.showToast(`✓ Updated artwork for ${targetSongs.length} songs in ${albumName}`);
                this.renderAlbumArtworks();
                this.renderSongCards();
            } else {
                // Single song
                const syncAlbum = this.dom.chkQuickArtSyncAlbum && this.dom.chkQuickArtSyncAlbum.checked && albumName;
                const song = this.songs.find(s => s.id === targetId);
                let savedUrl = newCoverUrl;

                try {
                    const covRes = await fetch("/api/songs/update", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            id: targetId,
                            coverBase64: newCoverUrl.startsWith("data:image") ? newCoverUrl : null,
                            coverUrl: newCoverUrl
                        })
                    });
                    if (covRes.ok) {
                        const covData = await covRes.json();
                        if (covData.song && covData.song.coverUrl) {
                            savedUrl = covData.song.coverUrl;
                        }
                    }
                } catch (e) { }

                if (song) song.coverUrl = savedUrl;

                if (this.isCloudConnected && this.db) {
                    try { await this.db.collection("songs").doc(targetId).update({ coverUrl: savedUrl, updatedAt: Date.now() }); } catch (e) { }
                }

                if (syncAlbum) {
                    const siblingSongs = this.songs.filter(s => (s.album || "").trim().toLowerCase() === albumName.toLowerCase() && s.id !== targetId);
                    for (const sib of siblingSongs) {
                        sib.coverUrl = savedUrl;
                        try {
                            await fetch("/api/songs/update", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: sib.id, coverUrl: savedUrl })
                            });
                        } catch (e) { }
                        if (this.isCloudConnected && this.db) {
                            try { await this.db.collection("songs").doc(sib.id).update({ coverUrl: savedUrl, updatedAt: Date.now() }); } catch (e) { }
                        }
                    }
                    this.showToast(`✓ Cover updated for song & all tracks in ${albumName}`);
                } else {
                    this.showToast("✓ Cover updated for song");
                }
                this.renderSongCards();
                this.renderAlbumArtworks();
            }

            this.closeQuickArtModal();
        }

        // =========================================================================
        // 1-CLICK MIGRATION: LOCAL SONGS TO FIRESTORE
        // =========================================================================
        async migrateLocalSongsToFirestore() {
            if (!this.db) {
                this.showToast("⚠️ Firestore is not connected");
                return;
            }

            this.showToast("Fetching local library songs...");
            let songsToMigrate = [];

            try {
                const res = await fetch("data/library.json");
                if (res.ok) {
                    songsToMigrate = await res.json();
                }
            } catch (e) { }

            if (!songsToMigrate || songsToMigrate.length === 0) {
                this.showToast("⚠️ No local songs found in data/library.json");
                return;
            }

            this.showToast(`Migrating ${songsToMigrate.length} songs to Firestore...`);

            try {
                const batch = this.db.batch();
                songsToMigrate.forEach(song => {
                    const docRef = this.db.collection("songs").doc(song.id);
                    batch.set(docRef, song, { merge: true });
                });

                await batch.commit();
                this.showToast(`🎉 Successfully migrated ${songsToMigrate.length} songs to Firestore!`);
            } catch (err) {
                console.error("Migration error:", err);
                this.showToast("Migration failed: " + err.message);
            }
        }

        // =========================================================================
        // AUDIO PREVIEW PLAYER
        // =========================================================================
        initAudioPreview() {
            this.previewAudio = document.getElementById("adminAudioPreview") || new Audio();
            this.previewAudio.addEventListener("play", () => this.updatePreviewUiState(true));
            this.previewAudio.addEventListener("pause", () => this.updatePreviewUiState(false));
            this.previewAudio.addEventListener("ended", () => {
                this.updatePreviewUiState(false);
                this.currentlyPlayingId = null;
                this.renderSongCards();
            });
        }

        togglePreviewSong(song) {
            if (this.currentlyPlayingId === song.id && !this.previewAudio.paused) {
                this.previewAudio.pause();
                return;
            }

            this.currentlyPlayingId = song.id;
            this.previewAudio.src = song.audioUrl;
            this.previewAudio.play().catch(e => {
                console.warn("Autoplay blocked or invalid audio URL:", e);
                this.showToast("⚠️ Unable to play audio URL");
            });

            // Update mini player bar
            if (this.dom.adminMiniPreview) {
                this.dom.adminMiniPreview.classList.add("active");
            }
            if (this.dom.previewCoverImg) {
                this.dom.previewCoverImg.src = song.coverUrl || "icons/icon-192.png";
            }
            if (this.dom.previewTitle) {
                this.dom.previewTitle.textContent = song.title || "Untitled";
            }
            if (this.dom.previewArtist) {
                this.dom.previewArtist.textContent = song.artist || "Unknown Artist";
            }

            this.renderSongCards();
        }

        updatePreviewUiState(isPlaying) {
            if (this.dom.btnPreviewToggle) {
                this.dom.btnPreviewToggle.textContent = isPlaying ? "⏸" : "▶";
            }
        }

        closePreviewPlayer() {
            if (this.previewAudio) {
                this.previewAudio.pause();
            }
            this.currentlyPlayingId = null;
            if (this.dom.adminMiniPreview) {
                this.dom.adminMiniPreview.classList.remove("active");
            }
            this.renderSongCards();
        }

        // =========================================================================
        // EVENT BINDINGS & NAVIGATION
        // =========================================================================
        bindEvents() {
            // Bottom navigation tabs
            this.dom.bottomNavItems.forEach(item => {
                item.addEventListener("click", () => {
                    const tab = item.dataset.tab;
                    if (tab) this.switchTab(tab);
                });
            });

            // Header Refresh
            if (this.dom.btnSyncRefresh) {
                this.dom.btnSyncRefresh.addEventListener("click", async () => {
                    this.showToast("Syncing library & design...");
                    await this.fetchLocalSongs();
                    await this.loadInitialBanners();
                    await this.loadInitialAds();
                    if (this.isCloudConnected && this.db) {
                        this.listenToCloudSongs();
                    }
                    this.showToast("✓ Synced with Server");
                });
            }

            // Search input
            if (this.dom.songSearchInput) {
                this.dom.songSearchInput.addEventListener("input", (e) => {
                    this.searchQuery = (e.target.value || "").trim();
                    this.renderSongCards();
                });
            }

            // Category filter chips
            this.dom.categoryChips.forEach(chip => {
                chip.addEventListener("click", () => {
                    this.dom.categoryChips.forEach(c => c.classList.remove("active"));
                    chip.classList.add("active");
                    this.selectedCategory = chip.dataset.genre || "all";
                    this.renderSongCards();
                });
            });

            // Add Song Dropzones
            if (this.dom.audioDropzone && this.dom.audioFileInput) {
                this.dom.audioDropzone.addEventListener("click", () => this.dom.audioFileInput.click());
                this.dom.audioFileInput.addEventListener("change", (e) => {
                    if (e.target.files && e.target.files[0]) {
                        this.handleAudioFileSelect(e.target.files[0]);
                    }
                });
            }

            if (this.dom.coverDropzone && this.dom.coverFileInput) {
                this.dom.coverDropzone.addEventListener("click", () => this.dom.coverFileInput.click());
                this.dom.coverFileInput.addEventListener("change", (e) => {
                    if (e.target.files && e.target.files[0]) {
                        this.handleCoverFileSelect(e.target.files[0]);
                    }
                });
            }

            if (this.dom.btnRemoveCoverPreview) {
                this.dom.btnRemoveCoverPreview.addEventListener("click", () => this.clearCoverPreview());
            }

            // Add Song Form Submit
            if (this.dom.addSongForm) {
                this.dom.addSongForm.addEventListener("submit", (e) => {
                    e.preventDefault();
                    this.submitNewSong();
                });
            }

            // Banners View Tabs & Design Subtabs
            this.initDesignSubTabs();

            this.dom.bannerLangTabs.forEach(chip => {
                chip.addEventListener("click", () => {
                    this.dom.bannerLangTabs.forEach(c => c.classList.remove("active"));
                    chip.classList.add("active");
                    this.populateBannerForm(chip.dataset.bannerKey || "all");
                });
            });

            // Live banner preview inputs
            ["bannerTagInput", "bannerTitleInput", "bannerSubtitleInput", "bannerBgUrlInput", "heroCoverUrlInput"].forEach(id => {
                const el = this.dom[id];
                if (el) el.addEventListener("input", () => this.updateBannerLivePreview());
            });

            if (this.dom.heroStylePresetSelect) {
                this.dom.heroStylePresetSelect.addEventListener("change", () => this.updateBannerLivePreview());
            }

            // Hero Cover Artwork Dropzone
            if (this.dom.heroCoverDropzone && this.dom.heroCoverFileInput) {
                this.dom.heroCoverDropzone.addEventListener("click", () => this.dom.heroCoverFileInput.click());
                this.dom.heroCoverFileInput.addEventListener("change", async (e) => {
                    if (e.target.files && e.target.files[0]) {
                        try {
                            const b64 = await this.compressImage(e.target.files[0], 600, 600, 0.85);
                            this.selectedHeroCoverDataUrl = b64;
                            if (this.dom.heroCoverDropzoneText) this.dom.heroCoverDropzoneText.textContent = "✓ Image Selected (" + e.target.files[0].name + ")";
                            this.updateBannerLivePreview();
                        } catch (err) { }
                    }
                });
            }

            // Hero Background Wallpaper Dropzone
            if (this.dom.heroBgDropzone && this.dom.heroBgFileInput) {
                this.dom.heroBgDropzone.addEventListener("click", () => this.dom.heroBgFileInput.click());
                this.dom.heroBgFileInput.addEventListener("change", async (e) => {
                    if (e.target.files && e.target.files[0]) {
                        try {
                            const b64 = await this.compressImage(e.target.files[0], 900, 500, 0.85);
                            this.selectedHeroBgDataUrl = b64;
                            if (this.dom.heroBgDropzoneText) this.dom.heroBgDropzoneText.textContent = "✓ Wallpaper Selected";
                            this.updateBannerLivePreview();
                        } catch (err) { }
                    }
                });
            }
            if (this.dom.btnRemoveHeroBg) {
                this.dom.btnRemoveHeroBg.addEventListener("click", () => {
                    this.selectedHeroBgDataUrl = null;
                    if (this.dom.bannerBgUrlInput) this.dom.bannerBgUrlInput.value = "";
                    if (this.dom.heroBgDropzoneText) this.dom.heroBgDropzoneText.textContent = "Choose Background Wallpaper";
                    this.updateBannerLivePreview();
                });
            }

            if (this.dom.btnSaveBanner) {
                this.dom.btnSaveBanner.addEventListener("click", () => this.saveBannerToCloud());
            }

            // --- AD SLIDER CAROUSEL EVENTS ---
            if (this.dom.adImgDropzone && this.dom.adFileInput) {
                this.dom.adImgDropzone.addEventListener("click", () => this.dom.adFileInput.click());
                this.dom.adFileInput.addEventListener("change", async (e) => {
                    if (e.target.files && e.target.files[0]) {
                        try {
                            const b64 = await this.compressImage(e.target.files[0], 400, 400, 0.85);
                            this.selectedAdImgDataUrl = b64;
                            if (this.dom.adDropzoneText) this.dom.adDropzoneText.textContent = "✓ Image Selected (" + e.target.files[0].name + ")";
                            this.updateAdLivePreview();
                        } catch (err) { }
                    }
                });
            }
            ["inputAdBadge", "inputAdTitle", "inputAdSubtitle", "inputAdBtnText", "adImgUrlInput"].forEach(id => {
                const el = this.dom[id];
                if (el) el.addEventListener("input", () => this.updateAdLivePreview());
            });
            if (this.dom.btnSaveAdSlide) {
                this.dom.btnSaveAdSlide.addEventListener("click", () => this.saveAdSlide());
            }
            if (this.dom.btnCancelEditAd) {
                this.dom.btnCancelEditAd.addEventListener("click", () => this.resetAdForm());
            }

            // --- QUICK ARTWORK MODAL EVENTS ---
            if (this.dom.btnQuickArtClose) {
                this.dom.btnQuickArtClose.addEventListener("click", () => this.closeQuickArtModal());
            }
            if (this.dom.quickArtDropzone && this.dom.quickArtFileInput) {
                this.dom.quickArtDropzone.addEventListener("click", () => this.dom.quickArtFileInput.click());
                this.dom.quickArtFileInput.addEventListener("change", async (e) => {
                    if (e.target.files && e.target.files[0]) {
                        try {
                            const b64 = await this.compressImage(e.target.files[0], 500, 500, 0.85);
                            this.quickArtDataUrl = b64;
                            if (this.dom.quickArtCurrentThumb) this.dom.quickArtCurrentThumb.src = b64;
                            if (this.dom.quickArtDropzoneText) this.dom.quickArtDropzoneText.textContent = "✓ New Artwork Selected";
                            this.showToast("✓ Artwork ready to save");
                        } catch (err) { }
                    }
                });
            }
            if (this.dom.inputQuickArtUrl) {
                this.dom.inputQuickArtUrl.addEventListener("input", (e) => {
                    const u = e.target.value.trim();
                    if (u && this.dom.quickArtCurrentThumb) this.dom.quickArtCurrentThumb.src = u;
                });
            }
            if (this.dom.btnSaveQuickArt) {
                this.dom.btnSaveQuickArt.addEventListener("click", () => this.saveQuickArt());
            }

            // Migration button
            if (this.dom.btnMigrateLocalSongs) {
                this.dom.btnMigrateLocalSongs.addEventListener("click", () => this.migrateLocalSongsToFirestore());
            }

            // Save custom Firebase config
            if (this.dom.btnSaveFirebaseConfig) {
                this.dom.btnSaveFirebaseConfig.addEventListener("click", () => {
                    const cfg = {
                        projectId: this.dom.cfgProjectId.value.trim(),
                        apiKey: this.dom.cfgApiKey.value.trim(),
                        storageBucket: this.dom.cfgStorageBucket.value.trim()
                    };
                    localStorage.setItem("sangeet_firebase_config", JSON.stringify(cfg));
                    this.showToast("✓ Config saved! Reconnecting...");
                    setTimeout(() => location.reload(), 1000);
                });
            }

            // Edit Modal
            if (this.dom.btnEditModalClose) this.dom.btnEditModalClose.addEventListener("click", () => this.closeEditModal());
            if (this.dom.btnCancelEdit) this.dom.btnCancelEdit.addEventListener("click", () => this.closeEditModal());
            if (this.dom.editSongForm) {
                this.dom.editSongForm.addEventListener("submit", (e) => {
                    e.preventDefault();
                    this.saveEditSong();
                });
            }
            if (this.dom.btnEditChooseCover && this.dom.editCoverFileInput) {
                this.dom.btnEditChooseCover.addEventListener("click", () => this.dom.editCoverFileInput.click());
                this.dom.editCoverFileInput.addEventListener("change", async (e) => {
                    if (e.target.files && e.target.files[0]) {
                        try {
                            const b64 = await this.compressImage(e.target.files[0], 500, 500, 0.85);
                            this.editCoverDataUrl = b64;
                            this.dom.editSongCoverUrl.value = "Selected new photo from device";
                            this.showToast("✓ New artwork selected");
                        } catch (err) { }
                    }
                });
            }

            // Preview Player
            if (this.dom.btnPreviewToggle) {
                this.dom.btnPreviewToggle.addEventListener("click", () => {
                    if (!this.previewAudio) return;
                    if (this.previewAudio.paused) this.previewAudio.play();
                    else this.previewAudio.pause();
                });
            }
            if (this.dom.btnPreviewClose) {
                this.dom.btnPreviewClose.addEventListener("click", () => this.closePreviewPlayer());
            }
        }

        switchTab(tabId) {
            this.activeTab = tabId;

            // Toggle panels
            this.dom.viewPanels.forEach(panel => {
                if (panel.id === tabId) {
                    panel.classList.add("active");
                } else {
                    panel.classList.remove("active");
                }
            });

            // Toggle bottom nav icons
            this.dom.bottomNavItems.forEach(item => {
                if (item.dataset.tab === tabId) {
                    item.classList.add("active");
                } else {
                    item.classList.remove("active");
                }
            });

            // Scroll to top
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        // =========================================================================
        // UTILITIES
        // =========================================================================
        showToast(message) {
            const toast = this.dom.adminToast;
            if (!toast) return;
            toast.textContent = message;
            toast.classList.add("show");
            clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => {
                toast.classList.remove("show");
            }, 2500);
        }

        formatDuration(seconds) {
            if (!seconds || isNaN(seconds)) return "0:00";
            const mins = Math.floor(seconds / 60);
            const secs = Math.floor(seconds % 60);
            return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
        }

        escapeHtml(str) {
            if (!str) return "";
            return String(str)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }
    }

    // Launch Studio when DOM is ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            window.mobileAdminStudio = new MobileAdminStudio();
        });
    } else {
        window.mobileAdminStudio = new MobileAdminStudio();
    }
})();
