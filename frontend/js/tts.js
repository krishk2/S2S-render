const API_URL = '';

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) { window.location.href = 'auth.html'; return; }

    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = 'index.html';
    });

    const textInput = document.getElementById('tts-text');
    const charCount = document.getElementById('char-count');
    const generateBtn = document.getElementById('generate-btn');
    const loadingSection = document.getElementById('loading-section');
    const resultSection = document.getElementById('result-section');
    const audioPlayback = document.getElementById('audio-playback');
    const downloadBtn = document.getElementById('download-btn');
    const voiceSelect = document.getElementById('voice-select');

    // Orb visualizer
    const orbCanvas = document.getElementById('orb-canvas');
    let orbViz = null;
    const playPauseBtn = document.getElementById('play-pause-btn');
    const playIcon = document.getElementById('play-icon');
    const pauseIcon = document.getElementById('pause-icon');
    const seekBar = document.getElementById('seek-bar');
    const timeDisplay = document.getElementById('time-display');

    textInput.addEventListener('input', () => {
        charCount.textContent = `${textInput.value.length} / 5000`;
    });

    const refDropZone = document.getElementById('reference-drop-zone');
    const refInput = document.getElementById('reference-audio-upload');
    const refFileName = document.getElementById('reference-file-name');
    let refAudioFile = null;

    if (refDropZone && refInput) {
        refDropZone.addEventListener('click', () => refInput.click());
        refInput.addEventListener('change', (e) => {
            if (e.target.files.length) handleRefFile(e.target.files[0]);
        });
        refDropZone.addEventListener('dragover', (e) => { e.preventDefault(); refDropZone.classList.add('dragover'); });
        refDropZone.addEventListener('dragleave', () => refDropZone.classList.remove('dragover'));
        refDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            refDropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) handleRefFile(e.dataTransfer.files[0]);
        });
    }

    function handleRefFile(file) {
        if (!file.type.startsWith('audio/')) { showToast('Please upload an audio file', 'error'); return; }
        refAudioFile = file;
        refFileName.textContent = file.name;
        refDropZone.classList.add('has-file');
        
        const player = document.getElementById('reference-audio-player');
        if (player) {
            player.src = URL.createObjectURL(file);
            player.style.display = 'block';
        }
        showToast('Reference voice loaded', 'success');
    }

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    audioPlayback.addEventListener('timeupdate', () => {
        if (audioPlayback.duration) {
            seekBar.value = (audioPlayback.currentTime / audioPlayback.duration) * 100;
            timeDisplay.textContent = `${formatTime(audioPlayback.currentTime)} / ${formatTime(audioPlayback.duration)}`;
        }
    });

    audioPlayback.addEventListener('ended', () => {
        playIcon.style.display = '';
        pauseIcon.style.display = 'none';
        if (orbViz) orbViz.pause();
    });

    playPauseBtn.addEventListener('click', () => {
        if (audioPlayback.paused) {
            audioPlayback.play();
            playIcon.style.display = 'none';
            pauseIcon.style.display = '';
            if (orbViz) orbViz.play();
        } else {
            audioPlayback.pause();
            playIcon.style.display = '';
            pauseIcon.style.display = 'none';
            if (orbViz) orbViz.pause();
        }
    });

    seekBar.addEventListener('input', () => {
        if (audioPlayback.duration) {
            audioPlayback.currentTime = (seekBar.value / 100) * audioPlayback.duration;
        }
    });

    generateBtn.addEventListener('click', async () => {
        const text = textInput.value.trim();
        const voice = voiceSelect.value;
        if (!text) { showToast('Please enter some text', 'warning'); return; }

        generateBtn.classList.add('loading');
        generateBtn.innerHTML = '<div class="spinner-orb" style="width:20px;height:20px;margin:0;"></div> Generating...';
        loadingSection.classList.add('active');
        resultSection.classList.remove('active');
        resultSection.style.display = 'none';

        const formData = new FormData();
        formData.append('text', text);
        formData.append('voice', voice);
        if (refAudioFile) formData.append('reference_audio', refAudioFile);

        try {
            const response = await fetch(`${API_URL}/tts/`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (!response.ok) throw new Error('Failed to generate speech');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            audioPlayback.src = url;
            downloadBtn.href = url;
            downloadBtn.download = `voice_lab_${new Date().getTime()}.wav`;

            resultSection.style.display = '';
            requestAnimationFrame(() => resultSection.classList.add('active'));

            if (orbViz) orbViz.destroy();
            orbViz = new OrbVisualizer(orbCanvas, audioPlayback);

            playIcon.style.display = '';
            pauseIcon.style.display = 'none';
            seekBar.value = 0;
            timeDisplay.textContent = '0:00 / 0:00';
            showToast('Audio generated successfully!', 'success');

        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            generateBtn.classList.remove('loading');
            generateBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Generate Speech';
            loadingSection.classList.remove('active');
        }
    });
});
