// ============ YOUTUBE API KEY ============
const API_KEY = 'AIzaSyDDHlibj8JSctlyrGMviAh9FadD71DII84'; // GANTI DENGAN API KEY KAMU

// ============ APP STATE ============
let currentSong = null;
let currentPlaylist = [];
let currentPlaylistIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false;
let likedSongs = JSON.parse(localStorage.getItem('vex_liked') || '[]');
let userPlaylists = JSON.parse(localStorage.getItem('vex_playlists') || '[]');
let allSongs = [];

// ============ AUDIO ELEMENT ============
const audio = new Audio();

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    renderPlaylists();
    renderLikedSongs();
    updateStats();
    setupAudioEvents();
    loadTrendingSongs();
});

// ============ LOAD LAGU DARI YOUTUBE ============
async function loadTrendingSongs() {
    const queries = [
        'top hits 2026',
        'viral songs 2026',
        'billboard hot 100',
        'lagu populer 2026'
    ];
    
    try {
        const promises = queries.map(q => searchYouTube(q));
        const results = await Promise.all(promises);
        
        allSongs = results.flat().filter((song, i, self) => 
            i === self.findIndex(s => s.id === song.id)
        );
        
        if(allSongs.length > 0) {
            renderHomePage();
            updateStats();
        }
    } catch (error) {
        console.error('API Error:', error);
    }
}

async function searchYouTube(query) {
    try {
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=15&q=${encodeURIComponent(query)}&type=video&videoCategoryId=10&key=${API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if(!data.items) return [];
        
        return data.items.map(item => ({
            id: item.id.videoId,
            videoId: item.id.videoId,
            title: item.snippet.title,
            artist: item.snippet.channelTitle,
            thumbnail: item.snippet.thumbnails.medium.url,
            audioUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`
        }));
    } catch (error) {
        return [];
    }
}

// ============ RENDER HOME ============
function renderHomePage() {
    if(allSongs.length === 0) return;
    
    const trendingGrid = document.getElementById('trending-grid');
    trendingGrid.innerHTML = allSongs.slice(0, 8).map(song => createSongCard(song)).join('');
    
    const newReleasesGrid = document.getElementById('new-releases-grid');
    newReleasesGrid.innerHTML = allSongs.slice(8, 16).map(song => createSongCard(song)).join('');
    
    const indonesiaGrid = document.getElementById('indonesia-grid');
    indonesiaGrid.innerHTML = allSongs.slice(0, 8).map(song => createSongCard(song)).join('');
    
    attachCardEvents();
}

function createSongCard(song) {
    return `
        <div class="song-card" data-id="${song.id}" data-video-id="${song.videoId}">
            <div class="song-card-img">
                <img src="${song.thumbnail}" alt="${song.title}" loading="lazy">
            </div>
            <h4>${song.title.length > 25 ? song.title.substring(0, 25) + '...' : song.title}</h4>
            <p>${song.artist.length > 20 ? song.artist.substring(0, 20) + '...' : song.artist}</p>
        </div>
    `;
}

function attachCardEvents() {
    document.querySelectorAll('.song-card').forEach(card => {
        card.removeEventListener('click', card.clickHandler);
        
        const handler = () => {
            const videoId = card.dataset.videoId;
            const song = allSongs.find(s => s.videoId === videoId);
            if(song) playSong(song);
        };
        
        card.clickHandler = handler;
        card.addEventListener('click', handler);
    });
}

// ============ PLAYER FUNCTIONS ============
function playSong(song, playlist = null, index = 0) {
    if(!song || !song.videoId) return;
    
    currentSong = song;
    currentPlaylist = playlist || allSongs.filter(s => s.videoId);
    currentPlaylistIndex = index;
    
    document.getElementById('current-song-title').textContent = song.title;
    document.getElementById('current-song-artist').textContent = song.artist;
    document.getElementById('player-thumb-img').src = song.thumbnail;
    
    const isLiked = likedSongs.some(s => s.id === song.id);
    document.getElementById('like-btn').innerHTML = isLiked ? 
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="#7c3aed" stroke="#7c3aed" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>' : 
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>';
    
    audio.src = song.audioUrl;
    
    audio.play().then(() => {
        isPlaying = true;
        document.getElementById('play-pause-btn').innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
            </svg>
        `;
    }).catch(e => {
        console.log('Auto-play error:', e);
    });
}

function togglePlayPause() {
    if(!currentSong) {
        if(allSongs.length > 0) {
            playSong(allSongs[0]);
        }
        return;
    }
    
    if(isPlaying) {
        audio.pause();
        isPlaying = false;
        document.getElementById('play-pause-btn').innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
        `;
    } else {
        audio.play();
        isPlaying = true;
        document.getElementById('play-pause-btn').innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
            </svg>
        `;
    }
}

function playPrevious() {
    if(currentPlaylist.length === 0) return;
    
    if(isShuffle) {
        currentPlaylistIndex = Math.floor(Math.random() * currentPlaylist.length);
    } else {
        currentPlaylistIndex = (currentPlaylistIndex - 1 + currentPlaylist.length) % currentPlaylist.length;
    }
    
    playSong(currentPlaylist[currentPlaylistIndex], currentPlaylist, currentPlaylistIndex);
}

function playNext() {
    if(currentPlaylist.length === 0) return;
    
    if(isShuffle) {
        currentPlaylistIndex = Math.floor(Math.random() * currentPlaylist.length);
    } else {
        currentPlaylistIndex = (currentPlaylistIndex + 1) % currentPlaylist.length;
    }
    
    playSong(currentPlaylist[currentPlaylistIndex], currentPlaylist, currentPlaylistIndex);
}

function toggleShuffle() {
    isShuffle = !isShuffle;
    const btn = document.getElementById('shuffle-btn');
    btn.style.color = isShuffle ? '#7c3aed' : 'white';
}

function toggleRepeat() {
    isRepeat = !isRepeat;
    const btn = document.getElementById('repeat-btn');
    btn.style.color = isRepeat ? '#7c3aed' : 'white';
}

// ============ SEARCH ============
async function handleSearch(e) {
    const query = e.target.value.toLowerCase();
    const clearBtn = document.getElementById('clear-search');
    
    if(query.length > 0) {
        clearBtn.style.display = 'block';
        
        let results = allSongs.filter(song => 
            song.title.toLowerCase().includes(query) || 
            song.artist.toLowerCase().includes(query)
        );
        
        if(results.length === 0) {
            const searchResults = document.getElementById('search-results');
            searchResults.innerHTML = '<div class="loading-skeleton">Mencari lagu...</div>';
            
            const ytResults = await searchYouTube(query);
            results = ytResults;
        }
        
        displaySearchResults(results);
    } else {
        clearBtn.style.display = 'none';
        document.getElementById('search-empty').style.display = 'block';
        document.getElementById('search-results').innerHTML = '';
    }
}

function displaySearchResults(results) {
    const resultsContainer = document.getElementById('search-results');
    const emptyState = document.getElementById('search-empty');
    
    if(results.length === 0) {
        resultsContainer.innerHTML = '';
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        resultsContainer.innerHTML = results.map(song => createSongCard(song)).join('');
        
        document.querySelectorAll('#search-results .song-card').forEach(card => {
            const handler = () => {
                const videoId = card.dataset.videoId;
                const song = results.find(s => s.videoId === videoId);
                if(song) {
                    playSong(song);
                    if(!allSongs.some(s => s.id === song.id)) {
                        allSongs.push(song);
                    }
                }
            };
            card.removeEventListener('click', card.clickHandler);
            card.clickHandler = handler;
            card.addEventListener('click', handler);
        });
    }
}

// ============ PLAYLIST FUNCTIONS (DENGAN FOTO & HAPUS) ============
function renderPlaylists() {
    const playlistsGrid = document.getElementById('playlists-grid');
    
    if(userPlaylists.length === 0) {
        playlistsGrid.innerHTML = '<div style="text-align:center; padding:40px; color:#666;">Belum ada playlist. Buat playlist baru!</div>';
        return;
    }
    
    playlistsGrid.innerHTML = userPlaylists.map((playlist, idx) => `
        <div class="playlist-card" data-playlist-idx="${idx}">
            <div class="playlist-cover">
                ${playlist.cover ? 
                    `<img src="${playlist.cover}" alt="${playlist.name}">` : 
                    `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                        <line x1="9" y1="9" x2="15" y2="15"></line>
                        <line x1="15" y1="9" x2="9" y2="15"></line>
                    </svg>`
                }
            </div>
            <div class="playlist-info">
                <h4>${playlist.name}</h4>
                <p>${playlist.songs.length} lagu</p>
            </div>
            <div class="playlist-actions">
                <button class="edit-playlist-btn" onclick="editPlaylist(${idx})" title="Edit">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 14.66V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5.34"></path>
                        <polygon points="18 2 22 6 12 16 8 16 8 12 18 2"></polygon>
                    </svg>
                </button>
                <button class="delete-playlist-btn" onclick="deletePlaylist(${idx})" title="Hapus">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
    
    // Event untuk klik playlist (buka playlist)
    document.querySelectorAll('.playlist-card').forEach(card => {
        const idx = card.dataset.playlistIdx;
        card.addEventListener('click', (e) => {
            // Jangan buka playlist kalo klik tombol edit/hapus
            if(e.target.closest('.edit-playlist-btn') || e.target.closest('.delete-playlist-btn')) {
                return;
            }
            openPlaylist(parseInt(idx));
        });
    });
}

function createPlaylist() {
    const name = document.getElementById('playlist-name').value.trim();
    if(!name) return;
    
    // Upload foto playlist
    const coverFile = document.getElementById('playlist-cover').files[0];
    let coverUrl = null;
    
    if(coverFile) {
        coverUrl = URL.createObjectURL(coverFile);
    }
    
    userPlaylists.push({
        id: Date.now(),
        name: name,
        cover: coverUrl,
        songs: []
    });
    
    localStorage.setItem('vex_playlists', JSON.stringify(userPlaylists));
    hideCreatePlaylistModal();
    renderPlaylists();
    updateStats();
}

function editPlaylist(playlistIndex) {
    const playlist = userPlaylists[playlistIndex];
    if(!playlist) return;
    
    const newName = prompt('Edit nama playlist:', playlist.name);
    if(newName && newName.trim()) {
        playlist.name = newName.trim();
        
        // Upload foto baru
        const newCover = prompt('Masukkan URL gambar cover (atau kosongkan untuk tetap):');
        if(newCover && newCover.trim()) {
            playlist.cover = newCover.trim();
        }
        
        localStorage.setItem('vex_playlists', JSON.stringify(userPlaylists));
        renderPlaylists();
        updateStats();
    }
}

function deletePlaylist(playlistIndex) {
    const playlist = userPlaylists[playlistIndex];
    if(!playlist) return;
    
    const confirm = window.confirm(`Hapus playlist "${playlist.name}"?`);
    if(confirm) {
        userPlaylists.splice(playlistIndex, 1);
        localStorage.setItem('vex_playlists', JSON.stringify(userPlaylists));
        renderPlaylists();
        updateStats();
    }
}

function openPlaylist(playlistIndex) {
    const playlist = userPlaylists[playlistIndex];
    if(!playlist) return;
    
    if(playlist.songs.length === 0) {
        alert('Playlist ini masih kosong. Tambahkan lagu dari halaman Beranda atau Cari!');
        return;
    }
    
    // Tampilkan modal detail playlist
    showPlaylistDetail(playlist, playlistIndex);
}

function showPlaylistDetail(playlist, playlistIndex) {
    const modal = document.getElementById('playlist-detail-modal');
    const content = document.getElementById('playlist-detail-content');
    
    content.innerHTML = `
        <div class="playlist-detail-header">
            <div class="playlist-detail-cover">
                ${playlist.cover ? 
                    `<img src="${playlist.cover}" alt="${playlist.name}">` : 
                    `<svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                        <line x1="9" y1="9" x2="15" y2="15"></line>
                        <line x1="15" y1="9" x2="9" y2="15"></line>
                    </svg>`
                }
            </div>
            <div class="playlist-detail-info">
                <h3>${playlist.name}</h3>
                <p>${playlist.songs.length} lagu</p>
                <button class="play-playlist-btn" onclick="playPlaylist(${userPlaylists.indexOf(playlist)})">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    Putar Semua
                </button>
            </div>
        </div>
        <div class="playlist-detail-songs">
            ${playlist.songs.map((song, idx) => `
                <div class="playlist-song-item" onclick="playSongFromPlaylist(${userPlaylists.indexOf(playlist)}, ${idx})">
                    <img src="${song.thumbnail}" alt="${song.title}" width="40" height="40">
                    <div class="playlist-song-info">
                        <h4>${song.title}</h4>
                        <p>${song.artist}</p>
                    </div>
                    <button class="remove-from-playlist-btn" onclick="removeSongFromPlaylist(${userPlaylists.indexOf(playlist)}, '${song.id}')">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
            `).join('')}
        </div>
    `;
    
    modal.classList.add('active');
}

function playPlaylist(playlistIndex) {
    const playlist = userPlaylists[playlistIndex];
    if(playlist && playlist.songs.length > 0) {
        playSong(playlist.songs[0], playlist.songs, 0);
        closePlaylistDetail();
    }
}

function playSongFromPlaylist(playlistIndex, songIndex) {
    const playlist = userPlaylists[playlistIndex];
    if(playlist && playlist.songs[songIndex]) {
        playSong(playlist.songs[songIndex], playlist.songs, songIndex);
        closePlaylistDetail();
    }
}

function removeSongFromPlaylist(playlistIndex, songId) {
    const playlist = userPlaylists[playlistIndex];
    if(playlist) {
        playlist.songs = playlist.songs.filter(s => s.id !== songId);
        localStorage.setItem('vex_playlists', JSON.stringify(userPlaylists));
        renderPlaylists();
        updateStats();
        showPlaylistDetail(playlist, playlistIndex);
    }
}

function closePlaylistDetail() {
    document.getElementById('playlist-detail-modal').classList.remove('active');
}

function addToPlaylist(songId) {
    const song = allSongs.find(s => s.id === songId);
    if(!song) return;
    
    if(userPlaylists.length === 0) {
        alert('Buat playlist dulu!');
        showCreatePlaylistModal();
        return;
    }
    
    // Tampilkan pilihan playlist
    const playlistNames = userPlaylists.map((p, i) => `${i + 1}. ${p.name} (${p.songs.length} lagu)`).join('\n');
    const choice = prompt(`Pilih playlist:\n${playlistNames}\n\nMasukkan nomor playlist:`);
    const index = parseInt(choice) - 1;
    
    if(index >= 0 && index < userPlaylists.length) {
        const playlist = userPlaylists[index];
        if(!playlist.songs.some(s => s.id === song.id)) {
            playlist.songs.push(song);
            localStorage.setItem('vex_playlists', JSON.stringify(userPlaylists));
            alert(`Lagu ditambahkan ke playlist "${playlist.name}"`);
            renderPlaylists();
            updateStats();
        } else {
            alert('Lagu sudah ada di playlist ini!');
        }
    }
}

// ============ LIKED SONGS ============
function toggleLike() {
    if(!currentSong) return;
    
    const index = likedSongs.findIndex(s => s.id === currentSong.id);
    if(index === -1) {
        likedSongs.push(currentSong);
        document.getElementById('like-btn').innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#7c3aed" stroke="#7c3aed" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
        `;
    } else {
        likedSongs.splice(index, 1);
        document.getElementById('like-btn').innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
        `;
    }
    
    localStorage.setItem('vex_liked', JSON.stringify(likedSongs));
    renderLikedSongs();
    updateStats();
}

function renderLikedSongs() {
    const likedSongsList = document.getElementById('liked-songs-list');
    
    if(likedSongs.length === 0) {
        likedSongsList.innerHTML = '<div style="text-align:center; padding:40px; color:#666;">Belum ada lagu yang disukai</div>';
        return;
    }
    
    likedSongsList.innerHTML = likedSongs.map(song => `
        <div class="song-item" data-id="${song.id}" data-video-id="${song.videoId}">
            <div class="song-item-info">
                <div class="song-item-img">
                    <img src="${song.thumbnail}" alt="${song.title}">
                </div>
                <div class="song-item-details">
                    <h4>${song.title}</h4>
                    <p>${song.artist}</p>
                </div>
            </div>
            <div class="song-item-actions">
                <button onclick="removeFromLiked('${song.id}')">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('#liked-songs-list .song-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if(!e.target.closest('.song-item-actions')) {
                const videoId = item.dataset.videoId;
                const song = likedSongs.find(s => s.videoId === videoId);
                if(song) playSong(song);
            }
        });
    });
}

function removeFromLiked(songId) {
    likedSongs = likedSongs.filter(s => s.id !== songId);
    localStorage.setItem('vex_liked', JSON.stringify(likedSongs));
    renderLikedSongs();
    updateStats();
    
    if(currentSong && currentSong.id === songId) {
        document.getElementById('like-btn').innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
        `;
    }
}

// ============ AUDIO EVENTS ============
function setupAudioEvents() {
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', () => {
        if(isRepeat) {
            audio.currentTime = 0;
            audio.play();
        } else {
            playNext();
        }
    });
    audio.addEventListener('loadedmetadata', () => {
        document.getElementById('total-duration').textContent = formatTime(audio.duration);
    });
}

function updateProgress() {
    if(audio.duration) {
        const progress = (audio.currentTime / audio.duration) * 100;
        document.getElementById('progress-bar').value = progress;
        document.getElementById('current-time').textContent = formatTime(audio.currentTime);
    }
}

function seek(e) {
    const seekTime = (e.target.value / 100) * audio.duration;
    audio.currentTime = seekTime;
}

function setVolume(e) {
    audio.volume = parseFloat(e.target.value);
}

function formatTime(seconds) {
    if(isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============ MODALS ============
function showCreatePlaylistModal() {
    document.getElementById('playlist-modal').classList.add('active');
}

function hideCreatePlaylistModal() {
    document.getElementById('playlist-modal').classList.remove('active');
    document.getElementById('playlist-name').value = '';
    document.getElementById('playlist-cover').value = '';
}

function switchView(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`${view}-view`).classList.add('active');
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if(btn.dataset.view === view) btn.classList.add('active');
    });
}

function switchPlaylistTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.tab-btn[data-tab="${tab}"]`).classList.add('active');
    
    document.querySelectorAll('.playlist-section').forEach(section => section.classList.remove('active'));
    document.getElementById(tab).classList.add('active');
}

function updateStats() {
    document.getElementById('total-playlists').textContent = userPlaylists.length;
    document.getElementById('total-liked').textContent = likedSongs.length;
    document.getElementById('total-songs').textContent = allSongs.length;
}

function initEventListeners() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    
    document.getElementById('play-pause-btn').addEventListener('click', togglePlayPause);
    document.getElementById('prev-btn').addEventListener('click', playPrevious);
    document.getElementById('next-btn').addEventListener('click', playNext);
    document.getElementById('shuffle-btn').addEventListener('click', toggleShuffle);
    document.getElementById('repeat-btn').addEventListener('click', toggleRepeat);
    document.getElementById('progress-bar').addEventListener('input', seek);
    document.getElementById('volume-slider').addEventListener('input', setVolume);
    document.getElementById('like-btn').addEventListener('click', toggleLike);
    
    const searchInput = document.getElementById('search-input');
    if(searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
    
    document.getElementById('create-playlist-btn').addEventListener('click', showCreatePlaylistModal);
    document.getElementById('cancel-modal').addEventListener('click', hideCreatePlaylistModal);
    document.getElementById('save-modal').addEventListener('click', createPlaylist);
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchPlaylistTab(btn.dataset.tab));
    });
    
    // Close modal when clicking outside
    document.getElementById('playlist-detail-modal').addEventListener('click', (e) => {
        if(e.target === document.getElementById('playlist-detail-modal')) {
            closePlaylistDetail();
        }
    });
}

// Global functions
window.addToPlaylist = addToPlaylist;
window.removeFromLiked = removeFromLiked;
window.openPlaylist = openPlaylist;
window.playSong = playSong;
window.editPlaylist = editPlaylist;
window.deletePlaylist = deletePlaylist;
window.playPlaylist = playPlaylist;
window.playSongFromPlaylist = playSongFromPlaylist;
window.removeSongFromPlaylist = removeSongFromPlaylist;
window.closePlaylistDetail = closePlaylistDetail;