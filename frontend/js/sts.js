const API_URL = '';

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) { window.location.href = 'auth.html'; return; }
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = 'index.html';
    });

    const sourceDropZone = document.getElementById('source-drop-zone');
    const sourceFileInput = document.getElementById('source-audio-upload');
    const sourceFileNameDisplay = document.getElementById('source-file-name');

    const refDropZone = document.getElementById('reference-drop-zone');
    const refFileInput = document.getElementById('reference-audio-upload');
    const refFileNameDisplay = document.getElementById('reference-file-name');

    const convertBtn = document.getElementById('convert-btn');
    const loadingSection = document.getElementById('loading-section');
    const resultSection = document.getElementById('result-section');
    const audioPlayback = document.getElementById('audio-playback');
    const downloadBtn = document.getElementById('download-btn');

    const orbCanvas = document.getElementById('orb-canvas');
    let orbViz = null;
    const playPauseBtn = document.getElementById('play-pause-btn');
    const playIcon = document.getElementById('play-icon');
    const pauseIcon = document.getElementById('pause-icon');
    const seekBar = document.getElementById('seek-bar');
    const timeDisplay = document.getElementById('time-display');

    let sourceFile = null;
    let refFile = null;

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function checkReady() { convertBtn.disabled = !(sourceFile && refFile); }

    function setupDropZone(dropZone, fileInput, displayElement, isSource) {
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) handleFileSelection(e.dataTransfer.files[0], displayElement, dropZone, isSource);
        });
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) handleFileSelection(e.target.files[0], displayElement, dropZone, isSource);
        });
    }

    function handleFileSelection(file, displayElement, dropZone, isSource) {
        if (!file.type.startsWith('audio/')) { showToast('Please upload an audio file', 'warning'); return; }
        
        displayElement.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg> ${file.name}`;
        dropZone.classList.add('has-file');
        
        const playerId = isSource ? 'source-audio-player' : 'reference-audio-player';
        const player = document.getElementById(playerId);
        if (player) {
            player.src = URL.createObjectURL(file);
            player.style.display = 'block';
        }
        
        if (isSource) sourceFile = file; else refFile = file;
        checkReady();
    }

    setupDropZone(sourceDropZone, sourceFileInput, sourceFileNameDisplay, true);
    setupDropZone(refDropZone, refFileInput, refFileNameDisplay, false);

    audioPlayback.addEventListener('timeupdate', () => {
        if (audioPlayback.duration) {
            seekBar.value = (audioPlayback.currentTime / audioPlayback.duration) * 100;
            timeDisplay.textContent = `${formatTime(audioPlayback.currentTime)} / ${formatTime(audioPlayback.duration)}`;
        }
    });

    audioPlayback.addEventListener('ended', () => {
        playIcon.style.display = ''; pauseIcon.style.display = 'none';
        if (orbViz) orbViz.pause();
    });

    playPauseBtn.addEventListener('click', () => {
        if (audioPlayback.paused) {
            audioPlayback.play(); playIcon.style.display = 'none'; pauseIcon.style.display = '';
            if (orbViz) orbViz.play();
        } else {
            audioPlayback.pause(); playIcon.style.display = ''; pauseIcon.style.display = 'none';
            if (orbViz) orbViz.pause();
        }
    });

    seekBar.addEventListener('input', () => {
        if (audioPlayback.duration) audioPlayback.currentTime = (seekBar.value / 100) * audioPlayback.duration;
    });

    convertBtn.addEventListener('click', async () => {
        if (!sourceFile || !refFile) return;

        const formData = new FormData();
        formData.append('source_audio', sourceFile);
        formData.append('reference_audio', refFile);

        try {
            convertBtn.disabled = true;
            convertBtn.innerHTML = '<div class="spinner-orb" style="width:20px;height:20px;margin:0;"></div> Cloning Voice...';
            loadingSection.classList.add('active');
            resultSection.classList.remove('active');
            resultSection.style.display = 'none';

            const response = await fetch(`${API_URL}/sts/`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (!response.ok) throw new Error('Failed to clone voice');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            
            audioPlayback.src = url;
            downloadBtn.href = url;
            downloadBtn.download = `voice_lab_${new Date().getTime()}.wav`;
            
            resultSection.style.display = '';
            requestAnimationFrame(() => resultSection.classList.add('active'));

            if (orbViz) orbViz.destroy();
            orbViz = new OrbVisualizer(orbCanvas, audioPlayback);

            playIcon.style.display = ''; pauseIcon.style.display = 'none';
            seekBar.value = 0; timeDisplay.textContent = '0:00 / 0:00';
            showToast('Voice cloned successfully!', 'success');

        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg> Clone Voice`;
            loadingSection.classList.remove('active');
            checkReady();
        }
    });
});
