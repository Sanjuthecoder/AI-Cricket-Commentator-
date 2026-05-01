document.addEventListener('DOMContentLoaded', () => {
    const langSelect = document.getElementById('language');
    const speedInput = document.getElementById('speed');
    const audioToggle = document.getElementById('enable-audio');

    // Load saved settings
    chrome.storage.sync.get(['language', 'speed', 'audioEnabled'], (data) => {
        if (data.language) langSelect.value = data.language;
        if (data.speed) speedInput.value = data.speed;
        if (data.audioEnabled !== undefined) audioToggle.checked = data.audioEnabled;
    });

    // Check backend connection
    const statusBtn = document.getElementById('status-btn');
    fetch("http://localhost:8080/api/commentary/status")
        .then(response => {
            if (response.ok) {
                statusBtn.innerText = "Connected to Backend";
                statusBtn.classList.remove('pulse');
                statusBtn.style.background = "#4CAF50";
            } else {
                statusBtn.innerText = "Backend Error";
                statusBtn.style.background = "#f44336";
            }
        })
        .catch(() => {
            statusBtn.innerText = "Backend Offline";
            statusBtn.classList.remove('pulse');
            statusBtn.style.background = "#f44336";
        });

    // Save on change
    langSelect.addEventListener('change', () => {
        chrome.storage.sync.set({ language: langSelect.value });
    });

    speedInput.addEventListener('input', () => {
        chrome.storage.sync.set({ speed: speedInput.value });
    });

    audioToggle.addEventListener('change', () => {
        chrome.storage.sync.set({ audioEnabled: audioToggle.checked });
    });
});
