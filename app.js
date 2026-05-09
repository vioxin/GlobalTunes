document.addEventListener('DOMContentLoaded', () => {
    const API_BASE = 'https://de1.api.radio-browser.info/json';
    
    // Elements
    const stationsGrid = document.getElementById('stationsGrid');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const currentCategoryTitle = document.getElementById('currentCategoryTitle');
    const searchInput = document.getElementById('searchInput');
    const genreItems = document.querySelectorAll('#genreList li');
    const countryItems = document.querySelectorAll('#countryList li');
    
    // Player Elements
    const audioPlayer = document.getElementById('audioPlayer');
    const playBtn = document.getElementById('playBtn');
    const playIcon = playBtn.querySelector('i');
    const nowPlayingName = document.getElementById('nowPlayingName');
    const nowPlayingTags = document.getElementById('nowPlayingTags');
    const nowPlayingIcon = document.getElementById('nowPlayingIcon');
    const volumeSlider = document.getElementById('volumeSlider');
    const visualizer = document.getElementById('visualizer');

    let currentStation = null;
    let isPlaying = false;

    // Initialize
    fetchStationsByTag('pop');

    // Event Listeners
    genreItems.forEach(item => {
        item.addEventListener('click', (e) => {
            clearActiveSidebar();
            e.target.classList.add('active');
            const genre = e.target.dataset.genre;
            currentCategoryTitle.textContent = `Discover ${genre.charAt(0).toUpperCase() + genre.slice(1)}`;
            fetchStationsByTag(genre);
        });
    });

    countryItems.forEach(item => {
        item.addEventListener('click', (e) => {
            clearActiveSidebar();
            e.target.classList.add('active');
            const countryCode = e.target.dataset.country;
            const countryName = e.target.textContent;
            currentCategoryTitle.textContent = `Top in ${countryName}`;
            fetchStationsByCountry(countryCode);
        });
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query) {
                clearActiveSidebar();
                currentCategoryTitle.textContent = `Search: ${query}`;
                fetchStationsBySearch(query);
            }
        }
    });

    playBtn.addEventListener('click', togglePlay);
    
    volumeSlider.addEventListener('input', (e) => {
        audioPlayer.volume = e.target.value;
    });

    // Player Logic
    function togglePlay() {
        if (!currentStation) return;

        if (isPlaying) {
            audioPlayer.pause();
            isPlaying = false;
            playIcon.className = 'fa-solid fa-play';
            visualizer.classList.remove('active');
        } else {
            audioPlayer.play().catch(e => {
                console.error("Playback failed", e);
                alert("Failed to play this station. It might be offline.");
            });
            isPlaying = true;
            playIcon.className = 'fa-solid fa-pause';
            visualizer.classList.add('active');
        }
    }

    function playStation(station) {
        currentStation = station;
        
        // Update UI
        nowPlayingName.textContent = station.name;
        nowPlayingTags.textContent = station.tags ? station.tags.split(',').slice(0, 2).join(', ') : (station.country || 'Unknown');
        
        if (station.favicon) {
            nowPlayingIcon.innerHTML = `<img src="${station.favicon}" alt="icon" onerror="this.onerror=null; this.parentNode.innerHTML='<i class=\\'fa-solid fa-music\\'></i>';">`;
        } else {
            nowPlayingIcon.innerHTML = '<i class="fa-solid fa-music"></i>';
        }

        playBtn.disabled = false;
        
        // Ensure stream URL is valid for browser
        let streamUrl = station.url_resolved || station.url;
        
        // Set Audio source
        audioPlayer.src = streamUrl;
        audioPlayer.volume = volumeSlider.value;
        
        // Play
        isPlaying = false; // reset state before calling togglePlay
        togglePlay();
    }

    // API Calls
    async function fetchStationsByTag(tag) {
        showLoading(true);
        try {
            // Get highest bitrate stations for quality
            const res = await fetch(`${API_BASE}/stations/bytag/${tag}?limit=30&order=clickcount&reverse=true&hidebroken=true`);
            const data = await res.json();
            renderStations(data);
        } catch (err) {
            console.error("Failed to fetch stations", err);
            stationsGrid.innerHTML = '<p class="error-msg" style="grid-column: 1/-1; text-align: center; color: #94a3b8;">Failed to load stations. Please try again.</p>';
        } finally {
            showLoading(false);
        }
    }

    async function fetchStationsByCountry(countrycode) {
        showLoading(true);
        try {
            const res = await fetch(`${API_BASE}/stations/bycountrycodeexact/${countrycode}?limit=30&order=clickcount&reverse=true&hidebroken=true`);
            const data = await res.json();
            renderStations(data);
        } catch (err) {
            console.error("Failed to fetch stations", err);
            stationsGrid.innerHTML = '<p class="error-msg" style="grid-column: 1/-1; text-align: center; color: #94a3b8;">Failed to load stations. Please try again.</p>';
        } finally {
            showLoading(false);
        }
    }

    async function fetchStationsBySearch(query) {
        showLoading(true);
        try {
            const res = await fetch(`${API_BASE}/stations/search?name=${encodeURIComponent(query)}&limit=30&order=clickcount&reverse=true&hidebroken=true`);
            const data = await res.json();
            renderStations(data);
        } catch (err) {
            console.error("Failed to fetch stations", err);
        } finally {
            showLoading(false);
        }
    }

    // Rendering
    function renderStations(stations) {
        stationsGrid.innerHTML = '';
        
        if (stations.length === 0) {
            stationsGrid.innerHTML = '<p class="error-msg" style="grid-column: 1/-1; text-align: center; color: #94a3b8;">No stations found.</p>';
            return;
        }

        stations.forEach(station => {
            const card = document.createElement('div');
            card.className = 'station-card';
            
            const bitrateStr = station.bitrate ? `<span style="position:absolute; top: 10px; right: 10px; font-size: 0.7rem; background: rgba(0,0,0,0.5); padding: 2px 6px; border-radius: 10px; z-index: 2;">${station.bitrate} kbps</span>` : '';
            
            let iconHtml = '<div class="station-icon-wrapper"><i class="fa-solid fa-radio"></i></div>';
            if (station.favicon) {
                // Add error handler for broken favicons
                iconHtml = `<img src="${station.favicon}" alt="${station.name}" onerror="this.onerror=null; this.outerHTML='<div class=\\'station-icon-wrapper\\'><i class=\\'fa-solid fa-radio\\'></i></div>';">`;
            }

            const tagsStr = station.tags ? station.tags.split(',').slice(0, 3).join(', ') : (station.country || 'Unknown');

            card.innerHTML = `
                ${bitrateStr}
                ${iconHtml}
                <div class="station-info">
                    <h4 title="${station.name}">${station.name}</h4>
                    <p title="${tagsStr}">${tagsStr}</p>
                </div>
                <div class="play-overlay">
                    <i class="fa-solid fa-play"></i>
                </div>
            `;

            card.addEventListener('click', () => playStation(station));
            stationsGrid.appendChild(card);
        });
    }

    // Utils
    function showLoading(show) {
        if (show) {
            loadingSpinner.classList.add('active');
            stationsGrid.style.opacity = '0.5';
        } else {
            loadingSpinner.classList.remove('active');
            stationsGrid.style.opacity = '1';
        }
    }

    function clearActiveSidebar() {
        genreItems.forEach(item => item.classList.remove('active'));
        countryItems.forEach(item => item.classList.remove('active'));
    }

    // Audio Error Handling
    audioPlayer.addEventListener('error', (e) => {
        console.error("Audio player error", e);
        isPlaying = false;
        playIcon.className = 'fa-solid fa-play';
        visualizer.classList.remove('active');
        nowPlayingTags.textContent = "Error: Stream unavailable";
        nowPlayingTags.style.color = "var(--accent)";
    });
});
